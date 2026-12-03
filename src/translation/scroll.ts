import { isElement } from '../dom.js'

type Position = { block: Element; y: number; row: Element; rowY: number; wrapper?: Element | null; ordinal?: number }
type HostState = { position: Position | null; nestedTail: boolean; readingUntil: number; release(): void }

// Translations commit one paragraph at a time, above two independent DSH
// scrollports. Anchor the reader to what is visible before the replacement.
export function mountTranslationScroll(media: MediaQueryList, mobile: () => boolean) {
  const translation = '[data-cot-translation="true"]'
  const transcript = '[data-conversation-scroll]'
  const processBody = '[data-step-process-body]'
  const textBlock = 'p, li, pre, blockquote, h1, h2, h3, h4, table'
  const anchor = '[data-chat-anchor-key]'
  const hosts = new Map<Element, HostState>()
  let active = false
  let paint: number | null = null
  const now = () => window.performance.now()
  const readingPort = (el: Element) => {
    const body = el.closest(processBody)
    return body && !body.closest('[data-group-expanded-mode]') ? body : el.closest(transcript)
  }
  const ports = (el: Element) => {
    const outer = el.closest(transcript)
    const inner = readingPort(el)
    return outer && inner && inner !== outer ? [outer, inner] : inner ? [inner] : []
  }
  const relativeTop = (node: Element, host: Element) => node.getBoundingClientRect().top - host.getBoundingClientRect().top
  const usable = (node: Element | null | undefined, host: Element): node is Element => !!node?.isConnected && host.contains(node) && !node.closest('[hidden], [aria-hidden="true"]')
  const eventTypes = ['scroll', 'touchmove', 'wheel', 'keydown']
  const scrollKeys = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '])
  const followsTail = (host: Element) => host.matches(transcript) && [...host.querySelectorAll('[data-chat-following-tail]')]
    .some(node => node.closest(transcript) === host)

  function sample(host: Element, state: HostState) {
    const rect = host.getBoundingClientRect()
    state.position = null
    state.nestedTail = false
    if (rect.width <= 0 || host.clientHeight <= 0) return
    const floor = host.scrollHeight - host.clientHeight
    // The outer transcript already follows its tail instantly. For a
    // previously pinned process body, land once before its own resize
    // observer starts another smooth scroll for this translated chunk.
    state.nestedTail = host.matches(processBody) && floor > 4 && Math.abs(floor - host.scrollTop) <= 2
    if (host.scrollTop <= 1 || floor - host.scrollTop <= 2 || followsTail(host)) return
    const outer = host.matches(processBody) ? host.closest(transcript)?.getBoundingClientRect() : null
    const screen = window.visualViewport
    const start = Math.max(rect.top, outer?.top ?? 0, screen?.offsetTop ?? 0)
    const end = Math.min(rect.bottom, outer?.bottom ?? window.innerHeight,
      (screen?.offsetTop ?? 0) + (screen?.height ?? window.innerHeight))
    const remember = (block: Element, row: Element) => {
      const wrapper = block.closest(translation)
      state.position = {
        block, y: relativeTop(block, host), row, rowY: relativeTop(row, host),
        // Markdown can replace the DOM element for a translated paragraph.
        wrapper, ordinal: wrapper ? [...wrapper.querySelectorAll(textBlock)].indexOf(block) : -1,
      }
    }
    for (const offset of [20, 48, 80]) {
      const y = start + offset
      if (y >= end) break
      let hitRow: Element | null | undefined
      for (const fraction of [0.5, 0.27, 0.73]) {
        const hit = document.elementFromPoint?.(rect.left + rect.width * fraction, y)
        if (!hit || !host.contains(hit) || readingPort(hit) !== host) continue
        const row = hit.closest(anchor)
        if (!usable(row, host)) continue
        const text = hit.closest(textBlock)
        if (text && row.contains(text)) { remember(text, row); return }
        hitRow ??= row
      }
      // DSH's faded reasoning viewport can hit the wrapper instead
      // of its Markdown. Use the paragraph's geometry in that case.
      const candidates = (hitRow ?? host).querySelectorAll(translation + ' :is(' + textBlock + ')')
      for (const candidate of candidates) {
        if (readingPort(candidate) !== host || !usable(candidate, host)) continue
        const bounds = candidate.getBoundingClientRect()
        if (bounds.top <= y && y < bounds.bottom) {
          const row = candidate.closest(anchor)
          if (usable(row, host)) { remember(candidate, row); return }
        }
      }
      if (hitRow) { remember(hitRow, hitRow); return }
    }
    // An outer reading line can run through a clipped, independently
    // scrolled reasoning body. Its enclosing group still anchors the outer view.
    for (const row of host.querySelectorAll(anchor)) {
      if (readingPort(row) !== host || !usable(row, host)) continue
      const bounds = row.getBoundingClientRect()
      if (bounds.bottom <= rect.top || bounds.top >= rect.bottom) continue
      state.position = { block: row, y: bounds.top - rect.top, row, rowY: bounds.top - rect.top }
      return
    }
  }

  function schedule() {
    if (paint !== null) return
    paint = window.requestAnimationFrame(() => {
      paint = null
      // Only capture elements after layout/scroll settles for this frame.
      for (const [host, state] of hosts) sample(host, state)
    })
  }

  function watch(host: Element) {
    if (hosts.has(host)) return
    const state: HostState = { position: null, nestedTail: false, readingUntil: 0, release }
    const events = (event: Event) => {
      if (event.type === 'keydown' && (!(event instanceof KeyboardEvent) || !scrollKeys.has(event.key) ||
        (isElement(event.target) && event.target.closest('input, textarea, select, button, [contenteditable]')))) return
      if (event.type !== 'scroll' || state.readingUntil > now()) state.readingUntil = now() + 220
      schedule()
    }
    for (const type of eventTypes) host.addEventListener(type, events, { passive: true })
    function release() {
      for (const type of eventTypes) host.removeEventListener(type, events)
      hosts.delete(host)
    }
    hosts.set(host, state)
    sample(host, state)
  }

  function keepPosition(host: Element) {
    const state = hosts.get(host)
    const saved = state?.position
    if (!state || state.readingUntil > now() || host.scrollTop < 0 || followsTail(host) ||
      host.closest('[hidden], [aria-hidden="true"]') ||
      host.querySelector('[data-chat-motion], [data-input-fold]')) return
    if (state.nestedTail) {
      const floor = Math.max(0, host.scrollHeight - host.clientHeight)
      if (Math.abs(host.scrollTop - floor) > 1) host.scrollTop = floor
      return
    }
    if (!saved) return
    let block: Element | null | undefined = saved.block
    let y = saved.y
    if (!usable(block, host)) {
      block = usable(saved.wrapper, host) && (saved.ordinal ?? -1) >= 0
        ? saved.wrapper.querySelectorAll(textBlock)[saved.ordinal ?? -1] : null
      if (!usable(block, host)) { block = saved.row; y = saved.rowY }
    }
    if (!usable(block, host) || readingPort(block) !== host) return
    const delta = relativeTop(block, host) - y
    if (Math.abs(delta) <= 1) return // Native scroll anchoring may already have compensated.
    const max = Math.max(0, host.scrollHeight - host.clientHeight)
    const target = Math.max(0, Math.min(max, host.scrollTop + delta))
    if (Math.abs(target - host.scrollTop) > 1) host.scrollTop = target
  }

  const observer = new MutationObserver(records => {
    const change = new Set<Element>()
    let scan = false
    for (const record of records) {
      const target = isElement(record.target) ? record.target : record.target.parentElement
      const translated = target?.closest(translation)
      if (translated) {
        for (const port of ports(translated)) change.add(port)
      } else if (record.type === 'childList') {
        for (const node of [...record.addedNodes, ...record.removedNodes]) {
          if (isElement(node) && (node.matches(translation) || node.querySelector(translation))) scan = true
        }
      }
    }
    for (const port of change) keepPosition(port)
    if (scan) reconcile()
    if (change.size || scan) schedule()
  })

  function reconcile() {
    const live = new Set()
    for (const node of document.querySelectorAll(translation)) {
      for (const port of ports(node)) { live.add(port); watch(port) }
    }
    for (const [host, state] of hosts) if (!live.has(host)) state.release()
  }

  function disconnect() {
    observer.disconnect()
    if (paint !== null) window.cancelAnimationFrame(paint)
    paint = null
    for (const state of hosts.values()) state.release()
    active = false
  }
  function sync() {
    if (!mobile()) { disconnect(); return }
    if (active) return
    active = true
    observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true,
      attributes: true, attributeFilter: ['data-translation-view'] })
    reconcile()
  }
  media.addEventListener('change', sync)
  sync()
  return () => { media.removeEventListener('change', sync); disconnect() }
}
