import { isElement } from './dom.js'

const conversation = '[data-conversation-scroll]'
const process = '[data-step-process-body]'
const flow = '[data-chat-flow]'
const row = '[data-chat-anchor-key]'
const block = 'p, li, pre, blockquote, h1, h2, h3, h4, h5, h6, table'
const hidden = '[hidden], [aria-hidden="true"]'
const chatChrome = '[data-composer-seat], [data-chat-turn-spacer]'
const structure = [conversation, process, flow, chatChrome].join(', ')
// Native scrollTop is fractional while scrollHeight and clientHeight are rounded.
const pixel = 1
const scrollKeys = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '])

function position(port: HTMLElement) {
  const end = Math.max(0, port.scrollHeight - port.clientHeight)
  // Safari reports offsets outside the range during rubber-banding.
  return { end, top: Math.max(0, Math.min(end, port.scrollTop)) }
}

type Landmark = {
  row: HTMLElement
  key: string
  item: HTMLElement
  index: number
  text?: string
  offset: number
  progress: number
}

function readingLandmark(port: HTMLElement, owns: (node: Element) => boolean): Landmark | undefined {
  const box = port.getBoundingClientRect()
  const outer = port.matches(process) ? port.closest(conversation)?.getBoundingClientRect() : undefined
  const viewport = window.visualViewport
  const screenTop = viewport?.offsetTop ?? 0
  const top = Math.max(box.top, outer?.top ?? 0, screenTop)
  const bottom = Math.min(box.bottom, outer?.bottom ?? window.innerHeight, screenTop + (viewport?.height ?? window.innerHeight))
  function remember(owner: HTMLElement, item: HTMLElement): Landmark {
    const bounds = item.getBoundingClientRect()
    const progress = item !== owner && bounds.height > 0
      ? Math.max(0, Math.min(1, (top - bounds.top) / bounds.height)) : 0
    return { row: owner, key: owner.dataset.chatAnchorKey!, item,
      index: item === owner ? -1 : [...owner.querySelectorAll(block)].indexOf(item),
      text: item === owner ? undefined : item.textContent ?? undefined,
      offset: bounds.top - box.top + progress * bounds.height, progress }
  }
  let fallback: HTMLElement | undefined
  for (const dy of [20, 48, 4]) {
    if (top + dy >= bottom) continue
    for (const x of [0.5, 0.25, 0.75]) {
      for (const hit of document.elementsFromPoint(box.left + box.width * x, top + dy)) {
        const owner = hit.closest<HTMLElement>(row)
        if (!owner || !owns(owner) || owner.closest(hidden)) continue
        fallback ??= owner
        // The sticky thought heading is hit before the visible text beneath it.
        const item = owns(hit) ? hit.closest<HTMLElement>(block) : null
        if (item && owner.contains(item)) return remember(owner, item)
      }
    }
  }
  return fallback && remember(fallback, fallback)
}

function locate(content: HTMLElement, anchor: Landmark, owns: (node: Element) => boolean) {
  const owner = content.contains(anchor.row) && anchor.row.dataset.chatAnchorKey === anchor.key ? anchor.row
    : content.querySelector<HTMLElement>(`[data-chat-anchor-key="${CSS.escape(anchor.key)}"]`)
  if (!owner || !owns(owner) || owner.closest(hidden + ', [data-chat-motion="collapse"], [data-chat-motion="reveal"]')) return
  if (anchor.index < 0) return owner
  const matchesText = (item: Element) => item.tagName === anchor.item.tagName && item.textContent === anchor.text
  if (owner.contains(anchor.item) && matchesText(anchor.item)) return anchor.item
  const items = [...owner.querySelectorAll<HTMLElement>(block)]
  const previousIndex = items[anchor.index]
  if (previousIndex && matchesText(previousIndex)) return previousIndex
  // Markdown rerenders can move a paragraph; only prefer text over its ordinal when the match is unique.
  const matches = items.filter(matchesText)
  return matches.length === 1 ? matches[0] : previousIndex ?? owner
}

