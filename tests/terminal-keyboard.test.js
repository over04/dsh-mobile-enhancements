import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { JSDOM } from 'jsdom'

const script = readFileSync(new URL('../lib/client.js', import.meta.url), 'utf8')
function mount(t, { mobile = true } = {}) {
  const { window } = new JSDOM(`<!doctype html><html lang="en"><body>
    <div data-sidebar-right-session><section data-sidebar-terminal><div class="xterm"></div></section></div>
    <input id="outside">
  </body></html>`, { runScripts: 'outside-only', pretendToBeVisual: true })
  const { document } = window
  window.HTMLDialogElement.prototype.showModal = function () { this.open = true }
  window.HTMLDialogElement.prototype.close = function () { this.open = false }
  const viewport = Object.assign(new window.EventTarget(), { width: 390, height: 780, offsetLeft: 0, offsetTop: 0, scale: 1 })
  Object.defineProperty(window, 'visualViewport', { value: viewport })
  const listeners = new Set()
  const writes = []
  let writable = true
  const view = { write: (value, typed) => writes.push([value, typed]), state: {
    getSnapshot: () => ({ writable }),
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) },
  } }
  let plugin, release
  window.matchMedia = () => ({ matches: mobile, addEventListener() {}, removeEventListener() {} })
  window.__ModuleLoader__ = { load(module) { plugin = module.factory() } }
  window.eval(script)
  plugin.apply({
    effect(fn) { release = fn() },
    inject() {},
    sidebarRight: {
      focusedTarget: () => ({ sessionId: 's', tabId: 't' }),
      tabsIn: () => [{ id: 't', kind: 'terminal', contentId: 'c' }],
    },
    webTerminals: { view: () => view },
  })
  t.after(() => { release?.(); window.close() })
  const form = document.querySelector('[data-dsh-mobile-enhancements="terminal"]')
  const field = form?.querySelector('textarea')
  const button = name => [...(form?.querySelectorAll('button') ?? [])]
    .find(node => (node.getAttribute('aria-label') ?? node.textContent) === name)
  const press = (key, init = {}) => field.dispatchEvent(new window.KeyboardEvent('keydown', {
    key, bubbles: true, cancelable: true, ...init,
  }))
  const input = (data, inputType = 'insertText', init = {}) => field.dispatchEvent(new window.InputEvent('beforeinput', {
    data, inputType, bubbles: true, cancelable: true, ...init,
  }))
  const setWritable = next => { writable = next; listeners.forEach(fn => fn()) }
  return { window, document, form, field, button, press, input, writes, setWritable, viewport }
}

test('native textarea is multiline; ordinary input, IME, and paste keep native behavior', t => {
  const h = mount(t)
  assert.equal(h.field.tagName, 'TEXTAREA')
  assert.ok(h.field.rows >= 2)
  assert.equal(h.field.enterKeyHint, 'enter')
  assert.equal(h.press('Enter'), true, 'native Enter must not be consumed')
  assert.equal(h.input(null, 'insertLineBreak'), true)
  assert.equal(h.input('a'), true)
  assert.deepEqual(h.writes, [])
  h.field.value = 'printf 你好\nprintf world\n\t# note\x1b'
  h.button('Send ↵').click()
  assert.deepEqual(h.writes, [['printf 你好\rprintf world\r\t# note\r', true]])
  assert.equal(h.field.value, '')
  h.field.dispatchEvent(new h.window.CompositionEvent('compositionstart'))
  h.button('Ctrl').click()
  assert.equal(h.press('Enter', { isComposing: true }), true)
  assert.equal(h.input('ni', 'insertCompositionText', { isComposing: true }), true)
  assert.equal(h.input('你'), true)
  assert.equal(h.button('Ctrl').getAttribute('aria-pressed'), 'true')
  h.field.dispatchEvent(new h.window.CompositionEvent('compositionend'))
  assert.equal(h.input('你好'), true)
  assert.equal(h.input('x\ny', 'insertFromPaste'), true)
  assert.equal(h.writes.length, 1)
})

