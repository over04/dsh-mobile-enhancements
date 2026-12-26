/** Verify the installed plugin against a real DSH Web instance in mobile WebKit. */
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { devices, webkit } from 'playwright-core'

const binary = process.env.DSH_CLI ? process.execPath : process.env.DSH_BIN ?? 'dsh'
const cliArgs = process.env.DSH_CLI ? [process.env.DSH_CLI] : []
const spec = process.argv[2] ?? 'git+https://github.com/over04/dsh-mobile-enhancements.git#dev'
const fixture = await mkdtemp(join(tmpdir(), 'dsh-mobile-webkit-'))
const home = join(fixture, 'dsh')
const documents = join(fixture, 'Documents')
const workspace = join(documents, 'deepseek-harness', 'default-workspace')
const patch = join(fixture, 'web.patch.yml')
const env = { ...process.env, HOME: fixture, DSH_HOME: home, PNPM_HOME: join(fixture, 'pnpm'),
  XDG_CACHE_HOME: join(fixture, 'cache'), DEEPSEEK_API_KEY: 'sk-local-browser-fixture' }

function exited(child) {
  return new Promise((resolveExit, reject) => {
    child.once('error', reject)
    child.once('exit', (code, signal) => resolveExit({ code, signal }))
  })
}
async function boot(child, exit) {
  let buffer = ''
  let timer
  try {
    return await Promise.race([
      exit.then(({ code }) => { throw Error('DSH Web exited before startup: ' + code) }),
      new Promise((resolveAddress, reject) => {
        timer = setTimeout(() => reject(Error('DSH Web did not announce its URL')), 30_000)
        for (const stream of [child.stdout, child.stderr]) stream.on('data', chunk => {
          buffer = (buffer + chunk).slice(-32_768)
          const url = buffer.match(/http:\/\/127\.0\.0\.1:\d+\/\?token=[A-Za-z0-9_-]+/)?.[0]
          if (url) resolveAddress(url)
        })
      }),
    ])
  } finally { clearTimeout(timer) }
}