/** Own intent on touch devices; the host still owns rendering, disclosure and navigation. */
export function mountConversationScroll(media: MediaQueryList) {
  const ports = new Map<HTMLElement, Port>()
  const observed = new Map<Element, Port>()
  let dispose: (() => void) | undefined

  function portFor(node: Element) {
    const group = node.closest<HTMLElement>(process)
    const outer = node.closest<HTMLElement>(conversation)
    return (group && ports.get(group)) || (outer && ports.get(outer)) || undefined
  }

  class Port {
    private last: ReturnType<typeof position>
    private pinned: boolean
    private anchor?: Landmark
    private frame = 0
    private inputTimer = 0
    private dirty = false

    constructor(readonly view: HTMLElement, readonly content: HTMLElement, private chrome: HTMLElement[]) {
      this.last = position(view)
      // A closed/capped thought has to reach a real bottom before it follows independently.
      this.pinned = this.atBottom(this.last)
    }

    private atBottom({ top, end }: ReturnType<typeof position>) {
      return end - top <= pixel && (end > pixel || !this.view.matches(process))
    }

    private owns = (node: Element) => portFor(node) === this

    private sample(current: ReturnType<typeof position>) {
      this.last = current
      this.anchor = !this.pinned && current.top > pixel ? readingLandmark(this.view, this.owns) : undefined
    }

    private observe(target: HTMLElement) {
      observed.set(target, this)
      resize?.observe(target, { box: 'border-box' })
    }

    private unobserve(target: HTMLElement) {
      resize?.unobserve(target)
      observed.delete(target)
    }

    start() {
      this.view.addEventListener('scroll', this.scroll, { capture: true, passive: true })
      this.sample(this.last)
      for (const target of [this.view, this.content, ...this.chrome]) this.observe(target)
    }

    updateChrome(next: HTMLElement[]) {
      const previous = this.chrome
      if (previous.length === next.length && previous.every((target, i) => target === next[i])) return
      // The composer and fold spacer can remount while the transcript and its reading intent survive.
      for (const target of previous) if (!next.includes(target)) this.unobserve(target)
      for (const target of next) if (!previous.includes(target)) this.observe(target)
      this.chrome = next
      this.changed()
    }

    stop() {
      this.view.removeEventListener('scroll', this.scroll, true)
      for (const target of [this.view, this.content, ...this.chrome]) this.unobserve(target)
      window.cancelAnimationFrame(this.frame)
      window.clearTimeout(this.inputTimer)
    }

    // A real pan/wheel/key yields to the reader, including inertial scroll events after touchend.
    input() {
      window.clearTimeout(this.inputTimer)
      this.inputTimer = window.setTimeout(() => {
        this.inputTimer = 0
        this.layout()
      }, 160)
    }

    changed() {
      this.dirty = true
      if (!this.frame) this.frame = window.requestAnimationFrame(() => {
        this.frame = 0
        this.layout()
        this.dirty = false
      })
    }

    private moved(current: ReturnType<typeof position>) {
      return Math.abs(current.top - Math.min(this.last.top, current.end)) > pixel
    }

    private acceptMovement(current: ReturnType<typeof position>) {
      this.pinned = this.atBottom(current)
      if (this.inputTimer) {
        if (this.pinned) {
          window.clearTimeout(this.inputTimer)
          this.inputTimer = 0
        } else this.input()
      }
      this.sample(current)
    }

    private scroll = (event: Event) => {
      if (event.target !== this.view || !this.view.clientHeight) return
      const current = position(this.view)
      if (this.moved(current) && (this.inputTimer || this.atBottom(current))) {
        this.acceptMovement(current)
      } else if (this.dirty || current.end !== this.last.end) {
        // Layout can dispatch scroll before ResizeObserver. Treat it as layout, not a swipe.
        this.layout()
      } else if (this.moved(current)) {
        // Includes native history navigation, restored offsets and the return-to-bottom button.
        this.acceptMovement(current)
      }
    }

    layout() {
      if (!this.view.isConnected || !this.view.clientHeight || !this.content.isConnected) return
      const current = position(this.view)
      if (this.inputTimer) {
        // A gesture at a scroll boundary (or inside a nested scroller) can leave this port still.
        // Keep following until there is movement here other than a clamp caused by layout.
        if (this.moved(current)) { this.acceptMovement(current); return }
        if (!this.pinned) return
      }
      let target = current.top
      if (this.pinned) target = current.end
      else if (this.anchor) {
        const item = locate(this.content, this.anchor, this.owns)
        if (item) {
          const bounds = item.getBoundingClientRect()
          const offset = bounds.top - this.view.getBoundingClientRect().top + this.anchor.progress * bounds.height
          const desired = current.top + offset - this.anchor.offset
          // With an unchanged content coordinate, an off-range move is navigation (not reflow).
          if (!this.moved(current) || this.dirty || Math.abs(desired - this.last.top) > pixel) target = desired
        }
      }
      if (Math.abs(current.top - Math.max(0, Math.min(current.end, target))) > pixel) {
        this.view.scrollTo({ top: target, behavior: 'instant' })
      }
      this.sample(position(this.view))
    }
  }

  const resize = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(entries => {
    // Correct the outer viewport before measuring a nested reading line clipped by it.
    const affected = new Set(entries.map(({ target }) => observed.get(target)))
    for (const port of ports.values()) if (affected.has(port)) port.layout()
  })

  function reconcile() {
    const live = new Set<HTMLElement>()
    const started: Port[] = []
    function bind(view: HTMLElement, content: HTMLElement, ...extra: HTMLElement[]) {
      live.add(view)
      const previous = ports.get(view)
      if (previous?.content === content) { previous.updateChrome(extra); return }
      previous?.stop()
      const port = new Port(view, content, extra)
      ports.set(view, port)
      started.push(port)
    }
    for (const view of document.querySelectorAll<HTMLElement>(conversation)) {
      if (view.closest(hidden)) continue
      const content = [...view.querySelectorAll<HTMLElement>(flow)].find(node => !node.closest(process))
      if (!content) continue
      bind(view, content, ...view.querySelectorAll<HTMLElement>(chatChrome))
      for (const body of content.querySelectorAll<HTMLElement>(process)) {
        if (body.closest('[data-group-expanded-mode], ' + hidden)) continue
        const inner = body.querySelector<HTMLElement>('[data-step-process-content]')
        if (inner) bind(body, inner)
      }
    }
    for (const [view, port] of ports) if (!live.has(view)) {
      port.stop()
      ports.delete(view)
    }
    for (const port of started) port.start()
  }

  function enable() {
    const observer = new MutationObserver(records => {
      let scan = false
      for (const { target, type, addedNodes, removedNodes, attributeName } of records) {
        const node = isElement(target) ? target : target.parentElement
        if (!node) continue
        const inner = portFor(node)
        inner?.changed()
        const outer = node.closest<HTMLElement>(conversation)
        if (outer && inner?.view !== outer) ports.get(outer)?.changed()
        if (type === 'childList') {
          for (const child of [...addedNodes, ...removedNodes]) {
            if (isElement(child) && (child.matches(structure) || child.querySelector(structure))) scan = true
          }
        } else if (attributeName === 'data-group-expanded-mode' ||
          (attributeName === 'hidden' || attributeName === 'aria-hidden') &&
          (node.matches(structure) || node.querySelector(structure))) scan = true
      }
      if (scan) reconcile()
    })
    observer.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true,
      attributeFilter: ['hidden', 'aria-hidden', 'aria-expanded', 'data-group-expanded-mode'] })

    function onInput(node: EventTarget | null) {
      if (!isElement(node)) return
      const port = portFor(node)
      port?.input()
      // A pan can chain from the capped thought into the enclosing conversation.
      const outer = node.closest<HTMLElement>(conversation)
      if (outer && outer !== port?.view) ports.get(outer)?.input()
    }
    let start: Touch | undefined
    const touchStart = (event: TouchEvent) => { start = event.touches.length === 1 ? event.touches[0] : undefined }
    const touchMove = (event: TouchEvent) => {
      if (!start || event.touches.length !== 1) return
      const touch = event.touches[0]
      if (Math.abs(touch.clientY - start.clientY) > Math.max(4, Math.abs(touch.clientX - start.clientX))) onInput(start.target)
    }
    const wheel = (event: WheelEvent) => { if (event.deltaY && !event.ctrlKey) onInput(event.target) }
    const key = (event: KeyboardEvent) => {
      if (scrollKeys.has(event.key) && !event.defaultPrevented && isElement(event.target) &&
        !event.target.closest('input, textarea, select, button, [contenteditable]')) onInput(event.target)
    }
    const navigate = (event: MouseEvent) => {
      // A turn-rail jump may scroll during the same commit as an incoming tool or translation.
      if (isElement(event.target) && event.target.closest('nav button[data-index]')) onInput(event.target)
    }
    const listeners = new AbortController()
    const options = { capture: true, passive: true, signal: listeners.signal }
    document.addEventListener('touchstart', touchStart, options)
    document.addEventListener('touchmove', touchMove, options)
    document.addEventListener('wheel', wheel, options)
    document.addEventListener('keydown', key, options)
    document.addEventListener('click', navigate, options)
    document.addEventListener('beforematch', event => onInput(event.target), options)
    reconcile()
    return () => {
      observer.disconnect()
      listeners.abort()
      for (const port of ports.values()) port.stop()
      ports.clear()
    }
  }

  const sync = () => {
    if (media.matches || navigator.maxTouchPoints > 0) dispose ??= enable()
    else { dispose?.(); dispose = undefined }
  }
  media.addEventListener('change', sync)
  sync()
  return () => { media.removeEventListener('change', sync); dispose?.() }
}
