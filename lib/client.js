window.__ModuleLoader__.load({
  id: 'dsh-mobile-enhancements',
  factory() {
    const query = '(any-pointer: coarse), (max-width: 767px)'
    const owner = '[data-sidebar-right-session]'
    const entrySelector = '[data-files-entry][data-files-path]'
    const rootSelector = ':is([data-files-page], [data-files-root]) [data-files-path][title]:not([data-files-entry])'
    const betterFiles = ':is([data-sidebar-surface="files"], [class*="explorerBody"])'
    // Better Sidebar scopes its CSS-module names, but keeps the explorer row
    // local name. Require its own files surface and the row's path tooltip.
    const betterRow = '[class*="explorerRow"][title]'
    const isBetterRow = (row) => row.matches(betterRow) && row.closest(betterFiles) &&
      !row.querySelector('input, textarea, [contenteditable="true"]') && [...row.classList].some(name => name === 'explorerRow' || name.endsWith('_explorerRow'))
    const mark = 'data-dsh-mobile-enhancements'
    const en = { actions: 'File actions', input: 'Terminal input', send: 'Send ↵',
      open: 'Open', expand: 'Expand folder', collapse: 'Collapse folder', refresh: 'Refresh', copy: 'Copy path' }
    const zh = { actions: '文件操作', input: '终端输入', send: '发送 ↵',
      open: '打开文件', expand: '展开目录', collapse: '收起目录', refresh: '刷新', copy: '复制路径' }
    const css = `
      [${mark}="file-menu"] {
        appearance: none; box-sizing: border-box; flex: 0 0 30px;
        inline-size: 30px; block-size: 20px; max-block-size: 100%; min-block-size: 0;
        display: inline-grid; place-items: center; align-self: center; vertical-align: middle;
        padding: 0; border: 0; border-radius: var(--dsw-radius-md, 8px);
        background: transparent; color: var(--dsw-alias-label-secondary, currentColor);
        font: 18px/1 system-ui; cursor: pointer; touch-action: manipulation;
        -webkit-touch-callout: none; -webkit-user-select: none; user-select: none;
      }
      [${mark}="file-menu"]:active { background: var(--dsw-alias-interactive-bg-active); }
      [${mark}="file-menu"]:focus-visible { outline-offset: -2px; }
      [${mark}="file-menu"][data-better-menu] { margin-inline-start: auto; }
      /* Early DSH has one full-width standalone button rather than a flex row. */
      ${entrySelector}:has(> [${mark}="file-menu"][data-flat-menu]) { position: relative; }
      [${mark}="file-menu"][data-flat-menu] { position: absolute; inset-block-start: 3px; inset-inline-end: 0; }
      [${mark}="fallback"] {
        position: fixed; z-index: 10000; display: grid; gap: 2px; max-width: calc(100vw - 16px);
        min-width: 144px; padding: 4px; border: 1px solid var(--dsw-alias-line-secondary, currentColor);
        border-radius: 8px; background: var(--dsw-alias-bg-l2, Canvas); color: var(--dsw-alias-label-primary, CanvasText);
      }
      [${mark}="fallback"] button, [${mark}="fallback"] input { min-height: 44px; font: inherit; }
      [${mark}="fallback"] button { text-align: start; color: inherit; background: transparent; border: 0; }
      [${mark}="fallback"] button:focus-visible { outline-offset: -2px; }
      ${owner} [data-sidebar-terminal]:has(> [${mark}="terminal"][data-mobile-keyboard]) {
        max-block-size: var(--dsh-mobile-terminal-room, 100%); overflow-y: auto;
      }
      [${mark}="terminal"] {
        display: grid; flex: none; min-inline-size: 0; gap: 6px;
        padding: 6px 8px max(6px, env(safe-area-inset-bottom));
        --dsh-key-bg: var(--dsw-alias-card-fill, color-mix(in srgb, currentColor 5%, Canvas));
        --dsh-key-border: var(--dsw-alias-border-l2, color-mix(in srgb, currentColor 15%, transparent));
        --dsh-key-active: var(--dsw-alias-button-ghost-active-fill, var(--dsw-alias-interactive-bg-active, Canvas));
        --dsh-key-accent: var(--dsw-alias-border-selected, currentColor);
      }
      [${mark}="terminal"] [hidden] { display: none !important; }
      [${mark}="terminal"] textarea, [${mark}="terminal"] button {
        box-sizing: border-box; min-block-size: 40px; border-radius: 8px;
        background: var(--dsh-key-bg); color: inherit;
        border: 1px solid var(--dsh-key-border); font: inherit;
      }
      [${mark}="terminal"] [data-terminal-input-row] { display: flex; align-items: end; gap: 6px; min-inline-size: 0; }
      [${mark}="terminal"] textarea {
        flex: 1; min-inline-size: 0; min-block-size: 48px; max-block-size: min(25dvh, 10rem);
        padding: 6px 8px; resize: vertical; font: 16px/1.35 ui-monospace, monospace;
      }
      [${mark}="terminal"] [data-terminal-input-zoom],
      [${mark}="terminal"] [data-terminal-input-close],
      [${mark}="terminal"] [data-terminal-copy] {
        flex: none; min-inline-size: 42px; min-block-size: 44px;
        display: inline-grid; place-items: center; padding: 0;
      }
      [${mark}="terminal"] :is([data-terminal-input-dialog], [data-terminal-copy-dialog]) {
        position: fixed; box-sizing: border-box; inset: auto; margin: 0;
        left: var(--dsh-editor-x, 50vw); top: var(--dsh-editor-y, 50dvh);
        transform: translate(-50%, -50%);
        inline-size: min(560px, calc(var(--dsh-editor-width, 100vw) - 16px));
        block-size: min(400px, calc(var(--dsh-editor-height, 100dvh) - 16px));
        max-inline-size: none; max-block-size: none; min-block-size: 0;
        padding: 12px; border: 1px solid var(--dsh-key-border);
        border-radius: var(--dsw-radius-lg, 12px); box-shadow: 0 12px 44px #0004;
        background: var(--dsw-alias-bg-l1, Canvas); color: var(--dsw-alias-label-primary, CanvasText);
        overflow: auto; overscroll-behavior: contain;
      }
      [${mark}="terminal"] :is([data-terminal-input-dialog], [data-terminal-copy-dialog])::backdrop { background: rgb(0 0 0 / .38); }
      [${mark}="terminal"] :is([data-terminal-input-dialog], [data-terminal-copy-dialog])[open] {
        display: grid; grid-template-rows: auto minmax(48px, 1fr) auto; gap: 8px;
      }
      [${mark}="terminal"] :is([data-terminal-input-dialog], [data-terminal-copy-dialog]) header { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
      [${mark}="terminal"] :is([data-terminal-input-dialog], [data-terminal-copy-dialog]) h2 { margin: 0; font: 600 15px/1.3 system-ui, sans-serif; }
      [${mark}="terminal"] :is([data-terminal-input-dialog], [data-terminal-copy-dialog]) textarea { inline-size: 100%; block-size: 100%; min-block-size: 0; max-block-size: none; resize: none; }
      [${mark}="terminal"] :is([data-terminal-input-dialog], [data-terminal-copy-dialog]) footer { display: flex; justify-content: flex-end; }
      [${mark}="terminal"] [data-terminal-copy-dialog] footer {
        flex-wrap: wrap; align-items: center; gap: 6px; justify-content: flex-start;
      }
      [${mark}="terminal"] [data-terminal-copy-dialog] textarea {
        -webkit-user-select: text; user-select: text; -webkit-touch-callout: default;
      }
      [${mark}="terminal"] [data-terminal-copy-status] {
        flex-basis: 100%; font: 12px/1.3 system-ui;
      }
      [${mark}="terminal"] button {
        min-inline-size: 0; padding: 0 4px; cursor: pointer;
        touch-action: manipulation; -webkit-user-select: none; user-select: none;
        -webkit-touch-callout: none; white-space: nowrap;
      }
      [${mark}="terminal"] button:active,
      [${mark}="terminal"] button[aria-pressed="true"],
      [${mark}="terminal"] button[aria-expanded="true"] {
        background: var(--dsh-key-active);
      }
      [${mark}="terminal"] button[aria-pressed="true"],
      [${mark}="terminal"] button[aria-expanded="true"] {
        border-color: var(--dsh-key-accent);
        box-shadow: inset 0 -2px var(--dsh-key-accent);
      }
      [${mark}="terminal"] button:focus-visible { outline-offset: -2px; }
      [${mark}="terminal"] button[type="submit"] {
        min-inline-size: 52px; min-block-size: 44px; padding-inline: 8px;
        background: var(--dsw-alias-button-primary-fill, var(--dsh-key-bg));
        color: var(--dsw-alias-label-primary-foreground, CanvasText);
      }
      [${mark}="terminal"] [data-terminal-quick] { display: flex; gap: 4px; min-inline-size: 0; overflow-x: auto; }
      [${mark}="terminal"] [data-terminal-quick] > button { flex: 1 0 auto; min-inline-size: 34px; min-block-size: 40px; }
      [${mark}="terminal"] [data-terminal-quick] > button[aria-expanded] { min-inline-size: 40px; font-size: 17px; }
      [${mark}="terminal"] [data-terminal-extra] {
        display: grid; gap: 5px; min-inline-size: 0; padding: 5px;
        border: 1px solid var(--dsh-key-border); border-radius: 10px;
        background: var(--dsw-alias-bg-l1, Canvas);
      }
      [${mark}="terminal"][data-mobile-keyboard] [data-terminal-extra] {
        max-block-size: min(26dvh, 186px); overflow: auto;
      }
      [${mark}="terminal"] [data-terminal-tabs],
      [${mark}="terminal"] [data-terminal-key-group] {
        display: grid; grid-template-columns: repeat(auto-fit, minmax(min(44px, 100%), 1fr)); gap: 4px;
      }
      [${mark}="terminal"] [data-terminal-tabs] button { min-block-size: 36px; }
      [${mark}="terminal"] [data-terminal-key-group="nav"],
      [${mark}="terminal"] [data-terminal-key-group="fn"] { grid-template-columns: repeat(6, minmax(0, 1fr)); }
      [${mark}="terminal"] [data-terminal-key-group="letters"] { grid-template-columns: minmax(0, 1fr); }
      [${mark}="terminal"] [data-terminal-key-row] { display: flex; justify-content: center; gap: 3px; min-inline-size: 0; }
      [${mark}="terminal"] [data-terminal-key-row] > button {
        flex: 0 1 calc((100% - 27px) / 10); min-inline-size: 0; padding-inline: 0;
        font: 600 14px/1 system-ui;
      }
      [${mark}="terminal"] [data-terminal-mod-status] {
        min-inline-size: 0; overflow-wrap: anywhere;
        font: 11px/1.25 system-ui; color: var(--dsw-alias-label-secondary, currentColor);
      }
      [${mark}="terminal"] :disabled { opacity: .5; }
    `

    function localCopy() {
      return /^zh\b/i.test(document.documentElement.lang || navigator.language) ? zh : en
    }

    function button(label) {
      const control = document.createElement('button')
      control.type = 'button'
      control.textContent = label
      return control
    }

    // Translations commit one paragraph at a time, above two independent DSH
    // scrollports. Anchor the reader to what is visible before the replacement.
    function mountTranslationScroll(media, mobile) {
      const translation = '[data-cot-translation="true"]'
      const transcript = '[data-conversation-scroll]'
      const processBody = '[data-step-process-body]'
      const textBlock = 'p, li, pre, blockquote, h1, h2, h3, h4, table'
      const anchor = '[data-chat-anchor-key]'
      const hosts = new Map()
      let active = false
      let paint = null
      const now = () => window.performance.now()
      const readingPort = (el) => {
        const body = el.closest(processBody)
        return body && !body.closest('[data-group-expanded-mode]') ? body : el.closest(transcript)
      }
      const ports = (el) => {
        const outer = el.closest(transcript)
        const inner = readingPort(el)
        return outer && inner && inner !== outer ? [outer, inner] : inner ? [inner] : []
      }
      const relativeTop = (node, host) => node.getBoundingClientRect().top - host.getBoundingClientRect().top
      const usable = (node, host) => node?.isConnected && host.contains(node) && !node.closest('[hidden], [aria-hidden="true"]')
      const eventTypes = ['scroll', 'touchmove', 'wheel', 'keydown']
      const scrollKeys = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '])
      const followsTail = host => host.matches(transcript) && [...host.querySelectorAll('[data-chat-following-tail]')]
        .some(node => node.closest(transcript) === host)

      function sample(host, state) {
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
        const remember = (block, row) => {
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
          let hitRow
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

      function watch(host) {
        if (hosts.has(host)) return
        const state = { position: null, readingUntil: 0 }
        const events = event => {
          if (event.type === 'keydown' && (!scrollKeys.has(event.key) ||
            event.target?.closest?.('input, textarea, select, button, [contenteditable]'))) return
          if (event.type !== 'scroll' || state.readingUntil > now()) state.readingUntil = now() + 220
          schedule()
        }
        for (const type of eventTypes) host.addEventListener(type, events, { passive: true })
        state.release = () => {
          for (const type of eventTypes) host.removeEventListener(type, events)
          hosts.delete(host)
        }
        hosts.set(host, state)
        sample(host, state)
      }

      function keepPosition(host) {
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
        let block = saved.block
        let y = saved.y
        if (!usable(block, host)) {
          block = usable(saved.wrapper, host) && saved.ordinal >= 0
            ? saved.wrapper.querySelectorAll(textBlock)[saved.ordinal] : null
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
        const change = new Set()
        let scan = false
        for (const record of records) {
          const target = record.target.nodeType === 1 ? record.target : record.target.parentElement
          const translated = target?.closest(translation)
          if (translated) {
            for (const port of ports(translated)) change.add(port)
          } else if (record.type === 'childList') {
            for (const node of [...record.addedNodes, ...record.removedNodes]) {
              if (node.nodeType === 1 && (node.matches(translation) || node.querySelector(translation))) scan = true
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

    function mount(ctx) {
      const { sidebarRight, webTerminals } = ctx
      let nativeMenus
      let fallback
      function closeFallback(restore = false) {
        const current = fallback
        fallback = null
        current?.release()
        if (restore && visible(current?.anchor)) current.anchor.focus({ preventScroll: true })
      }
      function showFallback(target, anchor, primary, point) {
        closeFallback()
        const copy = localCopy()
        const menu = document.createElement('div')
        menu.setAttribute(mark, 'fallback')
        menu.setAttribute('role', 'dialog')
        menu.setAttribute('aria-label', copy.actions)
        const action = (label, run) => {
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
        const outside = (event) => {
          if (!menu.contains(event.target) && !anchor.contains(event.target)) closeFallback()
        }
        const keydown = (event) => {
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
      const media = window.matchMedia(query)
      const inserted = new Map()
      const mobile = () => media.matches || navigator.maxTouchPoints > 0
      const touchMedia = window.matchMedia('(any-pointer: coarse)')
      const stopTranslationScroll = mountTranslationScroll(touchMedia, () => touchMedia.matches || navigator.maxTouchPoints > 0)
      let frame = null
      let stopBetterMenu = null
      let dead = false
      const style = document.createElement('style')
      style.setAttribute(mark, 'style')
      style.textContent = css
      const inSidebar = (el) => Boolean(el?.closest(owner))
      const visible = (el) => el?.isConnected && !el.closest('[hidden], [aria-hidden="true"]')

      function fileAt(anchor) {
        if (!visible(anchor) || !inSidebar(anchor)) return
        const kind = anchor.getAttribute('data-files-entry') ?? 'directory'
        if (kind !== 'file' && kind !== 'directory') return
        const path = anchor.getAttribute('data-files-path') || anchor.title
        if (!path) return
        const primary = anchor.matches(entrySelector)
          ? anchor.querySelector(':scope > button:first-child, :scope > div:first-child > button:first-child')
          : anchor.parentElement.querySelector('[data-files-reload]')
        return { anchor, kind, path, primary }
      }

      function openFileMenu(file, point) {
        const target = sidebarRight.focusedTarget(file.anchor)
        if (!target) return
        const value = file.kind === 'directory'
          ? { sessionId: target.sessionId, path: file.path }
          : { sessionId: target.sessionId, paneId: target.paneId, path: file.path }
        const menuTarget = { kind: file.kind, value }
        const kinds = nativeMenus?.registeredKinds?.getSnapshot()
        if (nativeMenus && (!kinds || kinds.includes(file.kind))) {
          closeFallback()
          nativeMenus.open(menuTarget, point)
        } else showFallback(menuTarget, file.anchor, file.primary, point)
      }

      function fileHost(row) {
        if (row.matches(rootSelector)) return row.parentElement
        const first = row.firstElementChild
        return first?.tagName === 'DIV' ? first : row
      }

      // Better Sidebar renders its actual menu in a body portal. Keep the
      // native action handlers, but place the popup opened from our touch
      // button independently of CSS anchor fallbacks on mobile Safari.
      const betterPopup = 'body > [role="menu"][data-anchor-side]:not([data-context-menu])'
      function trackBetterPopup(row, control, previous) {
        const viewport = window.visualViewport
        const deadline = Date.now() + 1600
        const scope = row.closest(betterFiles)
        const changed = new Map()
        let activeMenu = null
        let frame = null
        let timer = null
        let resize = null
        let finished = false
        const remember = (name) => {
          if (!changed.has(name)) changed.set(name, [activeMenu.style.getPropertyValue(name), activeMenu.style.getPropertyPriority(name)])
        }
        const set = (name, value) => {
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
          const clamp = (value, min, max) => Math.max(min, Math.min(value, max))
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
          const available = [...document.querySelectorAll(betterPopup)]
          if (activeMenu && !available.includes(activeMenu)) { stop(); return }
          if (!activeMenu) {
            const fresh = available.filter(menu => !previous.has(menu))
            // The fixed anchor belongs to the explorer, not the portaled
            // element; a supported CSSOM can identify its owning popup.
            const names = new Set([...scope.children].filter(child => child.tagName === 'SPAN')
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

      function openBetterMenu(row, control, point) {
        if (!visible(row) || !isBetterRow(row)) return
        stopBetterMenu?.()
        const previous = new Set(document.querySelectorAll(betterPopup))
        const handled = !row.dispatchEvent(new MouseEvent('contextmenu', {
          bubbles: true, cancelable: true, composed: true, button: 2,
          clientX: point.x, clientY: point.y,
        }))
        if (handled) stopBetterMenu = trackBetterPopup(row, control, previous)
      }

      function attachFileMenu(row, host, better) {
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

      function viewOf(terminal) {
        // Wait for the native xterm view so the lookup reuses the already-mounted model.
        if (!visible(terminal) || !terminal.querySelector('.xterm')) return
        const target = sidebarRight.focusedTarget(terminal)
        if (!target?.tabId) return
        const tab = sidebarRight.tabsIn(target.sessionId).find((entry) => entry.id === target.tabId)
        if (tab?.kind !== 'terminal') return
        const nav = target.occurrence?.navigation.getSnapshot()
        const address = nav?.address ?? tab.contentId
        // Older releases expose only view(); its (session, tab) key returns the live model.
        const id = webTerminals.boundTerminal?.(target.sessionId, address) ?? nav?.params?.terminalId
        return webTerminals.view(target.sessionId, target.tabId, address, id, nav?.params?.shellPath)
      }

      // VT/xterm input. Printable modifiers use the classic control bytes
      // and ESC-prefixed Alt. Navigation and function keys use CSI parameters.
      const shiftKeys = Object.fromEntries(Array.from("1234567890-=[]\\;'`,./", (key, i) => [key, "!@#$%^&*()_+{}|:\"~<>?"[i]]))
      const controlKeys = { ' ': 0, '@': 0, '2': 0, '[': 27, '3': 27,
        '\\': 28, '4': 28, ']': 29, '5': 29, '^': 30, '6': 30,
        '_': 31, '/': 31, '7': 31, '?': 127, '8': 127 }
      const cursorKeys = { ArrowUp: 'A', ArrowDown: 'B', ArrowRight: 'C', ArrowLeft: 'D', Home: 'H', End: 'F' }
      const fnKeys = { F1: 'P', F2: 'Q', F3: 'R', F4: 'S' }
      const editKeys = { Insert: 2, Delete: 3, PageUp: 5, PageDown: 6,
        F5: 15, F6: 17, F7: 18, F8: 19, F9: 20, F10: 21, F11: 23, F12: 24 }
      const shifted = key => shiftKeys[key] ?? key.toUpperCase()
      function terminalBytes(key, modifiers) {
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

      function attachTerminal(terminal, model) {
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
        const row = attr => {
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
        const groups = []
        const status = row('data-terminal-mod-status')
        status.setAttribute('role', 'status')
        status.hidden = true
        const gated = [input, enter]
        const modifierButtons = new Map()
        const letters = new Map()
        let modifiers = 0, locked = false, composing = false
        let message = ''
        const ready = () => !composing && viewOf(terminal) === model && model.state.getSnapshot().writable
        const send = text => {
          if (!ready()) return false
          model.write(text, true)
          return true
        }
        const keepInput = event => {
          if (document.activeElement === input) event.preventDefault()
        }
        const action = (label, use, { name, writable = true } = {}) => {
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
        const icon = (control, paths) => {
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
        const selection = () => [input.selectionStart, input.selectionEnd, input.selectionDirection]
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
        const copyOutput = async (all) => {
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
          for (const [bit, key] of modifierButtons) key.setAttribute('aria-pressed', Boolean(modifiers & bit))
          lock.setAttribute('aria-pressed', locked)
          for (const [key, control] of letters) control.textContent = modifiers & 1 ? shifted(key) : key
          const active = [[4, 'Ctrl'], [2, 'Alt'], [1, 'Shift']]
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
        const pressKey = (key, bits = modifiers) => {
          if (!ready()) return false
          const bytes = terminalBytes(key, bits)
          if (bytes === null) { unsupported(); return false }
          if (!send(bytes)) return false
          clearAfterKey()
          return true
        }

        for (const [bit, label] of [[4, 'Ctrl'], [2, 'Alt'], [1, 'Shift']]) {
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
        function addGroup(id, label, specs = []) {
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
                const completed = event => {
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
        let disabledState
        const stateChanged = () => {
          const disabled = !model.state.getSnapshot().writable
          if (disabled === disabledState) return
          disabledState = disabled
          for (const field of gated) field.disabled = disabled
          if (disabled) { modifiers = 0; locked = false; message = '' }
          paintModifiers()
        }
        const viewport = window.visualViewport
        const syncEditorViewport = surface => {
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

      function reconcile() {
        if (dead) return
        const wanted = new Set()
        if (mobile()) {
          if (!style.isConnected) document.head.append(style)
          for (const scope of document.querySelectorAll(owner)) {
            for (const row of scope.querySelectorAll(entrySelector + ', ' + rootSelector)) {
              if (!fileAt(row)) continue
              const host = fileHost(row)
              // Recent DSH already supplies its own visible mobile action.
              if (Array.from(host.querySelectorAll('button[data-context-menu-trigger][aria-haspopup="menu"]:not([' + mark + '])'))
                .some(control => !control.closest(entrySelector) || control.closest(entrySelector) === row)) continue
              wanted.add(row)
              attachFileMenu(row, host, false)
            }
            for (const terminal of scope.querySelectorAll('[data-sidebar-terminal]')) {
              const model = viewOf(terminal)
              if (!model) continue
              wanted.add(terminal)
              attachTerminal(terminal, model)
            }
          }
          for (const row of document.querySelectorAll(betterFiles + ' ' + betterRow)) {
            if (!isBetterRow(row) || !visible(row)) continue
            wanted.add(row)
            attachFileMenu(row, row, true)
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
          if (target.nodeType !== 1 || target.closest('[' + mark + ']')) return false
          if (record.type === 'attributes') return target === document.documentElement ||
            inSidebar(target) || Boolean(target.closest(betterFiles) || target.querySelector(owner + ', ' + betterFiles))
          if (inSidebar(target) || target.closest(betterFiles)) return [...record.addedNodes, ...record.removedNodes].some((n) =>
            n.nodeType === 1 && !target.closest('.xterm') && (n.matches('.xterm') || !n.closest('.xterm'))
              && (!n.hasAttribute(mark) || !n.isConnected))
          return [...record.addedNodes, ...record.removedNodes].some((n) =>
            n.nodeType === 1 && (n.matches(owner + ', ' + betterFiles) || n.querySelector(owner + ', ' + betterFiles)))
        })) schedule()
      })
      observer.observe(document.documentElement, { subtree: true, childList: true, attributes: true,
        attributeFilter: ['hidden', 'aria-hidden', 'aria-selected', 'lang', 'data-sidebar-right-open', 'data-files-path', 'data-sidebar-surface', 'title'] })
      // Newer DSH releases contribute native file menus; older ones keep the fallback.
      const menuFiber = ctx.inject(['contextMenus'], (scope) => {
        scope.effect(() => {
          nativeMenus = scope.contextMenus
          return () => { nativeMenus = undefined }
        })
      })
      media.addEventListener('change', schedule)
      reconcile()
      return () => {
        dead = true
        observer.disconnect()
        menuFiber?.dispose()
        closeFallback()
        media.removeEventListener('change', schedule)
        if (frame !== null) window.cancelAnimationFrame(frame)
        stopBetterMenu?.()
        stopTranslationScroll()
        for (const entry of inserted.values()) entry.release()
        inserted.clear()
        style.remove()
      }
    }

    return {
      inject: ['sidebarRight', 'webTerminals'],
      apply(ctx) { ctx.effect(() => mount(ctx), 'dsh-mobile-enhancements') },
    }
  },
})
