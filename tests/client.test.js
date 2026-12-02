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
    menu(selector) { return document.querySelector(selector + ' ' + marker + '[aria-haspopup="menu"]') },
    form: () => document.querySelector(marker + '[data-dsh-mobile-enhancements="terminal"]'),
  }
}

test('touch controls route to the native file, folder, root, unpreviewable file and current tab menus', (t) => {
  const h = mount(t)
  const cases = [
    ['[data-files-path="/repo/example.txt"]', 'file', '/repo/example.txt'],
    ['[data-files-path="/repo/src"]', 'directory', '/repo/src'],
    ['[data-files-page] header', 'directory', '/repo'],
    ['[data-files-path="/repo/no-viewer.bin"]', 'file', '/repo/no-viewer.bin'],
  ]
  let baseline = 0
  h.document.querySelector('[data-files-path="/repo/example.txt"] button').addEventListener('click', () => baseline++)
  for (const [selector, kind, path] of cases) {
    const ctrl = h.menu(selector)
    assert.ok(ctrl)
    ctrl.click()
    const { target } = h.history.at(-1)
    assert.equal(target.kind, kind)
    assert.equal(target.value.path, path)
    assert.equal(target.value.sessionId, 's')
    if (kind === 'file') assert.equal(target.value.paneId, 'p')
    assert.equal(ctrl.getAttribute('aria-expanded'), 'true')
    ctrl.click()
    assert.equal(ctrl.getAttribute('aria-expanded'), 'false')
  }
  assert.equal(baseline, 0)
  const tab = h.menu('[data-dockkit-strip]')
  tab.click()
  assert.equal(h.history.at(-1).target.value.tab.id, 'files')
  h.setActive('term')
  tab.click()
  tab.click()
  assert.equal(h.history.at(-1).target.value.tab.id, 'term')
})

test('terminal uses the native model, preserves IME and locks input when read-only or hidden', (t) => {
  const h = mount(t)
  const f = h.form()
  const input = f.querySelector('input')
  const submit = () => f.dispatchEvent(new h.win.Event('submit', { cancelable: true }))
  assert.deepEqual(h.calls[1], ['view', 's', 'term', 'address', 'pty', undefined])
  input.dispatchEvent(new h.win.CompositionEvent('compositionstart'))
  input.value = 'echo 你好'
  assert.equal(input.dispatchEvent(new h.win.KeyboardEvent('keydown', { key: 'Enter', isComposing: true, cancelable: true })), false)
  submit()
  assert.equal(h.writes.length, 0)
  input.dispatchEvent(new h.win.CompositionEvent('compositionend'))
  submit()
  assert.deepEqual(h.writes.at(-1), ['echo 你好\r', true])
  assert.equal(input.value, '')
  const paste = new h.win.Event('paste', { cancelable: true })
  Object.defineProperty(paste, 'clipboardData', { value: { getData: () => 'echo one\necho two' } })
  input.dispatchEvent(paste)
  assert.equal(input.value, 'echo one echo two')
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
  h.registeredKinds.set(['file'])
  await h.tick()
  assert.equal(h.menu('[data-dockkit-strip]'), null)
  assert.ok(h.menu('[data-files-entry="file"]'))
  h.cleanup()
  assert.equal(h.document.querySelector(marker), null)
  assert.equal(h.state.size(), 0)
  assert.equal(h.opener.size(), 0)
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

test('early 0.2 uses the legacy dock menu, file actions and keyed terminal view', (t) => {
  const body = markup.replace('<button role="tab"', '<button role="tab" data-dockkit-tab="files"')
    .replace('data-files-page', 'data-files-root="/repo"')
    .replace('<div><button>example.txt</button></div>', '<button>example.txt</button>')
  const h = mount(t, { legacy: true, directView: true, body })
  const native = h.document.querySelector('[data-dockkit-tab]')
  let dockEvents = 0
  native.addEventListener('contextmenu', () => dockEvents++)
  h.menu('[data-dockkit-strip]').click()
  assert.equal(dockEvents, 1)
  const file = h.document.querySelector('[data-files-path="/repo/example.txt"]')
  let opened = 0
  file.querySelector('button').addEventListener('click', () => opened++)
  const trigger = h.menu('[data-files-path="/repo/example.txt"]')
  trigger.click()
  assert.equal(trigger.getAttribute('aria-expanded'), 'true')
  const fallback = h.document.querySelector('[data-dsh-mobile-enhancements="fallback"]')
  assert.ok(fallback)
  fallback.querySelector('button').click()
  assert.equal(trigger.getAttribute('aria-expanded'), 'false')
  assert.equal(opened, 1)
  assert.deepEqual(h.calls[0], ['view', 's', 'term', 'address', undefined, undefined])
  h.form().querySelector('button').click()
  assert.deepEqual(h.writes, [['\r', true]])
})

test('transition releases use shared menus without a registered-kinds observable', (t) => {
  const h = mount(t, { noKinds: true, directView: true })
  h.menu('[data-files-path="/repo/example.txt"]').click()
  assert.equal(h.history.at(-1).target.kind, 'file')
  h.menu('[data-dockkit-strip]').click()
  assert.equal(h.history.at(-1).target.kind, 'tab')
  assert.ok(h.form())
})

const upstream = process.env.DSH_UPSTREAM
if (upstream) for (const version of names) {
  test('DSH ' + version + ' Web contracts and plugin behavior', (t) => {
    const contract = readContract(upstream, version)
    let body = markup.replace('<button role="tab"', '<button role="tab" data-dockkit-tab="files"')
    if (contract.flatRows) body = body.replace('data-files-page', 'data-files-root="/repo"')
      .replace('<div><button>example.txt</button></div>', '<button>example.txt</button>')
    const h = mount(t, { ...contract, body })
    const row = h.menu('[data-files-path="/repo/example.txt"]')
    let oldTabMenu = 0
    h.document.querySelector('[data-dockkit-tab]').addEventListener('contextmenu', () => oldTabMenu++)
    row.click()
    if (contract.legacy) assert.ok(h.document.querySelector('[data-dsh-mobile-enhancements="fallback"]'))
    else assert.equal(h.history.at(-1)?.target?.value?.path, '/repo/example.txt')
    h.menu('[data-dockkit-strip]').click()
    if (contract.legacy) assert.equal(oldTabMenu, 1)
    else assert.equal(h.history.at(-1)?.target?.value?.tab?.id, 'files')
    h.form().querySelector('input').value = 'echo 你好'
    h.form().querySelector('button').click()
    assert.deepEqual(h.writes.at(-1), ['echo 你好\r', true])
  })
}
