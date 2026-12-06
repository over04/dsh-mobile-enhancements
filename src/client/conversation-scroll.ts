import { isElement } from './dom.js'

const conversation = '[data-conversation-scroll]'
const process = '[data-step-process-body]'
const flow = '[data-chat-flow]'
const row = '[data-chat-anchor-key]'
const hostFollow = '[data-chat-following-tail]'
const block = 'p, li, pre, blockquote, h1, h2, h3, h4, h5, h6, table'
const hidden = '[hidden], [aria-hidden="true"]'
const chatChrome = '[data-composer-seat], [data-chat-turn-spacer]'
const nativeTail = 'data-dsh-mobile-native-tail'
const tailSpace = 'data-dsh-mobile-tail-space'
const tailRoom = '--dsh-mobile-tail-room'
const streamingReply = '[data-chat-flow-kind="assistant-step"]:not([data-chat-group-part="reasoning"]) div[data-streaming]'
const prose = ':is(' + block + '):not([data-variant="think"] *)'
// Give the scrollport one snap destination at its actual bottom, past the
// sticky composer. Native re-snapping happens in layout, before resize-driven
// scroll writes reach the mobile compositor.
const snappingPort = conversation + '[' + nativeTail + ']'
const tailCSS = snappingPort + ' {' +
  'scroll-snap-type: y mandatory; overflow-anchor: none; overscroll-behavior-y: none; }' +
  conversation + ':is([' + nativeTail + '], [' + tailSpace + '])::after {' +
  'content: ""; display: block; block-size: var(' + tailRoom + ', 0px); ' +
  'flex: none; scroll-snap-align: end; pointer-events: none; }'
const structure = [conversation, process, flow, chatChrome].join(', ')
// Native scrollTop is fractional while scrollHeight and clientHeight are rounded.
const pixel = 1
const scrollKeys = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '])
const towardHistory = new Set(['ArrowUp', 'PageUp', 'Home'])
type Direction = 'up' | 'down' | 'either'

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

/** Preserve the visible lines when incomplete Markdown contracts (e.g. a URL becomes link text). */
class ReplyRoom {
  private reply?: HTMLElement
  private size = 0
  private width = 0
  private viewport = 0
  private room = 0
  private timer = 0
  private frame = 0

  constructor(private readonly view: HTMLElement, private readonly onSettle: () => void) {}

  update(reply: HTMLElement | undefined, end: number, previousEnd: number) {
    const viewport = this.view.clientHeight
    const width = this.view.clientWidth
    const size = reply?.offsetHeight ?? 0
    const sameViewport = width === this.width && viewport === this.viewport
    const comparable = this.reply === reply && sameViewport
    const shrink = comparable ? this.size - size : 0
    const changedSize = size !== this.size
    this.reply = reply
    this.size = size
    this.width = width
    this.viewport = viewport

    // A new baseline must not remove space under the reader synchronously.
    // Only a change within the same live reply/viewport can create new reserve.
    if (!sameViewport || !comparable || !reply) {
      this.scheduleSettle()
      return false
    }
    const needed = Math.max(0, previousEnd - end + this.room)
    const changed = this.setRoom(Math.min(Math.floor(viewport / 4), needed, Math.max(0, this.room + shrink)))
    if (!this.room || changed || changedSize) this.cancelSettle()
    this.scheduleSettle()
    return changed
  }

  get active() { return this.room > 0 }

  hold() {
    // Invalidate the measurement but keep the extra scroll range in layout.
    this.reply = undefined
    this.cancelSettle()
  }

  releaseBelow(gap: number) {
    this.hold()
    return this.setRoom(Math.max(0, this.room - Math.floor(gap)))
  }

  reset() {
    this.hold()
    this.setRoom(0)
  }

  private scheduleSettle() {
    if (this.room && !this.timer && !this.frame) this.timer = window.setTimeout(this.settle, 200)
  }

  private setRoom(room: number) {
    if (this.room === room) return false
    this.room = room
    if (room > 0) this.view.style.setProperty(tailRoom, room + 'px')
    else this.view.style.removeProperty(tailRoom)
    this.view.toggleAttribute(tailSpace, room > 0)
    return true
  }

