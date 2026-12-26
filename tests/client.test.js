import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { JSDOM } from 'jsdom'
import { names, readContract } from '../scripts/upstream-contracts.mjs'

const script = readFileSync(new URL('../lib/client.js', import.meta.url), 'utf8')
const marker = '[data-dsh-mobile-enhancements]'
const markup = `
<main data-sidebar-right-session="s" data-sidebar-right-open>
  <section data-dockkit-pane="p">
    <div data-dockkit-strip="p"><button role="tab" aria-selected="true">文件</button><div data-dockkit-strip-fill></div></div>
    <div data-files-page><header><span data-files-path title="/repo">repo</span></header>
      <ul><li data-files-entry="file" data-files-path="/repo/example.txt"><div><button>example.txt</button></div></li>
      <li data-files-entry="directory" data-files-path="/repo/src"><div><button>src</button></div></li>
      <li data-files-entry="file" data-files-path="/repo/no-viewer.bin"><div><span>no-viewer.bin</span></div></li></ul>
    </div>
    <div data-sidebar-terminal><div><div class="xterm"></div></div></div>
  </section>
</main>`

function value(initial) {
  let current = initial
  const listeners = new Set()
  return {
    getSnapshot: () => current,
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) },
    set(next) { current = next; for (const fn of listeners) fn() },
    size: () => listeners.size,
  }
}

function mount(t, { touch = true, body = markup, legacy = false, noKinds = false, directView = false, focus } = {}) {
  const dom = new JSDOM('<html lang="zh-CN"><body>' + body + '</body></html>', {
    pretendToBeVisual: true, runScripts: 'outside-only',
  })
  const win = dom.window
  const document = win.document
  const history = []
  const writes = []
  const calls = []
  const opener = value(null)
  const registeredKinds = value(['directory', 'file', 'tab'])
  const state = value({ writable: true })
  const model = { state, write(text, typed) { writes.push([text, typed]) } }
  const media = new win.EventTarget()
  media.matches = touch
  win.matchMedia = () => media
  let row, stopping
  win.__ModuleLoader__ = { load(record) { row = record } }
  win.eval(script)
  assert.equal(row.id, 'dsh-mobile-enhancements')
  const plugin = row.factory()
  const tabs = [{ id: 'files', kind: 'file', contentId: 'f' }, { id: 'term', kind: 'terminal', contentId: 'address' }]
  let active = 'files'
  plugin.apply({
    effect(start) { stopping = start() },
    inject(names, start) {
      assert.deepEqual(Array.from(names), ['contextMenus'])
      if (legacy) return
      let stop
      start({
        effect(fn) { stop = fn() },
        contextMenus: {
          active: opener, registeredKinds: noKinds ? undefined : registeredKinds,
          open(target, point) { history.push({ target, point }); opener.set(target) },
          close() { history.push({ close: true }); opener.set(null) },
        },
      })
      return { dispose() { stop() } }
    },
    sidebarRight: {
      focusedTarget(el) {
        if (!el.closest('section') || el.closest('[hidden], [aria-hidden="true"]')) return
        const tabId = el.closest('[data-sidebar-terminal]') ? 'term' : active
        if (focus) return focus(el, 's', {
          expanded: true, nodes: { p: { kind: 'pane', host: 'dock', tabs: ['files','term'], activeTabId: tabId } },
          tabs: { files: tabs[0], term: tabs[1] },
        }, () => ({ navigation: { getSnapshot: () => ({ address: 'address' }) } }))
        return { sessionId: 's', paneId: 'p', tabId, occurrence: { navigation: { getSnapshot: () => ({ address: 'address' }) } } }
      },
      tabsIn: () => tabs,
    },
    webTerminals: {
      boundTerminal: directView ? undefined : (s, address) => { calls.push(['bound', s, address]); return 'pty' },
      view(...args) { calls.push(['view', ...args]); return model },
    },
  })
  t.after(() => { stopping?.(); dom.window.close() })
  return {
    win, document, history, writes, calls, state, registeredKinds, opener, media,
    setActive(tab) { active = tab },
    cleanup() { stopping(); stopping = null },
    tick: () => new Promise(resolve => win.setTimeout(resolve, 40)),
    surface(selector) { return document.querySelector(selector) },
    sendTouch(target, type, x = 12, y = 26) {
      const event = new win.Event(type, { bubbles: true, cancelable: true })
      const finger = { identifier: 1, clientX: x, clientY: y }
      Object.defineProperties(event, {
        changedTouches: { value: [finger] },
        touches: { value: /end|cancel/.test(type) ? [] : [finger] },
      })
      target.dispatchEvent(event)
      return event
    },
    form: () => document.querySelector(marker + '[data-dsh-mobile-enhancements="terminal"]'),
  }
}