test('native xterm paste with stopPropagation submits a multiline draft only once', t => {
  const h = mount(t)
  h.window.DataTransfer = class {
    setData(_type, value) { this.value = value }
    getData() { return this.value }
  }
  h.window.ClipboardEvent = class extends h.window.Event {
    constructor(type, options) {
      super(type, options)
      this.clipboardData = options.clipboardData
    }
  }
  const native = h.document.createElement('textarea')
  native.className = 'xterm-helper-textarea'
  h.document.querySelector('.xterm').append(native)
  const nativeWrites = []
  native.addEventListener('paste', event => {
    // Like xterm: stop propagation without preventing default.
    event.stopPropagation()
    nativeWrites.push(event.clipboardData.getData('text/plain'))
  })
  h.field.value = 'ab\ncd'
  h.button('Send ↵').click()
  assert.deepEqual(nativeWrites, ['ab\ncd'])
  assert.deepEqual(h.writes, [['\r', true]], 'plugin only presses Enter after xterm processed the draft')
})

test('virtual English keys handle shortcuts; native input only edits its own draft', t => {
  const h = mount(t)
  h.field.value = 'pending\ncommand'
  h.button('More terminal keys').click()
  const english = h.form.querySelector('[data-terminal-key-group="letters"]')
  assert.equal(english.hidden, false)
  assert.equal([...english.querySelectorAll('button')].map(key => key.textContent).join(''),
    '1234567890qwertyuiopasdfghjklzxcvbnm')
  h.button('Ctrl').click()
  assert.equal(h.input('c'), true)
  assert.equal(h.press('Enter'), true)
  assert.equal(h.input(null, 'insertLineBreak'), true)
  assert.equal(h.input(null, 'deleteContentBackward'), true)
  assert.deepEqual(h.writes, [])
  assert.equal(h.button('Ctrl').getAttribute('aria-pressed'), 'true')
  h.button('c').click()
  assert.deepEqual(h.writes, [['\x03', true]])
  assert.equal(h.button('Ctrl').getAttribute('aria-pressed'), 'false')
  assert.equal(h.field.value, 'pending\ncommand')
  h.button('Alt').click()
  h.button('Shift').click()
  h.button('T').click()
  assert.deepEqual(h.writes.at(-1), ['\x1bT', true])
  h.button('Shift').click()
  h.button('Q').click()
  assert.deepEqual(h.writes.at(-1), ['Q', true])
  h.button('Ctrl').click()
  h.button('1').click()
  assert.match(h.form.querySelector('[role="status"]').textContent, /no standard terminal encoding/)
  assert.equal(h.writes.length, 3)
  assert.equal(h.button('Ctrl').getAttribute('aria-pressed'), 'true', 'retry without reselecting the modifier')
})

test('native terminal editor dialog preserves draft and adjusts to usable viewport', t => {
  const h = mount(t)
  h.field.value = 'one\ntwo'
  h.field.setSelectionRange(1, 5)
  const zoom = h.button('Enlarge terminal input')
  const dialog = h.form.querySelector('dialog')
  assert.equal(zoom.getAttribute('aria-expanded'), 'false')
  zoom.click()
  assert.equal(dialog.open, true)
  assert.equal(zoom.getAttribute('aria-expanded'), 'true')
  assert.equal(dialog.querySelector('textarea'), h.field)
  assert.equal(h.document.activeElement, h.field)
  assert.equal(h.press('Enter'), true)
  assert.equal(h.input(null, 'insertLineBreak'), true)
  h.viewport.height = 318
  h.viewport.offsetTop = 26
  h.viewport.dispatchEvent(new h.window.Event('resize'))
  assert.equal(dialog.style.getPropertyValue('--dsh-editor-height'), '318px')
  assert.equal(dialog.style.getPropertyValue('--dsh-editor-y'), '185px')
  h.button('Close terminal editor').click()
  assert.equal(zoom.getAttribute('aria-expanded'), 'false')
  assert.equal(dialog.open, false)
  assert.equal(h.field.value, 'one\ntwo')
  assert.equal(h.field.selectionStart, 1)
  assert.equal(h.field.selectionEnd, 5)
  assert.equal(h.document.activeElement, zoom)
  assert.deepEqual(h.writes, [])
  zoom.click()
  h.field.dispatchEvent(new h.window.CompositionEvent('compositionstart'))
  h.button('Save').click()
  assert.equal(dialog.open, true)
  assert.equal(h.field.value, 'one\ntwo')
  h.field.dispatchEvent(new h.window.CompositionEvent('compositionend'))
  assert.equal(dialog.querySelector('button[type="submit"]'), null)
  h.setWritable(false)
  assert.equal(h.button('Save').disabled, false)
  h.button('Save').click()
  h.setWritable(true)
  assert.equal(dialog.open, false)
  assert.equal(h.field.value, 'one\ntwo')
  assert.deepEqual(h.writes, [])
  h.button('Send ↵').click()
  assert.equal(h.field.value, '')
  assert.deepEqual(h.writes, [['one\rtwo\r', true]])
  h.button('More terminal keys').click()
  h.button('Ctrl').click()
  h.button('c').click()
  assert.deepEqual(h.writes.at(-1), ['\x03', true])
})