  private cancelSettle() {
    window.clearTimeout(this.timer)
    window.cancelAnimationFrame(this.frame)
    this.timer = this.frame = 0
  }

  private settle = () => {
    this.timer = 0
    const room = this.room
    let start: number | undefined
    const tick = (time: number) => {
      start ??= time
      const progress = Math.min(1, (time - start) / 180)
      this.frame = progress < 1 ? window.requestAnimationFrame(tick) : 0
      if (this.setRoom(Math.round(room * (1 - progress)))) this.onSettle()
    }
    this.frame = window.requestAnimationFrame(tick)
  }
}

/** Own intent on touch devices; the host still owns rendering, disclosure and navigation. */
export function mountConversationScroll(media: MediaQueryList) {
  const supportsSnap = typeof CSS !== 'undefined' && CSS.supports('scroll-snap-type', 'y mandatory')
  const ports = new Map<HTMLElement, Port>()
  const observed = new Map<Element, Port>()
  const contacts = new Set<HTMLElement>()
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
    private direction?: Direction
    private touching = false
    private touchPan = false
    private dirty = false
    private readonly replyRoom?: ReplyRoom

    constructor(readonly view: HTMLElement, readonly content: HTMLElement, private chrome: HTMLElement[]) {
      this.last = position(view)
      // Honor the host's restored tail intent when mounting into an in-flight conversation.
      // A capped thought only acquires its own follow once it reaches a scrollable bottom.
      this.pinned = this.atBottom(this.last) || this.hostFollows()
      if (supportsSnap && view.matches(conversation)) this.replyRoom = new ReplyRoom(view, () => this.layout())
    }

    private atBottom({ top, end }: ReturnType<typeof position>) {
      return end - top <= pixel && (end > pixel || !this.view.matches(process))
    }

    private hostFollows() {
      const owner = this.content.closest(hostFollow)
      return !!owner && !this.view.matches(process) && this.view.contains(owner)
    }

    hostLanded() {
      // DSH's marker can disappear after a late scroll; only a new tail landing grants follow.
      // The native button can land during the previous gesture's momentum window.
      if (this.touching || !this.hostFollows()) return
      if ((this.direction === 'up' || this.direction === 'either') && this.movement(position(this.view)) <= pixel) return
      this.clearInput()
      this.pinned = true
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
      this.releaseNativeTail()
      this.replyRoom?.reset()
      for (const target of [this.view, this.content, ...this.chrome]) this.unobserve(target)
      window.cancelAnimationFrame(this.frame)
      window.clearTimeout(this.inputTimer)
    }

    // Keep the last input direction through native momentum; it applies only to movement in this port.
    input(direction: Direction, touch = false) {
      this.clearInput()
      this.direction = direction
      this.touchPan = touch
      if (touch || direction !== 'down') {
        this.replyRoom?.hold()
        this.releaseNativeTail()
      }
      this.inputTimer = window.setTimeout(() => {
        this.clearInput()
        this.layout()
      }, 160)
    }

    setTouching(touching: boolean) {
      this.touching = touching
      if (touching) {
        // Stop snapping before the browser starts the pan, without shrinking its range.
        this.replyRoom?.hold()
        this.releaseNativeTail()
      } else this.changed()
    }

    private get gestureActive() { return this.touching || this.touchPan }

    private releaseNativeTail() {
      const snapped = this.view.hasAttribute(nativeTail)
      if (snapped) this.view.removeAttribute(nativeTail)
      return snapped
    }

    private syncNativeTail(current: ReturnType<typeof position>) {
      if (!this.replyRoom) return false
      if (this.gestureActive) return this.releaseNativeTail()
      if (!this.pinned || this.direction === 'up' || this.direction === 'either') {
        const released = this.releaseNativeTail()
        const shrank = this.replyRoom.releaseBelow(current.end - current.top)
        return released || shrank
      }
      const replies = this.content.querySelectorAll<HTMLElement>(streamingReply)
      let reply: HTMLElement | undefined
      for (let i = replies.length - 1; i >= 0; i--) {
        const node = replies.item(i)
        if (!node.closest(hidden) && node.querySelector(prose)) { reply = node; break }
      }
      const resized = this.replyRoom.update(reply, current.end, this.last.end)
      const snap = !!reply || this.replyRoom.active
      if (this.view.hasAttribute(nativeTail) === snap) return resized
      this.view.toggleAttribute(nativeTail, snap)
      return true
    }

    private clearInput() {
      window.clearTimeout(this.inputTimer)
      this.inputTimer = 0
      this.direction = undefined
      this.touchPan = false
    }

    changed() {
      this.dirty = true
      if (!this.frame) this.frame = window.requestAnimationFrame(() => {
        this.frame = 0
        this.layout()
        this.dirty = false
      })
    }

    private movement(current: ReturnType<typeof position>) {
      return current.top - Math.min(this.last.top, current.end)
    }

    private readerMoved(current: ReturnType<typeof position>) {
      const delta = this.movement(current)
      // Downward momentum can fill only part of a newly grown range. It cannot leave the tail.
      return this.direction === 'up' ? delta < -pixel : this.direction === 'down' ? !this.pinned && delta > pixel
        : this.direction === 'either' && Math.abs(delta) > pixel
    }

    private acceptMovement(current: ReturnType<typeof position>) {
      this.pinned = this.atBottom(current)
      if (this.pinned) this.clearInput()
      else if (this.direction) this.input(this.direction, this.touchPan)
      this.sample(this.syncNativeTail(current) ? position(this.view) : current)
    }

    private yieldToHostFold(current: ReturnType<typeof position>) {
      // DSH animates scrollTop and the trailing spacer together during a coordinated fold.
      // The temporary floor is not the landing; writing to it would fight each animation frame.
      if (this.view.matches(process) || !this.content.hasAttribute('data-input-fold')) return false
      this.replyRoom?.hold()
      this.sample(this.releaseNativeTail() ? position(this.view) : current)
      return true
    }

    private scroll = (event: Event) => {
      if (event.target !== this.view || !this.view.clientHeight || this.view.closest(hidden)) return
      const current = position(this.view)
      const delta = this.movement(current)
      const reflow = this.dirty || current.end !== this.last.end
      if (this.readerMoved(current)) { this.acceptMovement(current); return }
      if (this.yieldToHostFold(current)) return
      if (!this.touching && delta > pixel && this.atBottom(current)) {
        // A real landing (including the host button) ends any prior momentum.
        this.acceptMovement(current)
      } else if (this.gestureActive) {
        this.sample(current)
      } else if (this.pinned || reflow) {
        // A focus or host scroll can arrive after the layout observers have settled. A scroll
        // event by itself must not cancel an active follow, even if the scroll range is unchanged.
        this.layout()
      } else if (Math.abs(delta) > pixel && !this.direction) {
        this.acceptMovement(current)
      }
    }

    layout() {
      if (!this.view.isConnected || !this.view.clientHeight || !this.content.isConnected || this.view.closest(hidden)) return
      let current = position(this.view)
      if (this.readerMoved(current)) { this.acceptMovement(current); return }
      if (this.yieldToHostFold(current)) return
      if (this.gestureActive) { this.sample(current); return }
      if (this.syncNativeTail(current)) current = position(this.view)
      if (this.view.hasAttribute(nativeTail)) {
        // Keep a single scroll owner throughout streaming. Do not issue a JS
        // scroll to compete with the native layer's re-snap during paint.
        this.sample(current)
        return
      }
      if (this.direction && !this.pinned && !this.dirty && current.end === this.last.end) return
      let target = current.top
      if (this.pinned) target = current.end
      else if (this.anchor) {
        const item = locate(this.content, this.anchor, this.owns)
        if (item) {
          const bounds = item.getBoundingClientRect()
          const offset = bounds.top - this.view.getBoundingClientRect().top + this.anchor.progress * bounds.height
          const desired = current.top + offset - this.anchor.offset
          // With an unchanged content coordinate, an off-range move is navigation (not reflow).
          if (Math.abs(this.movement(current)) <= pixel || this.dirty || Math.abs(desired - this.last.top) > pixel) target = desired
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
      // A flow replacement must not give a new controller the scroll during the same touch.
      if (contacts.has(view)) port.setTouching(true)
      ports.set(view, port)
      started.push(port)
    }
    for (const view of document.querySelectorAll<HTMLElement>(conversation)) {
      if (view.closest(hidden) && !ports.has(view)) continue
      const content = [...view.querySelectorAll<HTMLElement>(flow)].find(node => !node.closest(process))
      if (!content) continue
      bind(view, content, ...view.querySelectorAll<HTMLElement>(chatChrome))
      for (const body of content.querySelectorAll<HTMLElement>(process)) {
        if (body.closest('[data-group-expanded-mode]') || body.closest(hidden) && !ports.has(body)) continue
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
    const style = document.createElement('style')
    style.textContent = tailCSS
    document.head.append(style)
    const observer = new MutationObserver(records => {
      let scan = false
      for (const { target, type, addedNodes, removedNodes, attributeName } of records) {
        const node = isElement(target) ? target : target.parentElement
        if (!node) continue
        const inner = portFor(node)
        if (attributeName === 'data-chat-following-tail' && node.matches(hostFollow)) inner?.hostLanded()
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
      attributeFilter: ['hidden', 'aria-hidden', 'aria-expanded', 'data-group-expanded-mode', 'data-chat-following-tail', 'data-input-fold', 'data-streaming'] })

    function onInput(node: EventTarget | null, direction: Direction) {
      if (!isElement(node)) return
      const port = portFor(node)
      port?.input(direction)
      const outer = node.closest<HTMLElement>(conversation)
      if (outer && outer !== port?.view) ports.get(outer)?.input(direction)
    }
    let start: Touch | undefined
    const releaseContacts = () => {
      for (const view of contacts) ports.get(view)?.setTouching(false)
      contacts.clear()
    }
    const touchStart = (event: TouchEvent) => {
      start = event.touches.length === 1 ? event.touches[0] : undefined
      if (!start) return
      // The previous touch target may have been detached before touchend reached document.
      releaseContacts()
      if (!isElement(event.target)) return
      const port = portFor(event.target)
      const outer = event.target.closest<HTMLElement>(conversation)
      if (port) contacts.add(port.view)
      if (outer && ports.has(outer)) contacts.add(outer)
      for (const view of contacts) ports.get(view)?.setTouching(true)
    }
    const touchEnd = (event: TouchEvent) => {
      start = undefined
      if (!event.touches.length) releaseContacts()
    }
    const touchMove = (event: TouchEvent) => {
      if (!start || event.touches.length !== 1) return
      const touch = event.touches[0]
      const dy = touch.clientY - start.clientY
      if (Math.abs(dy) > Math.max(4, Math.abs(touch.clientX - start.clientX))) {
        // A pan can chain from the capped thought to the outer view. Use the contacted
        // scrollports rather than the original target, which rendering can replace.
        const direction = dy > 0 ? 'up' : 'down'
        for (const view of contacts) ports.get(view)?.input(direction, true)
        start = touch
      }
    }
    const wheel = (event: WheelEvent) => {
      if (event.deltaY && !event.ctrlKey) onInput(event.target, event.deltaY < 0 ? 'up' : 'down')
    }
    const key = (event: KeyboardEvent) => {
      if (scrollKeys.has(event.key) && !event.defaultPrevented && isElement(event.target) &&
        !event.target.closest('input, textarea, select, button, [contenteditable]')) {
        onInput(event.target, towardHistory.has(event.key) || event.key === ' ' && event.shiftKey ? 'up' : 'down')
      }
    }
    const navigate = (event: MouseEvent) => {
      // A turn-rail jump may scroll during the same commit as an incoming tool or translation.
      if (isElement(event.target) && event.target.closest('nav button[data-index]')) onInput(event.target, 'either')
    }
    const listeners = new AbortController()
    const options = { capture: true, passive: true, signal: listeners.signal }
    document.addEventListener('touchstart', touchStart, options)
    document.addEventListener('touchmove', touchMove, options)
    document.addEventListener('touchend', touchEnd, options)
    document.addEventListener('touchcancel', touchEnd, options)
    document.addEventListener('wheel', wheel, options)
    document.addEventListener('keydown', key, options)
    document.addEventListener('click', navigate, options)
    document.addEventListener('beforematch', event => onInput(event.target, 'either'), options)
    reconcile()
    return () => {
      observer.disconnect()
      listeners.abort()
      for (const port of ports.values()) port.stop()
      ports.clear()
      contacts.clear()
      style.remove()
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