test('root actions are reachable without intercepting native events or changing styles', (t) => {
  const h = mount(t)
  const root = h.surface('[data-files-page] header span')
  const accessory = root.nextElementSibling
  const path = h.surface('[data-files-path="/repo/example.txt"] button')
  assert.equal(path.dispatchEvent(new h.win.Event('selectstart', { bubbles: true, cancelable: true })), true)
  assert.equal(path.dispatchEvent(new h.win.MouseEvent('contextmenu', { bubbles: true, cancelable: true })), true)
  assert.equal(h.sendTouch(path, 'touchstart').defaultPrevented, false)
  assert.equal(h.sendTouch(path, 'touchend').defaultPrevented, false)
  assert.equal(accessory.getAttribute('aria-label'), '文件操作: repo')
  accessory.click()
  assert.equal(h.history.at(-1)?.target.value.path, '/repo')
  assert.equal(h.history.at(-1)?.target.kind, 'directory')
  assert.equal(path.getAttribute('style'), null)
})

test('existing DSH touch-menu is preserved and not duplicated', async (t) => {
  const h = mount(t, { body: markup.replace('example.txt</button>', 'example.txt</button>' +
    '<div><button aria-haspopup="menu" data-context-menu-trigger>原生菜单</button></div>') })
  const row = h.surface('[data-files-path="/repo/example.txt"]')
  assert.equal(row.querySelector(marker), null)
  const builtIn = row.querySelector('[aria-haspopup="menu"]')
  builtIn.remove()
  await h.tick()
  assert.equal(row.querySelectorAll(marker).length, 1)
})

