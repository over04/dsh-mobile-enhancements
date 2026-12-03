import { inSidebar, isElement, visible } from './dom.js'
import { betterFiles, betterRow, entrySelector, isBetterRow, mark, owner, query, rootSelector } from './selectors.js'
import { css } from './styles.js'
import { createFileMenus } from './files/menus.js'
import { mountTranslationScroll } from './translation/scroll.js'
import { terminalView } from './host/terminal.js'
import type { HostContext, Inserted } from './host/contract.js'
import { attachTerminal } from './terminal/panel.js'

export function mount(ctx: HostContext) {
  const inserted: Inserted = new Map()
  const files = createFileMenus(ctx.sidebarRight, inserted)
  const viewOf = (terminal: HTMLElement) => terminalView(ctx, terminal)
  const media = window.matchMedia(query)
  const mobile = () => media.matches || navigator.maxTouchPoints > 0
  const touchMedia = window.matchMedia('(any-pointer: coarse)')
  const stopTranslationScroll = mountTranslationScroll(touchMedia, () => touchMedia.matches || navigator.maxTouchPoints > 0)
  let frame: number | null = null
  let dead = false
  const style = document.createElement('style')
  style.setAttribute(mark, 'style')
  style.textContent = css
  function reconcile() {
    if (dead) return
    const wanted = new Set<HTMLElement>()
    if (mobile()) {
      if (!style.isConnected) document.head.append(style)
      for (const scope of document.querySelectorAll(owner)) {
        for (const row of scope.querySelectorAll<HTMLElement>(entrySelector + ', ' + rootSelector)) {
          if (!files.fileAt(row)) continue
          const host = files.fileHost(row)
          if (!host) continue
          // Recent DSH already supplies its own visible mobile action.
          if (Array.from(host.querySelectorAll('button[data-context-menu-trigger][aria-haspopup="menu"]:not([' + mark + '])'))
            .some(control => !control.closest(entrySelector) || control.closest(entrySelector) === row)) continue
          wanted.add(row)
          files.attachFileMenu(row, host, false)
        }
        for (const terminal of scope.querySelectorAll<HTMLElement>('[data-sidebar-terminal]')) {
          const model = viewOf(terminal)
          if (!model) continue
          wanted.add(terminal)
          attachTerminal(terminal, model, inserted, viewOf)
        }
      }
      for (const row of document.querySelectorAll<HTMLElement>(betterFiles + ' ' + betterRow)) {
        if (!isBetterRow(row) || !visible(row)) continue
        wanted.add(row)
        files.attachFileMenu(row, row, true)
      }
    } else style.remove()
    for (const [anchor, entry] of inserted) if (!wanted.has(anchor)) {
      entry.release()
      inserted.delete(anchor)
    }
  }
  function schedule() {
    if (!dead && frame === null) frame = window.requestAnimationFrame(() => { frame = null; reconcile() })
  }
  const observer = new MutationObserver((records) => {
    if (records.some((record) => {
      const target = record.target
      if (!isElement(target) || target.closest('[' + mark + ']')) return false
      if (record.type === 'attributes') return target === document.documentElement ||
        inSidebar(target) || Boolean(target.closest(betterFiles) || target.querySelector(owner + ', ' + betterFiles))
      if (inSidebar(target) || target.closest(betterFiles)) return [...record.addedNodes, ...record.removedNodes].some((n) =>
        isElement(n) && !target.closest('.xterm') && (n.matches('.xterm') || !n.closest('.xterm'))
          && (!n.hasAttribute(mark) || !n.isConnected))
      return [...record.addedNodes, ...record.removedNodes].some((n) =>
        isElement(n) && (n.matches(owner + ', ' + betterFiles) || n.querySelector(owner + ', ' + betterFiles)))
    })) schedule()
  })
  observer.observe(document.documentElement, { subtree: true, childList: true, attributes: true,
    attributeFilter: ['hidden', 'aria-hidden', 'aria-selected', 'lang', 'data-sidebar-right-open', 'data-files-path', 'data-sidebar-surface', 'title'] })
  // Newer DSH releases contribute native file menus; older ones keep the fallback.
  const menuFiber = ctx.inject(['contextMenus'], (scope) => {
    scope.effect(() => {
      files.setNativeMenus(scope.contextMenus)
      return () => { files.setNativeMenus(undefined) }
    })
  })
  media.addEventListener('change', schedule)
  reconcile()
  return () => {
    dead = true
    observer.disconnect()
    menuFiber?.dispose()
    files.dispose()
    media.removeEventListener('change', schedule)
    if (frame !== null) window.cancelAnimationFrame(frame)
    stopTranslationScroll()
    for (const entry of inserted.values()) entry.release()
    inserted.clear()
    style.remove()
  }
}
