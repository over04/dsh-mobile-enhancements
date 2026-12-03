import { isElement } from '../dom.js'

const translation = '[data-cot-translation="true"]'
const transcript = '[data-conversation-scroll]'
const processBody = '[data-step-process-body]'
const expanded = '[data-group-expanded-mode]'
const hidden = '[hidden], [aria-hidden="true"]'
const anchor = '[data-chat-anchor-key]'
const textBlock = 'p, li, pre, blockquote, h1, h2, h3, h4, h5, h6, table'
const structure = [translation, transcript, processBody, '[data-chat-flow]', '[data-step-process-content]'].join(', ')
const scrollKeys = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '])
const gestureGrace = 220
const tolerance = 1

type BlockPosition = { node: Element; text: string | null; y: number; height: number; inset: number; wrapper: number; ordinal: number }
type Position = { row: Element; rowY: number; block?: BlockPosition }
type Snapshot = { top: number; width: number; height: number; tail: boolean; position?: Position }
type Port = { snapshot?: Snapshot; touching: boolean; readingUntil: number; content: Element | null; release(): void }
type Translation = { ports: Element[]; height?: number; current?: number; style?: string | null }
const folding = '[data-input-fold], [data-chat-motion="collapse"], [data-chat-motion="reveal"]'
const reduceMotion = '(prefers-reduced-motion: reduce)'

const readingPort = (node: Element) => {
  const body = node.closest(processBody)
  return body && !body.closest(expanded) ? body : node.closest(transcript)
}
const portsFor = (node: Element) => {
  const outer = node.closest(transcript)
  const inner = readingPort(node)
  return outer && inner && inner !== outer ? [outer, inner] : inner ? [inner] : []
}
const usable = (node: Element | null | undefined, host: Element): node is Element =>
  !!node?.isConnected && host.contains(node) && !node.closest(hidden) && readingPort(node) === host
const followsTail = (host: Element) => host.matches(transcript) &&
  (host.hasAttribute('data-chat-following-tail') || [...host.querySelectorAll('[data-chat-following-tail]')]
    .some(node => node.closest(transcript) === host && !node.closest(hidden)))

