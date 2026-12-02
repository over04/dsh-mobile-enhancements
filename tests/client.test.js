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
    waitHold: () => new Promise(resolve => win.setTimeout(resolve, 520)),
    form: () => document.querySelector(marker + '[data-dsh-mobile-enhancements="terminal"]'),
  }
}

test('long press opens the native file, folder, root and unpreviewable-file menus while keeping the toolbar untouched', async (t) => {
  const h = mount(t)
  const cases = [
    ['[data-files-path="/repo/example.txt"] button', 'file', '/repo/example.txt'],
    ['[data-files-path="/repo/src"] button', 'directory', '/repo/src'],
    ['[data-files-page] header span', 'directory', '/repo'],
    ['[data-files-path="/repo/no-viewer.bin"] span', 'file', '/repo/no-viewer.bin'],
  ]
  assert.equal(h.document.querySelector('[data-dockkit-strip] ' + marker), null)
  for (const [selector, kind, path] of cases) {
    const target = h.surface(selector)
    h.sendTouch(target, 'touchstart')
    const context = new h.win.MouseEvent('contextmenu', { bubbles: true, cancelable: true })
    assert.equal(target.dispatchEvent(context), false)
    await h.waitHold()
    assert.equal(h.sendTouch(target, 'touchend').defaultPrevented, true)
    const last = h.history.at(-1)
    assert.equal(last.target.kind, kind)
    assert.equal(last.target.value.path, path)
    assert.equal(last.target.value.sessionId, 's')
    assert.deepEqual({ ...last.point }, { x: 12, y: 26 })
    if (kind === 'file') assert.equal(last.target.value.paneId, 'p')
  }
})

test('a touch pointer still works with desktop device detection and selection cannot start on the filename', async (t) => {
  const h = mount(t, { touch: false, body: markup.replace('>example.txt</button>', '><span>example.txt</span></button>') })
  const label = h.surface('[data-files-path="/repo/example.txt"] button span')
  const pointer = (type, x = 12, y = 26) => {
    const event = new h.win.MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y })
    Object.defineProperties(event, {
      pointerType: { value: 'touch' }, pointerId: { value: 2 }, isPrimary: { value: true },
    })
    label.dispatchEvent(event)
  }
  const selection = () => label.dispatchEvent(new h.win.Event('selectstart', { bubbles: true, cancelable: true }))
  assert.equal(selection(), true, 'desktop text selection is unchanged')
  pointer('pointerdown')
  assert.ok(h.surface('style' + marker))
  assert.equal(selection(), false, 'cancel browser selection before the hold elapses')
  await h.waitHold()
  pointer('pointerup')
  assert.equal(h.history.at(-1)?.target.value.path, '/repo/example.txt')
  assert.equal(h.history.length, 1)
  pointer('pointerdown')
  h.sendTouch(label, 'touchstart')
  await h.waitHold()
  pointer('pointerup')
  assert.equal(h.sendTouch(label, 'touchend').defaultPrevented, true)
  assert.equal(h.history.length, 2, 'both event families report the gesture only once')
  pointer('pointerdown')
  pointer('pointermove', 12, 61)
  pointer('pointercancel')
  await h.waitHold()
  assert.equal(h.history.length, 2, 'a pan cancels the hold')
})

test('short taps and scrolling are not consumed; accessory controls keep their own action', async (t) => {
  const h = mount(t, { body: markup.replace('example.txt</button></div>', 'example.txt</button><button data-accessory>@文件</button></div>') })
  const row = h.surface('[data-files-path="/repo/example.txt"] button')
  const accessory = h.surface('[data-accessory]')
  h.sendTouch(row, 'touchstart')
  assert.equal(h.sendTouch(row, 'touchend').defaultPrevented, false)
  h.sendTouch(row, 'touchstart')
  h.sendTouch(row, 'touchmove', 12, 50)
  assert.equal(h.sendTouch(row, 'touchend').defaultPrevented, false)
  h.sendTouch(accessory, 'touchstart')
  await h.waitHold()
  assert.equal(h.sendTouch(accessory, 'touchend').defaultPrevented, false)
  assert.deepEqual(h.history, [])
  assert.equal(row.dispatchEvent(new h.win.MouseEvent('contextmenu', { bubbles: true, cancelable: true })), true)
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
  const file = h.surface('[data-files-entry="file"]')
  h.sendTouch(file, 'touchstart')
  h.cleanup()
  assert.equal(h.document.querySelector(marker), null)
  assert.equal(h.state.size(), 0)
  assert.equal(h.opener.size(), 0)
  await h.waitHold()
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
  h.sendTouch(file, 'touchstart')
  await h.waitHold()
  assert.equal(h.sendTouch(file, 'touchend').defaultPrevented, true)
  const fallback = h.surface('[data-dsh-mobile-enhancements="fallback"]')
  assert.ok(fallback)
  fallback.querySelector('button').click()
  assert.equal(opened, 1)
  assert.deepEqual(h.calls[0], ['view', 's', 'term', 'address', undefined, undefined])
  h.form().querySelector('button').click()
  assert.deepEqual(h.writes, [['\r', true]])
})

test('transition releases route long press to native menus without a registered-kinds observable', async (t) => {
  const h = mount(t, { noKinds: true, directView: true })
  const file = h.surface('[data-files-path="/repo/example.txt"] button')
  h.sendTouch(file, 'touchstart')
  await h.waitHold()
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
    const row = h.surface('[data-files-path="/repo/example.txt"] button')
    h.sendTouch(row, 'touchstart')
    await h.waitHold()
    assert.equal(h.sendTouch(row, 'touchend').defaultPrevented, true)
    if (contract.legacy) assert.ok(h.surface('[data-dsh-mobile-enhancements="fallback"]'))
    else assert.equal(h.history.at(-1)?.target?.value?.path, '/repo/example.txt')
    assert.equal(h.surface('[data-dockkit-strip] ' + marker), null)
    h.form().querySelector('input').value = 'echo 你好'
    h.form().querySelector('button').click()
    assert.deepEqual(h.writes.at(-1), ['echo 你好\r', true])
  })
}
