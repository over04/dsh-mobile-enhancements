/** Verify the installed plugin against a real DSH Web instance in mobile WebKit. */
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { devices, webkit } from 'playwright-core'

const binary = process.env.DSH_BIN ?? 'dsh'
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
  await writeFile(join(workspace, 'example.txt'), 'Mobile DSH test file\n')
  await mkdir(join(workspace, 'folder'))
  await writeFile(patch, `- id: workspace-controller
  config:
    documentsDirectory: ${JSON.stringify(documents)}
- id: session-telemetry-otel
  disabled: true
- id: session-log-deepseek
  config:
    enabled: false
`)
  const install = spawn(binary, ['plugin', '--profile', 'web', 'add', spec, '--store-dir', join(fixture, 'store')], { env, cwd: fixture, stdio: 'inherit' })
  assert.equal((await exited(install)).code, 0, 'Git install')
  server = spawn(binary, ['web', '--patch', patch, '--port', '0', '--no-open'], { env, cwd: workspace })
  serverExit = exited(server)
  const url = await boot(server, serverExit)
  browser = await webkit.launch(process.env.WEBKIT_EXECUTABLE ? { executablePath: resolve(process.env.WEBKIT_EXECUTABLE) } : {})
  const page = await browser.newPage({ ...devices['iPhone 13'], defaultTimeout: 15_000 })
  const renderErrors = []
  page.on('console', line => {
    if (line.type() === 'error' && /slot entry crashed in 'rightbar\.session'|React error #185/.test(line.text())) {
      renderErrors.push(line.text())
    }
  })
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  const continueButton = page.getByRole('button', { name: 'Continue', exact: true })
  const expand = page.locator('[data-sidebar-right-expand]')
  await continueButton.or(expand).first().waitFor()
  if (await continueButton.isVisible()) await continueButton.tap()
  await expand.tap()
  await page.locator('[data-sidebar-right-guide-entry="files"]').tap()
  const menuButton = 'button[data-dsh-mobile-enhancements="menu"]'
  const row = page.locator('[data-files-entry="file"]:visible').filter({ hasText: 'example.txt' })
  await row.locator(menuButton).tap()
  const menu = page.getByRole('menu')
  await menu.getByRole('menuitem', { name: 'Copy file path', exact: true }).waitFor()
  await menu.getByRole('menuitem', { name: 'Download', exact: true }).waitFor()
  if (process.env.DSH_SCREENSHOTS) {
    await mkdir(process.env.DSH_SCREENSHOTS, { recursive: true })
    await page.screenshot({ path: join(process.env.DSH_SCREENSHOTS, 'files.png') })
  }
  await page.keyboard.press('Escape')
  await menu.waitFor({ state: 'hidden' })
  await page.locator('[data-files-entry="directory"]:visible').filter({ hasText: 'folder' }).locator(menuButton).tap()
  await menu.getByRole('menuitem', { name: 'Copy folder path', exact: true }).waitFor()
  await page.keyboard.press('Escape')
  await menu.waitFor({ state: 'hidden' })
  await page.locator('[data-dockkit-strip]:visible').locator(menuButton).tap()
  await menu.getByRole('menuitem', { name: /^Close(?: tab)?$/i }).waitFor()
  await page.keyboard.press('Escape')
  await menu.waitFor({ state: 'hidden' })
  await page.getByRole('button', { name: 'New tab', exact: true }).tap()
  await page.locator('[data-sidebar-right-guide-entry="terminal"]').getByRole('button', { name: /^New terminal/ }).tap()
  const input = page.getByRole('textbox', { name: 'Terminal input', exact: true })
  await input.fill("printf 'DSH_MOBILE_OK_%s\\n' '已收到'")
  await page.getByRole('button', { name: 'Send ↵', exact: true }).tap()
  await page.locator('.xterm-rows').getByText('DSH_MOBILE_OK_已收到', { exact: false }).waitFor({ state: 'attached' })
  if (process.env.DSH_SCREENSHOTS) await page.screenshot({ path: join(process.env.DSH_SCREENSHOTS, 'terminal.png') })
  assert.deepEqual(renderErrors, [], 'Side panel should not enter a render loop')
  console.log('PASS: mobile WebKit file, folder, tab menus and shell command round trip')
} finally {
  await browser?.close()
  if (server?.exitCode === null) {
    server.kill()
    const killTimeout = setTimeout(() => server.kill('SIGKILL'), 3000).unref()
    try { await serverExit } finally { clearTimeout(killTimeout) }
  }
  await rm(fixture, { recursive: true, force: true })
}