test('Better Sidebar owns the menu on its file, directory and root rows', async (t) => {
  const better = `<div class="hash_explorerBody">
    <div class="hash_explorerRow" title="/repo">repo<button>引用</button></div>
    <div class="hash_explorerRow hash_explorerDir" title="/repo/nested/src" role="button" tabindex="0">nested/src<button>引用</button></div>
    <div class="hash_explorerRow" title="/repo/example.txt" role="button" tabindex="0">example.txt<button>引用</button></div>
    <div class="hash_explorerRowSelected" title="/repo/other" role="button"></div>
    <div class="hash_explorerRow" title="rename"><input></div></div>
    <div class="hash_explorerRow" title="outside">Outside the explorer</div>`
  const h = mount(t, { body: markup + better })
  const rows = [...h.document.querySelectorAll('.hash_explorerBody [title^="/repo"]')].slice(0, 3)
  const expected = []
  for (const row of rows) {
    let primaryClicks = 0, accessoryClicks = 0, rowKeys = 0
    row.addEventListener('contextmenu', event => { event.preventDefault(); expected.push([row.title, event.button]) })
    row.addEventListener('click', () => primaryClicks++)
    row.addEventListener('keydown', () => rowKeys++)
    row.firstElementChild.addEventListener('click', event => { event.stopPropagation(); accessoryClicks++ })
    const control = row.querySelector(marker)
    assert.ok(control)
    control.dispatchEvent(new h.win.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    control.click()
    row.firstElementChild.click()
    assert.equal(primaryClicks, 0)
    assert.equal(accessoryClicks, 1)
    assert.equal(rowKeys, 0)
    assert.equal(row.querySelectorAll(marker).length, 1)
  }
  assert.deepEqual(expected, [['/repo', 2], ['/repo/nested/src', 2], ['/repo/example.txt', 2]])
  assert.deepEqual(h.history, [], 'Better Sidebar events never open the DSH file menu')
  for (const invalid of ['outside', '/repo/other', 'rename']) assert.equal(h.surface('[title="' + invalid + '"]').querySelector(marker), null)
  rows[0].remove()
  await h.tick()
  assert.equal(rows[0].querySelector(marker), null)
})

test('Better Sidebar fallback positions only the new native menu, not the tree or another menu', async (t) => {
  const h = mount(t, { body: markup + '<div class="hash_explorerBody">' +
    '<div class="hash_explorerRow" title="/repo/file.txt">file.txt</div></div>' })
  const portal = () => {
    const menu = h.document.createElement('div')
    menu.setAttribute('role', 'menu')
    menu.setAttribute('data-anchor-side', 'bottom')
    menu.style.left = '2000px'
    menu.getBoundingClientRect = () => {
      const left = Number.parseFloat(menu.style.left)
      const top = Number.parseFloat(menu.style.top || '100px')
      const height = menu.childElementCount > 0 ? 540 : 180
      return { left, right: left + 200, top, bottom: top + height, width: 200, height }
    }
    h.document.body.append(menu)
    return menu
  }
  const row = h.surface('[title="/repo/file.txt"]')
  const control = row.querySelector(marker)
  control.getBoundingClientRect = () => ({ left: 980, right: 1010, top: 720, bottom: 740 })
  const unrelated = portal()
  let native
  row.addEventListener('contextmenu', event => {
    event.preventDefault()
    row.setAttribute('data-dsh-selected', 'true')
    h.win.setTimeout(() => { native = portal() }, 200)
  })
  control.click()
  await new Promise(resolve => h.win.setTimeout(resolve, 250))
  assert.equal(native.style.left, '810px')
  assert.equal(native.style.top, '532px')
  assert.equal(native.style.getPropertyPriority('left'), 'important')
  native.append(h.document.createElement('button'))
  await h.tick()
  assert.equal(native.style.top, '172px', 'the late menu content must remain above the final row')
  assert.equal(unrelated.style.left, '2000px')
  assert.equal(row.getAttribute('style'), null)
  native.remove()
  await h.tick()
  assert.equal(native.style.left, '2000px')
  assert.equal(native.style.top, '')
})

test('a single press on each row menu opens the correct native target without opening the file or changing the toolbar', (t) => {
  const h = mount(t)
  const marker = '[data-dsh-mobile-enhancements="file-menu"]'
  const rows = [...h.document.querySelectorAll('[data-files-entry]')]
  let opened = 0
  rows[0].querySelector('button').addEventListener('click', () => opened++)
  assert.equal(rows.length, 3)
  for (const row of rows) {
    const triggers = row.querySelectorAll(marker)
    assert.equal(triggers.length, 1)
    triggers[0].click()
    const { target } = h.history.at(-1)
    assert.equal(target.value.path, row.getAttribute('data-files-path'))
    assert.equal(target.kind, row.getAttribute('data-files-entry'))
  }
  assert.equal(opened, 0)
  assert.equal(h.document.querySelector('[data-dockkit-strip] ' + marker), null)
})

test('touch menus reuse native file, directory and root targets including the host', (t) => {
  const h = mount(t)
  const root = h.surface('header [data-files-path]')
  const captured = []
  for (const [anchor, kind, hostId] of [
    [h.surface('[data-files-entry="file"]'), 'file', 'worker-one'],
    [h.surface('[data-files-entry="directory"]'), 'directory', 'worker-two'],
    [root, 'directory', 'worker-three'],
  ]) {
    const trigger = anchor === root ? root : anchor.querySelector('button')
    const control = anchor === root ? root.nextElementSibling : anchor.querySelector(marker)
    if (kind === 'directory' && anchor !== root) trigger.setAttribute('aria-expanded', 'false')
    control.getBoundingClientRect = () => ({ left: 73, bottom: 130 })
    let opens = 0
    trigger.addEventListener('click', () => opens++)
    trigger.addEventListener('contextmenu', event => {
      event.preventDefault()
      const entry = event.target.closest('[data-files-path]')
      captured.push([hostId, kind, entry.getAttribute('data-files-path') || entry.title,
        event.button, event.clientX, event.clientY])
    })
    control.click()
    assert.equal(opens, 0)
    if (kind === 'directory' && anchor !== root) assert.equal(trigger.getAttribute('aria-expanded'), 'false')
  }
  assert.deepEqual(captured, [
    ['worker-one', 'file', '/repo/example.txt', 2, 73, 130],
    ['worker-two', 'directory', '/repo/src', 2, 73, 130],
    ['worker-three', 'directory', '/repo', 2, 73, 130],
  ])
  assert.deepEqual(h.history, [], 'no replacement path-only target is opened')
})

test('terminal uses the native model, preserves IME and locks input when read-only or hidden', (t) => {
  const h = mount(t)
  const f = h.form()
  const input = f.querySelector('textarea')
  const submit = () => f.dispatchEvent(new h.win.Event('submit', { cancelable: true }))
  assert.deepEqual(h.calls[1], ['view', 's', 'term', 'address', 'pty', undefined])
  input.dispatchEvent(new h.win.CompositionEvent('compositionstart'))
  input.value = 'echo 你好'
  assert.equal(input.dispatchEvent(new h.win.KeyboardEvent('keydown', { key: 'Enter', isComposing: true, cancelable: true })), true)
  submit()
  assert.equal(h.writes.length, 0)
  input.dispatchEvent(new h.win.CompositionEvent('compositionend'))
  submit()
  assert.deepEqual(h.writes.at(-1), ['echo 你好\r', true])
  assert.equal(input.value, '')
  const paste = new h.win.Event('paste', { cancelable: true })
  Object.defineProperty(paste, 'clipboardData', { value: { getData: () => 'echo one\necho two' } })
  input.dispatchEvent(paste)
  assert.equal(input.value, '', 'plugin leaves native multiline paste unmodified')
  assert.equal(h.writes.length, 1)
  const key = [...f.querySelectorAll('button')].find(b => b.textContent === 'Ctrl+C')
  key.click()
  assert.deepEqual(h.writes.at(-1), ['\x03', true])
  h.state.set({ writable: false })
  assert.equal(input.disabled, true)
  submit()
  assert.equal(h.writes.length, 2)
  h.state.set({ writable: true })
  h.document.querySelector('[data-sidebar-terminal]').hidden = true
  submit()
  assert.equal(h.writes.length, 2)
})

test('desktop stays unchanged; dynamic activation and disposal leave no controls or subscriptions', async (t) => {
  const h = mount(t, { touch: false })
  assert.equal(h.document.querySelector(marker), null)
  assert.equal(h.state.size(), 0)
  h.media.matches = true
  h.media.dispatchEvent(new h.win.Event('change'))
  await h.tick()
  assert.ok(h.form())
  const file = h.surface('[data-files-entry="file"]')
  h.sendTouch(file, 'touchstart')
  h.cleanup()
  assert.equal(h.document.querySelector(marker), null)
  assert.equal(h.state.size(), 0)
  assert.equal(h.opener.size(), 0)
  await h.tick()
  assert.deepEqual(h.history, [])
})

test('attaches after xterm is mounted, without duplicating UI on output changes', async (t) => {
  const h = mount(t, { body: markup.replace('<div class="xterm"></div>', '') })
  assert.equal(h.form(), null)
  const host = h.document.querySelector('[data-sidebar-terminal] > div')
  const xterm = h.document.createElement('div')
  xterm.className = 'xterm'
  host.append(xterm)
  await h.tick()
  const form = h.form()
  assert.ok(form)
  xterm.append(h.document.createElement('span'))
  await h.tick()
  assert.equal(h.form(), form)
  assert.equal(h.state.size(), 1)
})

test('early 0.2 opens its file-action fallback and uses a keyed terminal view', async (t) => {
  const body = markup.replace('data-files-page', 'data-files-root="/repo"')
    .replace('<div><button>example.txt</button></div>', '<button>example.txt</button>')
  const h = mount(t, { legacy: true, directView: true, body })
  const file = h.surface('[data-files-path="/repo/example.txt"] button')
  let opened = 0
  file.addEventListener('click', () => opened++)
  file.parentElement.querySelector(marker).click()
  const fallback = h.surface('[data-dsh-mobile-enhancements="fallback"]')
  assert.ok(fallback)
  fallback.querySelector('button').click()
  assert.equal(opened, 1)
  assert.deepEqual(h.calls[0], ['view', 's', 'term', 'address', undefined, undefined])
  h.form().querySelector('button[type=submit]').click()
  assert.deepEqual(h.writes, [['\r', true]])
})

test('transition releases route a tap to native menus without a registered-kinds observable', async (t) => {
  const h = mount(t, { noKinds: true, directView: true })
  const file = h.surface('[data-files-path="/repo/example.txt"] button')
  file.closest('[data-files-entry]').querySelector(marker).click()
  assert.equal(h.history.at(-1).target.kind, 'file')
  assert.ok(h.form())
})

const upstream = process.env.DSH_UPSTREAM
if (upstream) for (const version of names) {
  test('DSH ' + version + ' Web contracts and plugin behavior', async (t) => {
    const contract = readContract(upstream, version)
    let body = markup.replace('<button role="tab"', '<button role="tab" data-dockkit-tab="files"')
    if (contract.flatRows) body = body.replace('data-files-page', 'data-files-root="/repo"')
      .replace('<div><button>example.txt</button></div>', '<button>example.txt</button>')
    const h = mount(t, { ...contract, body })
    const row = h.surface('[data-files-path="/repo/example.txt"]')
    row.querySelector(marker).click()
    if (contract.legacy) assert.ok(h.surface('[data-dsh-mobile-enhancements="fallback"]'))
    else assert.equal(h.history.at(-1)?.target?.value?.path, '/repo/example.txt')
    assert.equal(h.surface('[data-dockkit-strip] ' + marker), null)
    h.form().querySelector('textarea').value = 'echo 你好'
    h.form().querySelector('button[type=submit]').click()
    assert.deepEqual(h.writes.at(-1), ['echo 你好\r', true])
  })
}
