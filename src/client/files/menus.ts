import { button, inSidebar, localCopy, visible } from '../dom.js'
import { betterFiles, entrySelector, isBetterRow, mark, rootSelector } from '../selectors.js'
import type { ContextMenus, Inserted, MenuTarget, Point, SidebarRight } from '../host/contract.js'

type FileEntry = { anchor: HTMLElement; kind: 'file' | 'directory'; path: string; primary: HTMLButtonElement | null }

function dispatchContextMenu(target: HTMLElement, point: Point) {
  return !target.dispatchEvent(new MouseEvent('contextmenu', {
    bubbles: true, cancelable: true, composed: true, button: 2,
    clientX: point.x, clientY: point.y,
  }))
}

export function createFileMenus(sidebarRight: SidebarRight, inserted: Inserted) {
  let stopBetterMenu: (() => void) | null = null
  let nativeMenus: ContextMenus | undefined
  let fallback: { anchor: HTMLElement; release(): void } | null = null
  function closeFallback(restore = false) {
    const current = fallback
    fallback = null
    current?.release()
    if (restore && current && visible(current.anchor)) current.anchor.focus({ preventScroll: true })
  }
  function showFallback(target: MenuTarget, anchor: HTMLElement, primary: HTMLButtonElement | null, point: Point) {
    closeFallback()
    const copy = localCopy()
    const menu = document.createElement('div')
    menu.setAttribute(mark, 'fallback')
    menu.setAttribute('role', 'dialog')
    menu.setAttribute('aria-label', copy.actions)
    const action = (label: string, run: () => void) => {
      const element = button(label)
      element.addEventListener('click', run)
      menu.append(element)
    }
    if (primary && !primary.disabled) {
      const label = primary.hasAttribute('data-files-reload') ? copy.refresh
        : target.kind === 'file' ? copy.open
          : primary.getAttribute('aria-expanded') === 'true' ? copy.collapse : copy.expand
      action(label, () => { closeFallback(true); if (visible(primary)) primary.click() })
    }
    action(copy.copy, async () => {
      const path = target.value.path
      if (navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(path)
          if (fallback?.anchor === anchor) closeFallback(true)
          return
        } catch {}
      }
      if (fallback?.anchor !== anchor) return
      const field = document.createElement('input')
      field.readOnly = true
      field.value = path
      field.setAttribute('aria-label', copy.copy)
      menu.replaceChildren(field)
      field.focus()
      field.select()
    })
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !menu.contains(event.target) && !anchor.contains(event.target)) closeFallback()
    }
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeFallback(true) }
    }
    const reposition = () => {
      const { x, y } = point
      menu.style.left = Math.max(8, Math.min(x, window.innerWidth - menu.offsetWidth - 8)) + 'px'
      menu.style.top = Math.max(8, Math.min(y, window.innerHeight - menu.offsetHeight - 8)) + 'px'
    }
    fallback = { anchor, release() {
      document.removeEventListener('pointerdown', outside, true)
      document.removeEventListener('keydown', keydown, true)
      window.removeEventListener('resize', reposition)
      document.removeEventListener('scroll', reposition, true)
      menu.remove()
    } }
    document.body.append(menu)
    reposition()
    document.addEventListener('pointerdown', outside, true)
    document.addEventListener('keydown', keydown, true)
    window.addEventListener('resize', reposition)
    document.addEventListener('scroll', reposition, true)
    menu.querySelector('button')?.focus({ preventScroll: true })
  }
  function fileAt(anchor: HTMLElement): FileEntry | undefined {
    if (!visible(anchor) || !inSidebar(anchor)) return
    const kind = anchor.getAttribute('data-files-entry') ?? 'directory'
    if (kind !== 'file' && kind !== 'directory') return
    const path = anchor.getAttribute('data-files-path') || anchor.title
    if (!path) return
    const primary = anchor.matches(entrySelector)
      ? anchor.querySelector<HTMLButtonElement>(':scope > button:first-child, :scope > div:first-child > button:first-child')
      : anchor.parentElement?.querySelector<HTMLButtonElement>('[data-files-reload]') ?? null
    return { anchor, kind, path, primary }
  }

  function openFileMenu(file: FileEntry, point: Point) {
    const kinds = nativeMenus?.registeredKinds?.getSnapshot()
    const menu = !kinds || kinds.includes(file.kind) ? nativeMenus : undefined
    // DSH binds the row gesture to the primary button and the root gesture to the path label.
    // The native binding captures the file host, which is not present on the row's DOM.
    const trigger = file.anchor.matches(rootSelector) ? file.anchor : file.primary
    if (menu && trigger && dispatchContextMenu(trigger, point)) {
      closeFallback()
      return
    }
    const target = sidebarRight.focusedTarget(file.anchor)
    if (!target) return
    const value = file.kind === 'directory'
      ? { sessionId: target.sessionId, path: file.path }
      : { sessionId: target.sessionId, paneId: target.paneId, path: file.path }
    const menuTarget: MenuTarget = { kind: file.kind, value }
    if (menu) {
      closeFallback()
      menu.open(menuTarget, point)
    } else showFallback(menuTarget, file.anchor, file.primary, point)
  }

  function fileHost(row: HTMLElement) {
    if (row.matches(rootSelector)) return row.parentElement
    const first = row.firstElementChild
    return first instanceof HTMLDivElement ? first : row
  }

  // Better Sidebar renders its actual menu in a body portal. Keep the
  // native action handlers, but place the popup opened from our touch
  // button independently of CSS anchor fallbacks on mobile Safari.
  const betterPopup = 'body > [role="menu"][data-anchor-side]:not([data-context-menu])'
  function trackBetterPopup(scope: HTMLElement, control: HTMLButtonElement, previous: ReadonlySet<HTMLElement>) {
    const viewport = window.visualViewport
    const deadline = Date.now() + 1600
    const changed = new Map<string, [value: string, priority: string]>()
    let activeMenu: HTMLElement | null = null
    let frame: number | null = null
    let timer: number | null = null
    let resize: ResizeObserver | null = null
    let finished = false
    const remember = (name: string) => {
      if (!activeMenu) return
      if (!changed.has(name)) changed.set(name, [activeMenu.style.getPropertyValue(name), activeMenu.style.getPropertyPriority(name)])
    }
    const set = (name: string, value: string) => {
      if (!activeMenu) return
      remember(name)
      if (activeMenu.style.getPropertyValue(name) !== value || activeMenu.style.getPropertyPriority(name) !== 'important') {
        activeMenu.style.setProperty(name, value, 'important')
      }
    }
    const restore = () => {
      resize?.disconnect()
      resize = null
      if (activeMenu) for (const [name, [value, priority]] of changed) {
        if (value) activeMenu.style.setProperty(name, value, priority)
        else activeMenu.style.removeProperty(name)
      }
      changed.clear()
      activeMenu = null
    }

    function place() {
      if (!activeMenu) return
      const width = viewport?.width ?? window.innerWidth
      const height = viewport?.height ?? window.innerHeight
      const vx = viewport?.offsetLeft ?? 0
      const vy = viewport?.offsetTop ?? 0
      const gap = 8
      if (width <= 2 * gap || height <= 2 * gap) return
      for (const [name, value] of [
        ['position', 'fixed'], ['right', 'auto'], ['bottom', 'auto'], ['margin', '0px'],
        ['position-anchor', 'auto'], ['position-try-fallbacks', 'none'], ['position-area', 'none'],
        ['max-width', (width - 2 * gap) + 'px'], ['max-height', (height - 2 * gap) + 'px'],
        ['overflow-y', 'auto'],
      ]) set(name, value)
      const lastLeft = activeMenu.style.getPropertyPriority('left') === 'important'
        ? Number.parseFloat(activeMenu.style.left) : NaN
      const lastTop = activeMenu.style.getPropertyPriority('top') === 'important'
        ? Number.parseFloat(activeMenu.style.top) : NaN
      if (Number.isNaN(lastLeft)) set('left', '0px')
      if (Number.isNaN(lastTop)) set('top', '0px')
      const popup = activeMenu.getBoundingClientRect()
      const anchor = control.getBoundingClientRect()
      // Infer the fixed CSS origin in the engine's client-coordinate
      // system rather than assuming rects and visualViewport offsets
      // always have the same origin during iOS zoom/pan.
      const ox = popup.left - (Number.isNaN(lastLeft) ? 0 : lastLeft)
      const oy = popup.top - (Number.isNaN(lastTop) ? 0 : lastTop)
      const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max))
      const above = anchor.top - oy - gap - popup.height
      const below = anchor.bottom - oy + gap
      const top = below + popup.height <= vy + height - gap ? below : above
      set('left', Math.round(clamp(anchor.right - ox - popup.width, vx + gap, vx + width - gap - popup.width)) + 'px')
      set('top', Math.round(clamp(top, vy + gap, vy + height - gap - popup.height)) + 'px')
    }

    const fit = () => {
      frame = null
      if (finished) return
      if (!visible(control)) { stop(); return }
      const available = [...document.querySelectorAll<HTMLElement>(betterPopup)]
      if (activeMenu && !available.includes(activeMenu)) { stop(); return }
      if (!activeMenu) {
        const fresh = available.filter(menu => !previous.has(menu))
        // The fixed anchor belongs to the explorer, not the portaled
        // element; a supported CSSOM can identify its owning popup.
        const names = new Set([...scope.children].filter((child): child is HTMLSpanElement => child instanceof HTMLSpanElement)
          .map(child => child.style.getPropertyValue('anchor-name')).filter(Boolean))
        const owned = available.filter(menu => names.has(menu.style.getPropertyValue('position-anchor')))
        const candidate = owned.length === 1 ? owned[0] : fresh.length === 1 ? fresh[0] : null
        if (candidate) {
          activeMenu = candidate
          if (typeof ResizeObserver === 'function') {
            resize = new ResizeObserver(scheduleFit)
            resize.observe(activeMenu)
          }
        } else if (Date.now() >= deadline) { stop(); return }
      }
      if (activeMenu) place()
    }
    const scheduleFit = () => {
      if (!finished && frame === null) frame = window.requestAnimationFrame(fit)
    }
    const mutation = new MutationObserver(scheduleFit)
    // Observe replacement and content so a deferred React render or
    // async menu items cannot leave a one-time measurement behind.
    mutation.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['role'] })
    viewport?.addEventListener('resize', scheduleFit)
    viewport?.addEventListener('scroll', scheduleFit)
    window.addEventListener('resize', scheduleFit)
    const stop = () => {
      if (finished) return
      finished = true
      if (frame !== null) window.cancelAnimationFrame(frame)
      if (timer !== null) window.clearTimeout(timer)
      mutation.disconnect()
      viewport?.removeEventListener('resize', scheduleFit)
      viewport?.removeEventListener('scroll', scheduleFit)
      window.removeEventListener('resize', scheduleFit)
      restore()
      if (stopBetterMenu === stop) stopBetterMenu = null
    }
    timer = window.setTimeout(scheduleFit, 1650)
    scheduleFit()
    return stop
  }

  function openBetterMenu(row: HTMLElement, control: HTMLButtonElement, point: Point) {
    if (!visible(row) || !isBetterRow(row)) return
    stopBetterMenu?.()
    const previous = new Set(document.querySelectorAll<HTMLElement>(betterPopup))
    const handled = dispatchContextMenu(row, point)
    const scope = row.closest<HTMLElement>(betterFiles)
    if (handled && scope) stopBetterMenu = trackBetterPopup(scope, control, previous)
  }

  function attachFileMenu(row: HTMLElement, host: HTMLElement, better: boolean) {
    let entry = inserted.get(row)
    if (!entry) {
      const control = button('⋯')
      control.setAttribute(mark, 'file-menu')
      control.setAttribute('aria-haspopup', 'menu')
      control.setAttribute('data-context-menu-trigger', '')
      if (better) {
        control.setAttribute('data-better-menu', '')
        // Better Sidebar assigns Enter/Space to the enclosing file row.
        control.addEventListener('keydown', event => {
          if (event.key === 'Enter' || event.key === ' ') event.stopPropagation()
        })
      }
      control.addEventListener('click', event => {
        event.preventDefault()
        event.stopPropagation()
        const rect = control.getBoundingClientRect()
        const point = { x: rect.left, y: rect.bottom }
        if (better) {
          // Keep Better Sidebar's own menu and its action handlers.
          openBetterMenu(row, control, point)
        } else {
          const file = fileAt(row)
          if (file) openFileMenu(file, point)
        }
      })
      entry = { element: control, release() { control.remove() } }
      inserted.set(row, entry)
    }
    entry.element.toggleAttribute('data-flat-menu', !better && host === row)
    const path = better ? row.title : fileAt(row)?.path
    const name = path?.split(/[/\\]/).filter(Boolean).at(-1) ?? path
    const label = localCopy().actions + ': ' + name
    if (entry.element.getAttribute('aria-label') !== label) entry.element.setAttribute('aria-label', label)
    if (entry.element.parentElement !== host) {
      if (row.matches(rootSelector)) row.after(entry.element)
      else if (!better && host === row) row.insertBefore(entry.element, row.firstElementChild?.nextSibling ?? null)
      else host.append(entry.element)
    }
  }

  return {
    fileAt, fileHost, attachFileMenu,
    setNativeMenus(value: ContextMenus | undefined) { nativeMenus = value },
    dispose() { closeFallback(); stopBetterMenu?.() },
  }
}