test('copy reads visible terminal rows in read-only mode, respects selection and supports LAN fallback', async t => {
  const h = mount(t)
  const rows = h.document.createElement('div')
  rows.className = 'xterm-rows'
  for (const content of ['    第一行  ', '', '  third line', '   ']) {
    const row = h.document.createElement('div')
    row.textContent = content
    rows.append(row)
  }
  h.document.querySelector('.xterm').append(rows)
  h.setWritable(false)
  const trigger = h.button('Copy terminal screen')
  trigger.click()
  const dialog = h.form.querySelector('[data-terminal-copy-dialog]')
  const output = dialog.querySelector('textarea')
  const status = dialog.querySelector('[role="status"]')
  assert.equal(dialog.open, true)
  assert.equal(output.readOnly, true)
  assert.equal(output.value, '    第一行\n\n  third line')
  assert.equal(trigger.disabled, false)
  h.button('Copy selected').click()
  assert.match(status.textContent, /Select text/)
  const copied = []
  Object.defineProperty(h.window.navigator, 'clipboard', { configurable: true, value: {
    async writeText(text) { copied.push(text) },
  } })
  output.setSelectionRange(4, 7)
  h.button('Copy selected').click()
  await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual(copied, ['第一行'])
  assert.equal(status.textContent, 'Copied')
  Object.defineProperty(h.window.navigator, 'clipboard', { value: undefined })
  h.document.execCommand = () => false
  h.button('Copy screen').click()
  assert.equal(output.selectionStart, 0)
  assert.equal(output.selectionEnd, output.value.length)
  assert.match(status.textContent, /system selection menu/)
  assert.deepEqual(h.writes, [])
  h.button('Close copy dialog').click()
  assert.equal(dialog.open, false)
  assert.equal(output.value, '')
})

test('expanded keys use xterm modifiers, optional lock, and remain confined to the active terminal', t => {
  const h = mount(t)
  const panel = h.form.querySelector('[data-terminal-extra]')
  const toggle = h.button('More terminal keys')
  assert.equal(panel.hidden, true)
  toggle.click()
  assert.equal(panel.hidden, false)
  assert.equal(toggle.getAttribute('aria-expanded'), 'true')
  h.button('Nav').click()
  for (const mod of ['Ctrl', 'Alt', 'Shift']) h.button(mod).click()
  h.button('Up arrow').click()
  assert.deepEqual(h.writes.at(-1), ['\x1b[1;8A', true])
  h.button('F1–F12').click()
  assert.equal(h.form.querySelector('[data-terminal-key-group="nav"]').hidden, true)
  assert.equal(h.form.querySelector('[data-terminal-key-group="fn"]').hidden, false)
  h.button('F12').click()
  assert.deepEqual(h.writes.at(-1), ['\x1b[24~', true])
  h.button('Lock modifiers').click()
  h.button('Ctrl').click()
  h.button('Shift').click()
  h.button('F2').click()
  h.button('F3').click()
  assert.deepEqual(h.writes.slice(-2), [['\x1b[1;6Q', true], ['\x1b[1;6R', true]])
  h.button('Lock modifiers').click()
  h.button('Ctrl').click()
  h.button('Tab').click()
  assert.deepEqual(h.writes.at(-1), ['\x1b[Z', true])
  h.button('Alt').click()
  assert.equal(h.document.querySelector('#outside').dispatchEvent(new h.window.InputEvent('beforeinput', {
    data: 'x', inputType: 'insertText', bubbles: true, cancelable: true,
  })), true)
  assert.equal(h.button('Alt').getAttribute('aria-pressed'), 'true')
  h.setWritable(false)
  assert.equal(h.button('Alt').getAttribute('aria-pressed'), 'false')
  assert.equal(h.button('F4').disabled, true)
  assert.equal(h.field.disabled, true)
  assert.equal(h.input('x'), true)
  assert.equal(h.writes.length, 5)
  assert.equal(toggle.disabled, false, 'reader can still collapse the panel')
  toggle.click()
  assert.equal(panel.hidden, true)
})

test('desktop does not gain the auxiliary keyboard', t => {
  const h = mount(t, { mobile: false })
  assert.equal(h.form, null)
})