/** Anchor only translation reflows, measuring the conversation and capped reasoning view separately. */
export function mountTranslationScroll(media: MediaQueryList, mobile: () => boolean) {
  const ports = new Map<Element, Port>()
  const translations = new Map<Element, Translation>()
  const queued = new Set<Element>()
  const guards = new Set<Element>()
  const reduce = window.matchMedia(reduceMotion)
  let active = false
  let frame: number | null = null
  let guardFrame: number | null = null
  let easing = 0
  const now = () => window.performance.now()

  function capture(host: Element, state: Port) {
    state.snapshot = undefined
    if (!host.isConnected || host.closest(hidden)) return
    const rect = host.getBoundingClientRect()
    const { scrollTop: top, clientWidth: width, clientHeight: height } = host
    const outer = host.matches(processBody) ? host.closest(transcript)?.getBoundingClientRect() : null
    const viewport = window.visualViewport
    const screenTop = viewport?.offsetTop ?? 0
    const start = Math.max(rect.top, outer?.top ?? 0, screenTop)
    const end = Math.min(rect.bottom, outer?.bottom ?? window.innerHeight, screenTop + (viewport?.height ?? window.innerHeight))
    if (!width || !height || start >= end || top < 0) return
    const floor = host.scrollHeight - height
    const tail = host.matches(processBody) && floor > 4 && Math.abs(floor - top) <= tolerance
    const snapshot: Snapshot = { top, width, height, tail }
    state.snapshot = snapshot
    if (top <= tolerance || tail || followsTail(host)) return

    const remember = (row: Element, node?: Element) => {
      const position: Position = { row, rowY: row.getBoundingClientRect().top - rect.top }
      if (node) {
        const wrapper = node.closest(translation)
        const bounds = node.getBoundingClientRect()
        position.block = {
          node, text: node.textContent, y: bounds.top - rect.top, height: bounds.height,
          inset: Math.max(0, Math.min(bounds.height, start - bounds.top)),
          wrapper: wrapper ? [...row.querySelectorAll(translation)].indexOf(wrapper) : -1,
          ordinal: [...(wrapper ?? row).querySelectorAll(textBlock)].indexOf(node),
        }
      }
      snapshot.position = position
    }
    for (const offset of [Math.min(20, (end - start) / 2), 48, 80]) {
      const line = start + offset
      if (line >= end) break
      let hitRow: Element | undefined
      for (const fraction of [0.5, 0.27, 0.73]) {
        const hit = document.elementFromPoint?.(rect.left + rect.width * fraction, line)
        if (!usable(hit, host)) continue
        const row = hit.closest(anchor)
        if (!usable(row, host)) continue
        const block = hit.closest(textBlock)
        if (block && row.contains(block)) { remember(row, block); return }
        hitRow ??= row
      }
      // In the host's edge fade, hit testing may return the wrapper rather than the Markdown.
      for (const block of (hitRow ?? host).querySelectorAll(translation + ' :is(' + textBlock + ')')) {
        if (!usable(block, host)) continue
        const bounds = block.getBoundingClientRect()
        if (bounds.top > line || line >= bounds.bottom) continue
        const row = block.closest(anchor)
        if (usable(row, host)) { remember(row, block); return }
      }
      if (hitRow) { remember(hitRow); return }
    }
    // The inner group owns the position of its text; the outer view anchors the enclosing row.
    for (const row of host.querySelectorAll(anchor)) {
      if (!usable(row, host)) continue
      const bounds = row.getBoundingClientRect()
      if (bounds.bottom > start && bounds.top < end) { remember(row); return }
    }
  }

  function restore(host: Element, state: Port, rebuilding: boolean) {
    const saved = state.snapshot
    if (!saved || !host.isConnected || state.touching || state.readingUntil > now() || host.closest(hidden) || followsTail(host) ||
      host.querySelector('[data-input-fold]') || host.clientHeight !== saved.height || host.clientWidth !== saved.width) return
    const top = host.scrollTop
    const max = Math.max(0, host.scrollHeight - host.clientHeight)
    if (top < 0 || top > max + tolerance) return
    // React can remove all Markdown blocks and then put them back within one commit. WebKit
    // clamps scrollTop to the *intermediate* range, even when the final content actually grew.
    const oldBlock = saved.position?.block?.node
    const rebuiltDuringClamp = top < saved.top && (rebuilding || (oldBlock !== undefined && !host.contains(oldBlock)))
    // Otherwise a move since our last sample belongs to the browser, the host, or the reader.
    if (!rebuiltDuringClamp && Math.abs(top - Math.min(saved.top, max)) > tolerance) return
    let target = max
    if (!saved.tail) {
      if (!saved.position) return
      const { row, rowY, block } = saved.position
      const key = row.getAttribute('data-chat-anchor-key')
      const nextRow = usable(row, host) ? row : [...host.querySelectorAll(anchor)].find(candidate =>
        candidate.getAttribute('data-chat-anchor-key') === key && usable(candidate, host))
      // An empty data-chat-motion enables animations for the turn; only explicit transitions own this row.
      if (!nextRow || nextRow.closest('[data-chat-motion="collapse"], [data-chat-motion="reveal"]')) return
      let node = nextRow
      let y = rowY
      let inset = 0
      if (block) {
        const scope = block.wrapper < 0 ? nextRow : nextRow.querySelectorAll(translation)[block.wrapper] ?? nextRow
        let next: Element | null | undefined = block.node
        if (!usable(next, host) || !scope.contains(next) || next.textContent !== block.text) {
          const blocks = [...scope.querySelectorAll(textBlock)]
          // Translation can change the Markdown structure above an untouched paragraph. React may
          // reuse its DOM node for different text, so prefer the same text over the old DOM index.
          const sameText = blocks.filter(candidate => candidate.tagName === block.node.tagName &&
            candidate.textContent === block.text && usable(candidate, host))
          next = sameText.length === 1 ? sameText[0] : blocks[block.ordinal]
        }
        if (usable(next, host) && nextRow.contains(next)) {
          node = next
          y = block.y + block.inset
          // A visible paragraph's top is stable. If it starts above the screen, keep the same
          // fraction of the paragraph in view when the original and translation wrap differently.
          inset = block.height > 0 ? block.inset / block.height * node.getBoundingClientRect().height : 0
        }
      }
      const delta = node.getBoundingClientRect().top - host.getBoundingClientRect().top + inset - y
      target = Math.max(0, Math.min(max, top + delta))
    }
    if (Math.abs(target - top) > tolerance) host.scrollTo({ top: target, behavior: 'instant' })
  }

  function settle(changed: Map<Element, boolean>) {
    // Apply both corrections before measuring the new snapshots. Input and unclamped browser
    // movement are never overwritten. No correction is retried in a later frame.
    for (const [host, rebuilding] of changed) {
      const state = ports.get(host)
      if (state) restore(host, state, rebuilding)
    }
    for (const host of changed.keys()) {
      const state = ports.get(host)
      if (state) capture(host, state)
    }
  }

  const naturalHeight = (wrapper: Element) => {
    const last = wrapper.lastElementChild
    return last ? last.getBoundingClientRect().bottom - wrapper.getBoundingClientRect().top : undefined
  }

  /**
   * Follow a translation's own reflow while the reader follows the tail, in either direction.
   * DSH keeps the transcript at the floor by following every height change, so a paragraph that
   * arrives translated moves the text being read by its whole height difference in one frame. Pinning
   * the previous height restores the floor that frame clamped, and the guard then slides the pinned
   * height toward the natural one at a bounded rate, so nothing on screen moves faster than a
   * finger's flick. Tool rows, gestures, rebuilds and sub-line changes stay with DSH.
   */
  function easeTail(host: Element, wrapper: Element, entry: Translation, state: Port) {
    if (entry.current === undefined) {
      const from = entry.height
      const natural = naturalHeight(wrapper)
      // A capped reasoning body scrolls inside itself, where DSH already eases the follow; only a
      // body with room to spare leaves the transcript's own range to this wrapper.
      const inner = entry.ports[1]
      if (from === undefined || natural === undefined || !host.matches(transcript) ||
        (inner !== undefined && inner.scrollHeight - inner.clientHeight > tolerance) ||
        Math.abs(natural - from) < 16 || natural < from * 0.25 || !followsTail(host) ||
        state.touching || state.readingUntil > now() ||
        reduce.matches || wrapper.closest(hidden + ', ' + folding)) return
      entry.style ??= wrapper.getAttribute('style')
      entry.current = from
      wrapper.setAttribute('style', (entry.style ? entry.style + ';' : '') + 'overflow:clip;height:' + from + 'px')
      // A commit that already laid out may have clamped the followed position; the pinned height
      // restores the old floor, so put the reader back on it before this frame is painted.
      const floor = host.scrollHeight - host.clientHeight
      if (floor - host.scrollTop > tolerance) host.scrollTop = floor
      easing++
    }
    guards.add(host)
    if (guardFrame === null) guardFrame = window.requestAnimationFrame(tick)
  }

  function releaseTail(wrapper: Element, entry: Translation) {
    if (entry.current === undefined) return
    entry.current = undefined
    easing--
    if (entry.style === null) wrapper.removeAttribute('style')
    else if (entry.style !== undefined) wrapper.setAttribute('style', entry.style)
    entry.style = undefined
  }

  function releaseAll(host?: Element) {
    for (const [wrapper, entry] of translations) {
      if (entry.current !== undefined && (!host || entry.ports.includes(host))) releaseTail(wrapper, entry)
    }
  }

  /**
   * One frame of every pinned height, then the exact floor of every host that follows it. Writing the
   * floor keeps DSH's follow sample on a tail landing for the whole slide; a gesture, a reader leaving
   * the tail or a vanished wrapper ends its own pursuit at once.
   */
  function tick() {
    guardFrame = null
    const time = now()
    for (const [wrapper, entry] of translations) {
      if (entry.current === undefined) continue
      const host = entry.ports[0]
      const state = host && ports.get(host)
      const target = state && !state.touching && state.readingUntil <= time && followsTail(host) ? naturalHeight(wrapper) : undefined
      const delta = target === undefined ? 0 : target - entry.current
      if (Math.abs(delta) <= 1) { releaseTail(wrapper, entry); continue }
      entry.current += Math.max(-20, Math.min(20, delta * 0.3))
      wrapper.setAttribute('style', (entry.style ? entry.style + ';' : '') + 'overflow:clip;height:' + entry.current + 'px')
    }
    for (const host of guards) {
      const state = ports.get(host)
      if (!state || !host.isConnected || !followsTail(host)) { guards.delete(host); continue }
      const floor = host.scrollHeight - host.clientHeight
      if (Math.abs(floor - host.scrollTop) > tolerance) host.scrollTop = floor
    }
    if (easing > 0) guardFrame = window.requestAnimationFrame(tick)
    else guards.clear()
  }

  function schedule(hosts: Iterable<Element>) {
    for (const host of hosts) if (ports.has(host)) queued.add(host)
    if (!queued.size || frame !== null) return
    frame = window.requestAnimationFrame(() => {
      frame = null
      for (const host of queued) {
        const state = ports.get(host)
        if (state) capture(host, state)
      }
      queued.clear()
    })
  }

  const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(entries => {
    const changed = new Map<Element, boolean>()
    const refresh = new Set<Element>()
    for (const { target, contentRect } of entries) {
      const entry = translations.get(target)
      if (entry) {
        if (entry.height !== undefined && Math.abs(entry.height - contentRect.height) > 0.5) {
          for (const host of entry.ports) changed.set(host, false)
        }
        entry.height = contentRect.height
      }
      for (const host of portsFor(target)) refresh.add(host)
    }
    // Includes delayed reflow, e.g. when an image in translated Markdown finishes loading.
    settle(changed)
    schedule(refresh)
  })

  function watch(host: Element): Port {
    const state: Port = { content: null, touching: false, readingUntil: 0, release }
    const scroll = () => {
      if (state.readingUntil > now()) state.readingUntil = now() + gestureGrace
      // A reader who leaves the tail owns the layout change; finish it immediately.
      if (easing > 0 && !followsTail(host)) releaseAll(host)
      schedule([host])
      if (host.matches(transcript)) {
        // Outer scrolling also changes which line of a nested viewport is visible on screen.
        schedule([...ports.keys()].filter(port => port !== host && host.contains(port)))
      }
    }
    host.addEventListener('scroll', scroll, { passive: true })
    resize?.observe(host)
    function release() {
      host.removeEventListener('scroll', scroll)
      resize?.unobserve(host)
      if (state.content) resize?.unobserve(state.content)
      queued.delete(host)
      ports.delete(host)
    }
    ports.set(host, state)
    capture(host, state)
    return state
  }

  function input(event: Event) {
    if (event.type === 'touchend' || event.type === 'touchcancel') {
      if (typeof TouchEvent === 'undefined' || !(event instanceof TouchEvent) || event.touches.length === 0) {
        for (const state of ports.values()) state.touching = false
      }
      return
    }
    if (!isElement(event.target) || (event.type === 'keydown' &&
      (!(event instanceof KeyboardEvent) || !scrollKeys.has(event.key) ||
        event.target.closest('input, textarea, select, button, [contenteditable]')))) return
    for (const host of portsFor(event.target)) {
      const state = ports.get(host)
      if (!state) continue
      if (event.type === 'touchstart') state.touching = true
      else state.readingUntil = now() + gestureGrace
    }
  }

  function reconcile() {
    const live = new Set<Element>()
    for (const host of document.querySelectorAll(transcript + ', ' + processBody)) {
      if (host.closest(hidden) || (host.matches(processBody) && (host.closest(expanded) || !host.closest(transcript)))) continue
      live.add(host)
      const state = ports.get(host) ?? watch(host)
      const flow = host.matches(transcript) ? '[data-chat-flow]' : '[data-step-process-content]'
      const child = [...host.querySelectorAll(flow)].find(node => readingPort(node) === host) ?? host.firstElementChild
      const content = child && !child.matches([transcript, processBody, translation].join(', ')) ? child : null
      if (state.content !== content) {
        if (state.content) resize?.unobserve(state.content)
        state.content = content
        if (content) resize?.observe(content)
      }
    }
    for (const [host, state] of ports) if (!live.has(host)) state.release()
    const wrappers = new Set(document.querySelectorAll(translation))
    for (const wrapper of wrappers) {
      const entry = translations.get(wrapper)
      const parents = portsFor(wrapper)
      if (entry) entry.ports = parents
      else {
        translations.set(wrapper, { ports: parents })
        resize?.observe(wrapper)
      }
    }
    for (const [wrapper, entry] of translations) if (!wrappers.has(wrapper)) {
      releaseTail(wrapper, entry)
      resize?.unobserve(wrapper)
      translations.delete(wrapper)
    }
  }

  const observer = new MutationObserver(records => {
    const changed = new Map<Element, boolean>()
    const change = (host: Element, rebuilding: boolean) => changed.set(host, rebuilding || changed.get(host) === true)
    const refresh = new Set<Element>()
    const reflow = new Set<Element>()
    let scan = false
    for (const record of records) {
      const target = isElement(record.target) ? record.target : record.target.parentElement
      if (!target) continue
      const outer = target.closest(transcript)
      if (!outer) {
        if (record.type === 'childList' && [...record.addedNodes, ...record.removedNodes].some(node =>
          isElement(node) && (node.matches(transcript) || node.querySelector(transcript)))) scan = true
        if (record.type === 'attributes' && target.querySelector(transcript)) scan = true
        continue
      }
      const wrapper = target.closest(translation)
      if (wrapper) {
        // A view switch is the reader's own change; its new height is the next baseline.
        if (record.attributeName === 'data-translation-view') {
          const entry = translations.get(wrapper)
          if (entry) { releaseTail(wrapper, entry); entry.height = undefined }
          reflow.delete(wrapper)
        } else if (record.type !== 'attributes') reflow.add(wrapper)
      }
      const rebuilding = !!wrapper && record.type === 'childList' && [...record.removedNodes].some(node =>
        isElement(node) && (node.matches(textBlock) || node.querySelector(textBlock)))
      for (const host of portsFor(target)) {
        refresh.add(host)
        if (wrapper) change(host, rebuilding)
      }
      if (record.type === 'childList' && !wrapper) {
        for (const node of [...record.addedNodes, ...record.removedNodes]) {
          if (!isElement(node)) continue
          if (node.matches(structure) || node.querySelector(structure)) scan = true
          const wrappers = node.matches(translation) ? [node] : node.querySelectorAll(translation)
          for (const item of wrappers) {
            for (const host of translations.get(item)?.ports ?? []) change(host, !item.isConnected)
            if (item.isConnected) for (const host of portsFor(item)) change(host, false)
          }
        }
      } else if (record.type === 'attributes' && record.attributeName !== 'data-translation-view' &&
        (record.attributeName === 'data-cot-translation' || target.matches(structure) || target.querySelector(structure))) {
        scan = true
        if (record.attributeName === 'data-cot-translation') {
          for (const host of translations.get(target)?.ports ?? []) change(host, false)
        }
      }
    }
    // Hold the previous height before this frame's layout can clamp a followed tail.
    for (const wrapper of reflow) {
      const entry = translations.get(wrapper)
      const host = entry?.ports[0]
      const state = host && ports.get(host)
      if (entry && host && state) easeTail(host, wrapper, entry, state)
    }
    // Use the snapshots from before the commit, including when the entire translation wrapper changed.
    settle(changed)
    if (scan) reconcile()
    schedule(refresh)
  })

  const inputTypes = ['touchstart', 'touchmove', 'touchend', 'touchcancel', 'wheel', 'keydown']
  const viewportChange = () => schedule(ports.keys())
  function disconnect() {
    observer.disconnect()
    resize?.disconnect()
    for (const type of inputTypes) document.removeEventListener(type, input, true)
    window.removeEventListener('resize', viewportChange)
    window.visualViewport?.removeEventListener('resize', viewportChange)
    window.visualViewport?.removeEventListener('scroll', viewportChange)
    if (frame !== null) window.cancelAnimationFrame(frame)
    if (guardFrame !== null) window.cancelAnimationFrame(guardFrame)
    frame = null
    guardFrame = null
    guards.clear()
    releaseAll()
    for (const state of ports.values()) state.release()
    translations.clear()
    active = false
  }
  function sync() {
    if (!mobile()) { disconnect(); return }
    if (active) return
    active = true
    observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true,
      attributes: true, attributeFilter: ['data-translation-view', 'data-cot-translation', 'data-group-expanded-mode', 'hidden', 'aria-hidden'] })
    for (const type of inputTypes) document.addEventListener(type, input, { capture: true, passive: true })
    window.addEventListener('resize', viewportChange)
    window.visualViewport?.addEventListener('resize', viewportChange)
    window.visualViewport?.addEventListener('scroll', viewportChange)
    reconcile()
  }
  media.addEventListener('change', sync)
  sync()
  return () => { media.removeEventListener('change', sync); disconnect() }
}