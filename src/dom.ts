import { en, owner, zh } from './selectors.js'

export function localCopy() {
  return /^zh\b/i.test(document.documentElement.lang || navigator.language) ? zh : en
}

export function button(label: string) {
  const control = document.createElement('button')
  control.type = 'button'
  control.textContent = label
  return control
}

export const inSidebar = (el: Element | null | undefined): boolean => Boolean(el?.closest(owner))
export const visible = <T extends Element>(el: T | null | undefined): el is T =>
  Boolean(el?.isConnected && !el.closest('[hidden], [aria-hidden="true"]'))
export function isElement(node: EventTarget | null): node is Element {
  return node instanceof Element
}
