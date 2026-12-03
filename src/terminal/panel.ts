import { button, localCopy } from '../dom.js'
import { mark, zh } from '../selectors.js'
import type { Inserted, TerminalModel } from '../host/contract.js'
import { shifted, terminalBytes } from './keys.js'

type KeySpec = [key: string, caption?: string, name?: string]
type ActionOptions = { name?: string; writable?: boolean }
const modifierSpecs = [[4, 'Ctrl'], [2, 'Alt'], [1, 'Shift']] as const

export function attachTerminal(terminal: HTMLElement, model: TerminalModel, inserted: Inserted, viewOf: (terminal: HTMLElement) => TerminalModel | undefined) {
  const entry = inserted.get(terminal)
  if (entry?.model === model) {
    if (entry.element.parentNode !== terminal) terminal.append(entry.element)
    return
  }
  entry?.release()
  const copy = localCopy()
  const cn = copy === zh
  const form = document.createElement('form')
  form.setAttribute(mark, 'terminal')
  const row = (attr: string) => {
    const node = document.createElement('div')
    node.setAttribute(attr, '')
    return node
  }
  const line = row('data-terminal-input-row')
  const input = document.createElement('textarea')
  input.rows = 2
  input.autocomplete = 'off'
  input.autocapitalize = 'off'
  input.setAttribute('autocorrect', 'off')
  input.spellcheck = false
  input.enterKeyHint = 'enter'
  input.placeholder = copy.input
  input.setAttribute('aria-label', copy.input)
  const enter = button(copy.send)
  enter.type = 'submit'
  line.append(input, enter)
  const quick = row('data-terminal-quick')
  quick.setAttribute('role', 'group')
  quick.setAttribute('aria-label', cn ? '终端修饰键与快捷键' : 'Terminal modifiers and shortcuts')
  const panel = row('data-terminal-extra')
  panel.hidden = true
  const tabs = row('data-terminal-tabs')
  tabs.setAttribute('role', 'group')
  tabs.setAttribute('aria-label', cn ? '快捷键分组' : 'Shortcut groups')
  const groups: [HTMLButtonElement, HTMLDivElement][] = []
  const status = row('data-terminal-mod-status')
  status.setAttribute('role', 'status')
  status.hidden = true
  const gated = [input, enter]
  const modifierButtons = new Map<number, HTMLButtonElement>()
  const letters = new Map<string, HTMLButtonElement>()
  let modifiers = 0, locked = false, composing = false
  let message = ''
  const ready = () => !composing && viewOf(terminal) === model && model.state.getSnapshot().writable
  const send = (text: string) => {
    if (!ready()) return false
    model.write(text, true)
    return true
  }
  const keepInput = (event: PointerEvent) => {
    if (document.activeElement === input) event.preventDefault()
  }
  const action = (label: string, use: () => void, { name, writable = true }: ActionOptions = {}) => {
    const key = button(label)
    if (name) key.setAttribute('aria-label', name)
    key.addEventListener('pointerdown', keepInput)
    key.addEventListener('click', use)
    if (writable) gated.push(key)
    return key
  }
  const dialog = document.createElement('dialog')
  dialog.setAttribute('data-terminal-input-dialog', '')
  dialog.setAttribute('aria-label', copy.input)
  const header = document.createElement('header')
  const title = document.createElement('h2')
  title.textContent = copy.input
  const editorBody = row('data-terminal-input-editor')
  const editorFooter = document.createElement('footer')
  const icon = (control: HTMLButtonElement, paths: string) => {
    const ns = 'http://www.w3.org/2000/svg'
    const svg = document.createElementNS(ns, 'svg')
    for (const [key, value] of Object.entries({ width: '18', height: '18', viewBox: '0 0 24 24',
      fill: 'none', stroke: 'currentColor', 'stroke-width': '1.7', 'stroke-linecap': 'round',
      'stroke-linejoin': 'round', 'aria-hidden': 'true' })) svg.setAttribute(key, value)
    const path = document.createElementNS(ns, 'path')
    path.setAttribute('d', paths)
    svg.append(path)
    control.append(svg)
  }
  const selection = () => [input.selectionStart, input.selectionEnd, input.selectionDirection] as const
  const restoreEditor = (focus = true) => {
    if (!dialog.open && input.parentNode === line) return
    const cursor = selection()
    if (dialog.open) dialog.close()
    line.prepend(input)
    input.setSelectionRange(...cursor)
    zoom.setAttribute('aria-expanded', 'false')
    if (focus && form.isConnected) zoom.focus({ preventScroll: true })
    syncRoom()
  }
  const closeEditor = action('', () => restoreEditor(), { name: cn ? '关闭终端输入框' : 'Close terminal editor', writable: false })
  closeEditor.setAttribute('data-terminal-input-close', '')
  icon(closeEditor, 'M6 6l12 12M18 6 6 18')
  header.append(title, closeEditor)
  const saveEditor = action(cn ? '保存' : 'Save', () => { if (!composing) restoreEditor() }, { writable: false })
  editorFooter.append(saveEditor)
  dialog.append(header, editorBody, editorFooter)
  const zoom = action('', () => {
    if (dialog.open) return
    const cursor = selection()
    editorBody.append(input)
    syncEditorViewport(dialog)
    try { dialog.showModal() }
    catch { restoreEditor(false); return }
    zoom.setAttribute('aria-expanded', 'true')
    input.focus({ preventScroll: true })
    input.setSelectionRange(...cursor)
  }, { name: cn ? '放大终端输入框' : 'Enlarge terminal input', writable: false })
  zoom.setAttribute('data-terminal-input-zoom', '')
  zoom.setAttribute('aria-haspopup', 'dialog')
  zoom.setAttribute('aria-expanded', 'false')
  icon(zoom, 'M14 4h6v6m0-6-7 7M10 20H4v-6m0 6 7-7')
  dialog.addEventListener('cancel', event => { event.preventDefault(); restoreEditor() })
  dialog.addEventListener('close', () => { if (!dialog.open) restoreEditor() })
  line.insertBefore(zoom, enter)
  const outputDialog = document.createElement('dialog')
  const outputTitle = cn ? '复制终端屏幕' : 'Copy terminal screen'
  outputDialog.setAttribute('data-terminal-copy-dialog', '')
  outputDialog.setAttribute('aria-label', outputTitle)
  const outputHead = document.createElement('header')
  const outputHeading = document.createElement('h2')
  outputHeading.textContent = outputTitle
  const outputBody = row('data-terminal-copy-body')
  const output = document.createElement('textarea')
  output.readOnly = true
  output.inputMode = 'none'
  output.spellcheck = false
  output.wrap = 'off'
  output.setAttribute('aria-label', cn ? '终端屏幕文本' : 'Terminal screen text')
  outputBody.append(output)
  const outputFooter = document.createElement('footer')
  const copyStatus = row('data-terminal-copy-status')
  copyStatus.setAttribute('role', 'status')
  let outputGeneration = 0
  const closeOutput = () => {
    if (!outputDialog.open) return
    outputDialog.close()
    clearOutput()
    if (form.isConnected) copyButton.focus({ preventScroll: true })
  }
  function clearOutput() {
    if (outputDialog.open) return
    outputGeneration++
    output.value = ''
    copyStatus.textContent = ''
    copyButton.setAttribute('aria-expanded', 'false')
  }
  const closeCopy = action('', closeOutput, { name: cn ? '关闭复制窗口' : 'Close copy dialog', writable: false })
  closeCopy.setAttribute('data-terminal-input-close', '')
  icon(closeCopy, 'M6 6l12 12M18 6 6 18')
  outputHead.append(outputHeading, closeCopy)
  const copyOutput = async (all: boolean) => {
    const start = all ? 0 : output.selectionStart
    const end = all ? output.value.length : output.selectionEnd
    if (start === end) {
      copyStatus.textContent = cn ? '先在文本中选择要复制的内容。' : 'Select text to copy first.'
      return
    }
    const generation = outputGeneration
    const activateSelection = () => {
      output.focus({ preventScroll: true })
      output.setSelectionRange(start, end)
    }
    let copied = false
    // Secure pages can use the clipboard directly. On LAN HTTP, try the
    // browser's copy command synchronously in the user gesture instead.
    if (typeof navigator.clipboard?.writeText === 'function') {
      try { await navigator.clipboard.writeText(output.value.slice(start, end)); copied = true } catch {}
    } else {
      activateSelection()
      try { copied = document.execCommand?.('copy') === true } catch {}
    }
    if (!outputDialog.open || generation !== outputGeneration) return
    if (!copied) activateSelection()
    copyStatus.textContent = copied ? (cn ? '已复制' : 'Copied') :
      (cn ? '文本已选中，请使用系统菜单中的「复制」。' : 'Text selected. Tap Copy in the system selection menu.')
  }
  const selectedOutput = action(cn ? '复制所选' : 'Copy selected', () => void copyOutput(false), { writable: false })
  const fullOutput = action(cn ? '复制屏幕' : 'Copy screen', () => void copyOutput(true), { writable: false })
  for (const control of [selectedOutput, fullOutput]) control.addEventListener('pointerdown', event => {
    if (document.activeElement === output) event.preventDefault()
  })
  outputFooter.append(selectedOutput, fullOutput, copyStatus)
  outputDialog.append(outputHead, outputBody, outputFooter)
  const copyButton = action('', () => {
    if (outputDialog.open || viewOf(terminal) !== model) return
    const rows = terminal.querySelector('.xterm .xterm-rows')
    if (!rows) return
    // The DSH view does not expose the private xterm buffer. Read only
    // what its DOM renderer currently displays, without synthetic scrolling.
    const lines = Array.from(rows.children, line => (line.textContent ?? '').trimEnd())
    while (lines.at(-1) === '') lines.pop()
    output.value = lines.join('\n')
    selectedOutput.disabled = fullOutput.disabled = !output.value
    copyStatus.textContent = output.value ? '' : (cn ? '此屏幕没有文本。' : 'No text on this screen.')
    syncEditorViewport(outputDialog)
    try { outputDialog.showModal() }
    catch { clearOutput(); return }
    copyButton.setAttribute('aria-expanded', 'true')
    closeCopy.focus({ preventScroll: true })
  }, { name: outputTitle, writable: false })
  copyButton.setAttribute('data-terminal-copy', '')
  copyButton.setAttribute('aria-haspopup', 'dialog')
  copyButton.setAttribute('aria-expanded', 'false')
  icon(copyButton, 'M8 8h11v12H8zM16 8V4H4v12h4')
  output.addEventListener('keydown', event => event.stopPropagation())
  outputDialog.addEventListener('cancel', event => { event.preventDefault(); closeOutput() })
  outputDialog.addEventListener('close', clearOutput)
  line.insertBefore(copyButton, enter)
  const paintModifiers = () => {
    for (const [bit, key] of modifierButtons) key.setAttribute('aria-pressed', String(Boolean(modifiers & bit)))
    lock.setAttribute('aria-pressed', String(locked))
    for (const [key, control] of letters) control.textContent = modifiers & 1 ? shifted(key) : key
    const active = modifierSpecs
      .filter(([bit]) => modifiers & bit).map(([, label]) => label).join(' + ')
    const suffix = locked ? (cn ? ' · 已锁定' : ' · locked') : (cn ? ' · 下一个键' : ' · next key')
    status.textContent = message || (active ? active + suffix : '')
    status.hidden = !status.textContent
  }
  const clearAfterKey = () => {
    if (!locked) modifiers = 0
    message = ''
    paintModifiers()
  }
  const unsupported = () => {
    message = cn ? '终端不识别这个组合键' : 'This combination has no standard terminal encoding'
    paintModifiers()
  }
  const pressKey = (key: string, bits = modifiers) => {
    if (!ready()) return false
    const bytes = terminalBytes(key, bits)
    if (bytes === null) { unsupported(); return false }
    if (!send(bytes)) return false
    clearAfterKey()
    return true
  }

  for (const [bit, label] of modifierSpecs) {
    const key = action(label, () => {
      modifiers ^= bit
      message = ''
      paintModifiers()
    })
    modifierButtons.set(bit, key)
    quick.append(key)
  }
  quick.append(action('Esc', () => pressKey('Escape')), action('Tab', () => pressKey('Tab')),
    action('Ctrl+C', () => pressKey('c', 4)))
  const moreLabel = cn ? '更多终端按键' : 'More terminal keys'
  const more = action('⌨︎', () => {
    panel.hidden = !panel.hidden
    more.setAttribute('aria-expanded', String(!panel.hidden))
  }, { name: moreLabel, writable: false })
  more.setAttribute('aria-expanded', 'false')
  panel.setAttribute('role', 'group')
  panel.setAttribute('aria-label', moreLabel)
  quick.append(more)
  const lock = action(cn ? '锁定' : 'Lock', () => {
    locked = !locked
    message = ''
    paintModifiers()
  }, { name: cn ? '锁定修饰键' : 'Lock modifiers' })
  function addGroup(id: string, label: string, specs: KeySpec[] = []) {
    const group = row('data-terminal-key-group')
    group.setAttribute('data-terminal-key-group', id)
    group.setAttribute('role', 'group')
    group.setAttribute('aria-label', label)
    const tab = action(label, () => {
      for (const [b, g] of groups) {
        g.hidden = g !== group
        b.setAttribute('aria-pressed', String(g === group))
      }
    }, { writable: false })
    group.hidden = groups.length !== 0
    tab.setAttribute('aria-pressed', String(!group.hidden))
    groups.push([tab, group])
    tabs.append(tab)
    for (const [key, caption = key, name] of specs) group.append(action(caption, () => pressKey(key), { name }))
    return group
  }
  const english = addGroup('letters', cn ? '英文' : 'English')
  for (const keys of ['1234567890', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm']) {
    const keyRow = row('data-terminal-key-row')
    for (const key of keys) {
      const control = action(key, () => pressKey(key))
      letters.set(key, control)
      keyRow.append(control)
    }
    english.append(keyRow)
  }
  addGroup('nav', cn ? '导航' : 'Nav', [
    ['ArrowLeft', '←', cn ? '左方向键' : 'Left arrow'], ['ArrowUp', '↑', cn ? '上方向键' : 'Up arrow'],
    ['ArrowDown', '↓', cn ? '下方向键' : 'Down arrow'], ['ArrowRight', '→', cn ? '右方向键' : 'Right arrow'],
    ['Home'], ['End'], ['PageUp', 'PgUp'], ['PageDown', 'PgDn'], ['Insert', 'Ins'], ['Delete', 'Del'],
    ['Backspace', '⌫', cn ? '退格' : 'Backspace'], ['Enter', '↵', cn ? '终端回车' : 'Terminal Enter'],
  ])
  addGroup('fn', 'F1–F12', Array.from({ length: 12 }, (_, i) => ['F' + (i + 1)]))
  addGroup('symbols', cn ? '符号' : 'Symbols', Array.from("`~-_=+[]{}\\|;:'\",.<>/?@#$%^&*()! ").map(key =>
    key === ' ' ? [key, '␣', cn ? '空格' : 'Space'] : [key]))
  tabs.append(lock)
  panel.append(tabs, ...groups.map(([, group]) => group))
  form.append(line, quick, status, panel, dialog, outputDialog)

  input.addEventListener('compositionstart', () => { composing = true })
  input.addEventListener('compositionend', () => { composing = false })
  // The system keyboard always edits the draft. Only the virtual
  // buttons above interpret the combination modifiers.
  input.addEventListener('keydown', event => event.stopPropagation())
  enter.addEventListener('pointerdown', keepInput)
  form.addEventListener('submit', event => {
    event.preventDefault()
    if (dialog.open || outputDialog.open || !ready()) return
    // Keep the user's line boundaries, but do not allow pasted escape
    // sequences to become terminal controls.
    const draft = input.value.replace(/[\x00-\x08\x0b-\x1f\x7f-\x9f]/g, '')
    let pasted = false
    const native = terminal.querySelector('.xterm-helper-textarea')
    if (draft.includes('\n') && native && typeof DataTransfer === 'function' && typeof ClipboardEvent === 'function') {
      // Use the mounted emulator's paste handling, including bracketed
      // paste when enabled by the app. This never reads the clipboard.
      try {
        const transfer = new DataTransfer()
        transfer.setData('text/plain', draft)
        const paste = new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: transfer })
        if (paste.clipboardData) {
          // xterm stops propagation but does not preventDefault. Check
          // at its already-mounted target, before dispatch resets flags.
          const completed = (event: Event) => {
            if (event === paste) pasted = event.cancelBubble || event.defaultPrevented
          }
          native.addEventListener('paste', completed)
          try { native.dispatchEvent(paste) }
          finally { native.removeEventListener('paste', completed) }
        }
      } catch {} // Legacy browsers supply neither a usable paste event nor bracketed paste here.
    }
    if (send((pasted ? '' : draft.replaceAll('\n', '\r')) + '\r')) input.value = ''
  })
  let disabledState: boolean | undefined
  const stateChanged = () => {
    const disabled = !model.state.getSnapshot().writable
    if (disabled === disabledState) return
    disabledState = disabled
    for (const field of gated) field.disabled = disabled
    if (disabled) { modifiers = 0; locked = false; message = '' }
    paintModifiers()
  }
  const viewport = window.visualViewport
  const syncEditorViewport = (surface: HTMLDialogElement) => {
    const width = viewport?.width || window.innerWidth
    const height = viewport?.height || window.innerHeight
    for (const [name, value] of Object.entries({ width, height, x: (viewport?.offsetLeft ?? 0) + width / 2,
      y: (viewport?.offsetTop ?? 0) + height / 2 })) surface.style.setProperty('--dsh-editor-' + name, value + 'px')
  }
  const clearRoom = () => {
    form.removeAttribute('data-mobile-keyboard')
    terminal.style.removeProperty('--dsh-mobile-terminal-room')
  }
  const syncRoom = () => {
    if (dialog.open) syncEditorViewport(dialog)
    if (outputDialog.open) syncEditorViewport(outputDialog)
    if (!viewport || viewport.scale !== 1 || !form.contains(document.activeElement) ||
      window.innerHeight - viewport.height - viewport.offsetTop < 80) return clearRoom()
    const room = viewport.height + viewport.offsetTop - terminal.getBoundingClientRect().top
    terminal.style.setProperty('--dsh-mobile-terminal-room', Math.max(0, room) + 'px')
    form.setAttribute('data-mobile-keyboard', '')
  }
  window.addEventListener('resize', syncRoom)
  viewport?.addEventListener('resize', syncRoom)
  viewport?.addEventListener('scroll', syncRoom)
  form.addEventListener('focusin', syncRoom)
  form.addEventListener('focusout', () => queueMicrotask(syncRoom))
  const unsub = model.state.subscribe(stateChanged)
  stateChanged()
  terminal.append(form)
  inserted.set(terminal, { model, element: form, release() {
    unsub()
    window.removeEventListener('resize', syncRoom)
    if (dialog.open) restoreEditor(false)
    if (outputDialog.open) outputDialog.close()
    clearOutput()
    viewport?.removeEventListener('resize', syncRoom)
    viewport?.removeEventListener('scroll', syncRoom)
    form.remove()
    clearRoom()
  } })
}
