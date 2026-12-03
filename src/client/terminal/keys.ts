// VT/xterm input. Printable modifiers use the classic control bytes
// and ESC-prefixed Alt. Navigation and function keys use CSI parameters.
const shiftKeys = Object.fromEntries(Array.from("1234567890-=[]\\;'`,./", (key, i) => [key, "!@#$%^&*()_+{}|:\"~<>?"[i]]))
const controlKeys: Readonly<Record<string, number | undefined>> = { ' ': 0, '@': 0, '2': 0, '[': 27, '3': 27,
  '\\': 28, '4': 28, ']': 29, '5': 29, '^': 30, '6': 30,
  '_': 31, '/': 31, '7': 31, '?': 127, '8': 127 }
const cursorKeys: Readonly<Record<string, string | undefined>> = { ArrowUp: 'A', ArrowDown: 'B', ArrowRight: 'C', ArrowLeft: 'D', Home: 'H', End: 'F' }
const fnKeys: Readonly<Record<string, string | undefined>> = { F1: 'P', F2: 'Q', F3: 'R', F4: 'S' }
const editKeys: Readonly<Record<string, number | undefined>> = { Insert: 2, Delete: 3, PageUp: 5, PageDown: 6,
  F5: 15, F6: 17, F7: 18, F8: 19, F9: 20, F10: 21, F11: 23, F12: 24 }
export const shifted = (key: string) => shiftKeys[key] ?? key.toUpperCase()
export function terminalBytes(key: string, modifiers: number): string | null {
  const esc = '\x1b'
  const shift = (modifiers & 1) !== 0
  const alt = (modifiers & 2) !== 0
  const ctrl = (modifiers & 4) !== 0
  const prefix = alt ? esc : ''
  if (Object.hasOwn(cursorKeys, key)) return esc + '[' + (modifiers ? '1;' + (modifiers + 1) : '') + cursorKeys[key]
  if (Object.hasOwn(fnKeys, key)) return esc + (modifiers ? '[1;' + (modifiers + 1) : 'O') + fnKeys[key]
  if (Object.hasOwn(editKeys, key)) return esc + '[' + editKeys[key] + (modifiers ? ';' + (modifiers + 1) : '') + '~'
  if (key === 'Backspace') return prefix + (ctrl ? '\b' : '\x7f')
  if (key === 'Enter' || key === 'Escape' || key === 'Tab') {
    if (ctrl) return null
    return prefix + (key === 'Enter' ? '\r' : key === 'Escape' ? esc : shift ? esc + '[Z' : '\t')
  }
  if (!/^[\x20-\x7e]$/.test(key)) return null
  let value = shift ? shifted(key) : key
  if (ctrl) {
    const code = /^[a-z]$/i.test(value) ? value.toUpperCase().charCodeAt(0) - 64
      : controlKeys[value] ?? controlKeys[key]
    if (code === undefined) return null
    value = String.fromCharCode(code)
  }
  return prefix + value
}