let browser, server, serverExit
try {
  for (const dir of [home, workspace, env.PNPM_HOME, env.XDG_CACHE_HOME]) await mkdir(dir, { recursive: true })
  const filename = process.env.DSH_WEB_LOCALE === 'zh-CN' ? 'README.md' : 'example.txt'
  await writeFile(join(workspace, filename), 'Mobile DSH test file\n')
  if (process.env.DSH_WEB_LOCALE === 'zh-CN') {
    for (let i = 0; i < 30; i++) await mkdir(join(workspace, 'dir-' + String(i).padStart(2, '0')))
  }
  await mkdir(join(workspace, 'folder'))
  await writeFile(join(workspace, 'folder', 'child.txt'), 'Folder expansion fixture\n')
  await writeFile(patch, `- id: workspace-controller
  config:
    documentsDirectory: ${JSON.stringify(documents)}
- id: session-telemetry-otel
  disabled: true
- id: session-log-deepseek
  config:
    enabled: false
`)
  for (const source of [process.env.BETTER_SIDEBAR, spec].filter(Boolean)) {
    const install = spawn(binary, [...cliArgs, 'plugin', '--profile', 'web', 'add', source, '--store-dir', process.env.DSH_TEST_STORE ?? join(fixture, 'store')], { env, cwd: fixture, stdio: 'inherit' })
    assert.equal((await exited(install)).code, 0, 'Plugin install: ' + source)
  }
  server = spawn(binary, [...cliArgs, 'web', '--patch', patch, '--port', '0', '--no-open'], { env, cwd: workspace })
  serverExit = exited(server)
  const url = await boot(server, serverExit)
  browser = await webkit.launch(process.env.WEBKIT_EXECUTABLE ? { executablePath: resolve(process.env.WEBKIT_EXECUTABLE) } : {})
  const chinese = process.env.DSH_WEB_LOCALE === 'zh-CN'
  const page = await browser.newPage({
    ...devices['iPhone 13'], locale: chinese ? 'zh-CN' : 'en-US',
    ...(chinese ? { viewport: { width: 390, height: 526 } } : {}),
    defaultTimeout: 15_000,
  })
  const renderErrors = []
  page.on('console', line => {
    if (line.type() === 'error' && /slot entry crashed in 'rightbar\.session'|React error #185/.test(line.text())) {
      renderErrors.push(line.text())
    }
  })
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  const continueButton = page.getByRole('button', { name: chinese ? /^(继续|Continue)$/ : 'Continue', exact: true })
  const expand = page.locator('[data-sidebar-right-expand]')
  await continueButton.or(expand).first().waitFor()
  if (await continueButton.isVisible()) await continueButton.tap()
  await expand.tap()
  await page.locator('[data-sidebar-right-guide-entry="files"]').tap()
  const better = Boolean(process.env.BETTER_SIDEBAR)
  const explorer = page.locator('[class*="explorerBody"] [class*="explorerRow"][title]:visible')
  const row = better ? explorer.filter({ hasText: filename })
    : page.locator('[data-files-entry="file"]:visible').filter({ hasText: filename })
  const folder = better ? explorer.filter({ hasText: 'folder' })
    : page.locator('[data-files-entry="directory"]:visible').filter({ hasText: 'folder' })
  const menu = page.getByRole('menu')
  // Finder resolves the default application's name asynchronously after opening.
  const defaultApp = /^(?:使用默认应用打开|用 .+ 打开|Open with .+)$/i
  const menuLabels = async () => (await menu.getByRole('menuitem').allTextContents())
    .map(label => label.trim().replace(defaultApp, 'open-in-default-app'))
  const dismiss = async () => { await page.keyboard.press('Escape'); await menu.waitFor({ state: 'hidden' }) }
  const toolbar = page.locator('[data-dockkit-strip]:visible')
  assert.equal(await toolbar.locator('[data-dsh-mobile-enhancements]').count(), 0, 'Keep the original toolbar')
  const actionSelector = '[data-dsh-mobile-enhancements="file-menu"]'
  const rowHeights = entry => entry.evaluate((node, selector) => {
    const button = node.querySelector(selector)
    const line = button?.parentElement ?? node
    const before = line.getBoundingClientRect().height
    if (button) button.style.setProperty('display', 'none', 'important')
    const original = line.getBoundingClientRect().height
    if (button) button.style.removeProperty('display')
    return { before, original }
  }, actionSelector)
  const matchDesktopMenu = async (entry, expected, primary = better ? entry.locator('span').first() : entry.getByRole('button').first()) => {
    await primary.click({ button: 'right' })
    await menu.getByRole('menuitem', { name: expected, exact: true }).waitFor()
    const desktop = await menuLabels()
    await dismiss()
    const action = entry.locator(actionSelector)
    const { before, original } = await rowHeights(entry)
    assert.equal(before, original, 'The row height stays unchanged')
    if (!better) await primary.evaluate(node => {
      window.fileMenuGesture = null
      node.addEventListener('contextmenu', event => { window.fileMenuGesture = event }, { once: true })
    })
    await action.tap()
    const actionItem = menu.getByRole('menuitem', { name: expected, exact: true })
    await actionItem.waitFor()
    // Playwright "visible" alone accepts off-screen menus. Check what iOS
    // can actually hit without scrolling the document to reveal a portal.
    await page.waitForFunction(label => {
      const buttons = [...document.querySelectorAll('[role="menuitem"]')]
      return buttons.some(item => {
        if (item.textContent.trim() !== label) return false
        const box = item.getBoundingClientRect()
        const x = box.left + box.width / 2
        const y = box.top + box.height / 2
        const hit = document.elementFromPoint(x,y)
        return hit && item.contains(hit)
      })
    }, expected, { timeout: 4000 })
    assert.deepEqual(await menuLabels(), desktop, 'Tap opens the same menu as right click')
    if (!better) assert.equal(await page.evaluate(() => window.fileMenuGesture?.defaultPrevented), true,
      'The original DSH trigger handled the tap')
  }
  const folderMenuText = chinese ? '新建文件夹' : 'New folder'
  const betterDownload = chinese ? '下载' : 'Download'
  if (better && chinese) {
    await row.scrollIntoViewIfNeeded()
    const placement = await row.evaluate(node => {
      const body = node.closest('[class*="explorerBody"]')
      const box = node.getBoundingClientRect()
      return { bottom: box.bottom, paneBottom: body.getBoundingClientRect().bottom, count: body.querySelectorAll('[class*="explorerRow"][title]').length }
    })
    assert.ok(placement.count > 30 && placement.bottom >= placement.paneBottom - 45, JSON.stringify(placement))
  }
  await matchDesktopMenu(row, better ? betterDownload : chinese ? '复制文件路径' : 'Copy file path')
  if (better && chinese) {
    await page.getByRole('toolbar', { name: '已选择 1 项', exact: true }).waitFor()
    const download = page.waitForEvent('download')
    await menu.getByRole('menuitem', { name: betterDownload, exact: true }).tap()
    assert.equal((await download).suggestedFilename(), filename, 'invoke the native Better Sidebar download')
    await menu.waitFor({ state: 'hidden' })
  }
  if (process.env.DSH_SCREENSHOTS) {
    await mkdir(process.env.DSH_SCREENSHOTS, { recursive: true })
    await page.screenshot({ path: join(process.env.DSH_SCREENSHOTS, 'files.png') })
  }
  await dismiss()
  await matchDesktopMenu(folder, better ? folderMenuText : chinese ? '复制文件夹路径' : 'Copy folder path')
  await dismiss()
  if (better) {
    const root = explorer.filter({ hasText: 'default-workspace' })
    await matchDesktopMenu(root, folderMenuText)
    await dismiss()
    // Simulate Safari failing the native CSS anchor fallback. The portal
    // still exists and the row is selected, but the menu is off-screen.
    const brokenAnchor = await page.addStyleTag({
      content: 'body > [role="menu"][data-anchor-side]:not([data-context-menu]) { left: calc(100vw + 24px); right: auto; position-try-fallbacks: none; }',
    })
    await root.locator(actionSelector).tap()
    const createFolder = menu.getByRole('menuitem', { name: folderMenuText, exact: true })
    await createFolder.waitFor()
    await page.waitForFunction(label => {
      const item = [...document.querySelectorAll('[role="menuitem"]')].find(node => node.textContent.trim() === label)
      if (!item) return false
      const box = item.getBoundingClientRect()
      return item.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2))
    }, folderMenuText, { timeout: 4000 })
    await createFolder.tap()
    const newFolder = page.getByRole('textbox', { name: folderMenuText, exact: true })
    await newFolder.waitFor()
    await newFolder.press('Escape')
    await newFolder.waitFor({ state: 'hidden' })
    await brokenAnchor.evaluate(node => node.remove())
    await folder.locator('span').first().tap()
    await explorer.filter({ hasText: 'child.txt' }).waitFor()
  } else {
    const root = page.locator('[data-files-page] [data-files-path][title]:not([data-files-entry]):visible')
    await matchDesktopMenu(root.locator('..'), chinese ? '复制文件夹路径' : 'Copy folder path', root)
    await dismiss()
    const foldButton = folder.getByRole('button').first()
    const wasExpanded = await foldButton.getAttribute('aria-expanded')
    await foldButton.tap()
    assert.notEqual(await foldButton.getAttribute('aria-expanded'), wasExpanded, 'A normal tap still expands the folder')
  }
  assert.equal(await toolbar.locator('[data-dsh-mobile-enhancements]').count(), 0, 'Do not add a toolbar button')
  await page.getByRole('button', { name: chinese ? /^(新建标签页|新建标签|新标签页|New tab)$/ : 'New tab', exact: true }).tap()
  await page.locator('[data-sidebar-right-guide-entry="terminal"]').getByRole('button', { name: chinese ? /^(新建终端|打开终端|New terminal)/ : /^New terminal/ }).tap()
  const input = page.getByRole('textbox', { name: chinese ? /^(终端输入|Terminal input)$/ : 'Terminal input', exact: true })
  await input.fill("printf 'DSH_MOBILE_OK_%s\\n' '已收到'")
  await page.getByRole('button', { name: chinese ? /^(发送|Send) ↵$/ : 'Send ↵', exact: true }).tap()
  await page.locator('.xterm-rows').getByText('DSH_MOBILE_OK_已收到', { exact: false }).waitFor({ state: 'attached' })
  if (process.env.DSH_TERMINAL_KEYS === '1') {
    const shell = page.locator('[data-dsh-mobile-enhancements="terminal"]')
    const cap = (name) => shell.getByRole('button', { name, exact: true })
    const send = cap(chinese ? '发送 ↵' : 'Send ↵')
    const more = cap(chinese ? '更多终端按键' : 'More terminal keys')
    const output = text => page.locator('.xterm-rows').getByText(text, { exact: false })
    assert.equal(await input.evaluate(node => node.tagName), 'TEXTAREA')
    await input.fill("printf '%s\\n' DSH_MOBILE_MULTI_1")
    const zoom = cap(chinese ? '放大终端输入框' : 'Enlarge terminal input')
    const close = cap(chinese ? '关闭终端输入框' : 'Close terminal editor')
    const editor = shell.locator('dialog[data-terminal-input-dialog]')
    const initialHeight = await input.evaluate(el => el.clientHeight)
    await zoom.tap()
    assert.equal(await zoom.getAttribute('aria-expanded'), 'true')
    assert.equal(await editor.evaluate(el => el.matches(':modal')), true)
    assert.ok(await input.evaluate(el => el.clientHeight) > initialHeight + 20)
    assert.match(await input.inputValue(), /DSH_MOBILE_MULTI_1/)
    const initialViewport = page.viewportSize()
    await page.setViewportSize({ width: initialViewport.width, height: 318 })
    await expectEditorFits()
    await close.tap()
    await page.setViewportSize(initialViewport)
    assert.equal(await input.evaluate(el => el.clientHeight), initialHeight)
    assert.match(await input.inputValue(), /DSH_MOBILE_MULTI_1/, 'closing dialog does not send or discard the draft')
    await zoom.tap()
    async function expectEditorFits() {
      await page.waitForFunction(() => {
        const dialog = document.querySelector('dialog[data-terminal-input-dialog]');
        const b = dialog.getBoundingClientRect();
        const y = window.visualViewport.offsetTop;
        const send = dialog.querySelector('footer button').getBoundingClientRect();
        return b.top >= y && b.bottom <= y + window.visualViewport.height && send.bottom <= b.bottom;
      })
    }
    await input.press('Enter')
    assert.match(await input.inputValue(), /\n$/)
    assert.equal(await output('DSH_MOBILE_MULTI_1').count(), 0, 'native Enter only adds a line')
    await input.fill((await input.inputValue()) + "printf '%s\\n' DSH_MOBILE_MULTI_2")
    await cap(chinese ? '保存' : 'Save').tap()
    await editor.waitFor({ state: 'hidden' })
    assert.match(await input.inputValue(), /DSH_MOBILE_MULTI_2/)
    assert.equal(await output('DSH_MOBILE_MULTI_2').count(), 0, 'Save preserves the draft and does not write to the PTY')
    await send.tap()
    await page.locator('.xterm-rows').getByText('DSH_MOBILE_MULTI_2', { exact: true }).waitFor({ state: 'attached' })
    assert.equal(await input.inputValue(), '')
    await cap(chinese ? '复制终端屏幕' : 'Copy terminal screen').tap()
    const copy = shell.locator('[data-terminal-copy-dialog]')
    const transcript = copy.locator('textarea')
    assert.equal(await copy.evaluate(el => el.matches(':modal')), true)
    assert.equal(await transcript.evaluate(node => node.readOnly), true)
    assert.match(await transcript.inputValue(), /^DSH_MOBILE_MULTI_2$/m)
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined })
      document.execCommand = () => false
    })
    await cap(chinese ? '复制屏幕' : 'Copy screen').tap()
    assert.equal(await transcript.evaluate(el => el.selectionEnd - el.selectionStart), (await transcript.inputValue()).length)
    assert.match(await copy.locator('[role="status"]').textContent(), /系统菜单|system selection menu/)
    await cap(chinese ? '关闭复制窗口' : 'Close copy dialog').tap()
    await copy.waitFor({ state: 'hidden' })
    assert.equal(await shell.locator('[data-terminal-quick]').evaluate(el => el.scrollWidth - el.clientWidth), 0)
    await input.fill("stty raw -echo; printf 'DSH_KEYS_%s\\n' READY; timeout 12 dd bs=1 count=10 status=none | od -An -tx1; stty sane")
    await send.tap()
    await output('DSH_KEYS_READY').waitFor({ state: 'attached' })
    await input.focus()
    await cap('Ctrl').tap()
    await page.keyboard.type('c')
    assert.equal(await input.inputValue(), 'c', 'native keyboard still writes the draft with Ctrl armed')
    assert.equal(await cap('Ctrl').getAttribute('aria-pressed'), 'true')
    await more.tap()
    await cap('c').tap()
    assert.equal(await input.inputValue(), 'c')
    assert.equal(await cap('Ctrl').getAttribute('aria-pressed'), 'false')
    await cap(chinese ? '导航' : 'Nav').tap()
    await cap('Ctrl').tap()
    await cap('Alt').tap()
    await cap('Shift').tap()
    if (process.env.DSH_SCREENSHOTS) {
      await page.screenshot({ path: join(process.env.DSH_SCREENSHOTS, 'terminal-keys.png') })
    }
    await cap(chinese ? '上方向键' : 'Up arrow').tap()
    await cap('F1–F12').tap()
    await cap('F2').tap()
    // The running PTY confirms that ordinary native input and accessory
    // combinations share the same terminal, including the modifiers.
    await output('03 1b 5b 31 3b 38 41 1b 4f 51').waitFor({ state: 'attached' })
    await more.tap()
    assert.equal(await more.getAttribute('aria-expanded'), 'false')
    console.log('PASS: native multiline textarea and modifier/accessory key bytes in the real terminal')
  }
  if (process.env.DSH_SCREENSHOTS) await page.screenshot({ path: join(process.env.DSH_SCREENSHOTS, 'terminal.png') })
  assert.deepEqual(renderErrors, [], 'Side panel should not enter a render loop')
  console.log('PASS: mobile WebKit menus match right-click; original row heights, toolbar and DSH shell input' +
    (better ? ' with ' + process.env.BETTER_SIDEBAR : ''))
} finally {
  await browser?.close()
  if (server?.exitCode === null) {
    server.kill()
    const killTimeout = setTimeout(() => server.kill('SIGKILL'), 3000).unref()
    try { await serverExit } finally { clearTimeout(killTimeout) }
  }
  await rm(fixture, { recursive: true, force: true })
}
