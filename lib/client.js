window.__ModuleLoader__.load({
  id: 'dsh-mobile-enhancements',
  factory() {
    const query = '(any-pointer: coarse), (max-width: 767px)'
    const owner = '[data-sidebar-right-session]'
    const entrySelector = '[data-files-entry][data-files-path]'
    const rootSelector = ':is([data-files-page], [data-files-root]) [data-files-path][title]:not([data-files-entry])'
    const holdMs = 500
    const moveLimit = 10
    const mark = 'data-dsh-mobile-enhancements'
    const en = { actions: 'File actions', input: 'Terminal input', send: 'Send ↵',
      open: 'Open', expand: 'Expand folder', collapse: 'Collapse folder', refresh: 'Refresh', copy: 'Copy path' }
    const zh = { actions: '文件操作', input: '终端输入', send: '发送 ↵',
      open: '打开文件', expand: '展开目录', collapse: '收起目录', refresh: '刷新', copy: '复制路径' }
    const css = `
      ${owner} ${entrySelector},
      ${owner} ${entrySelector} :not(input, textarea, [contenteditable]),
      ${owner} ${rootSelector}, ${owner} ${rootSelector} * {
        -webkit-touch-callout: none !important;
        -webkit-user-select: none !important;
        user-select: none !important;
      }
      [${mark}="file-menu"] {
        box-sizing: border-box;
        inline-size: 44px; min-block-size: 44px; flex: 0 0 44px;
        display: inline-grid; place-items: center; padding: 0;
        border: 0; border-radius: var(--dsw-radius-md, 8px);
        background: transparent; color: var(--dsw-alias-label-secondary, currentColor);
        font: 22px/1 system-ui; cursor: pointer; touch-action: manipulation;
      }
      [${mark}="file-menu"]:active { background: var(--dsw-alias-interactive-bg-active); }
      [${mark}="file-menu"]:focus-visible { outline-offset: -3px; }
      ${entrySelector}:has(> [${mark}="file-menu"]) { position: relative; }
      ${entrySelector}:has(> [${mark}="file-menu"]) > :first-child {
        box-sizing: border-box; min-block-size: 44px; padding-inline-end: 44px;
      }
      ${entrySelector} > [${mark}="file-menu"] {
        position: absolute; inset-block-start: 0; inset-inline-end: 0;
      }
      [${mark}="fallback"] {
        position: fixed; z-index: 10000; display: grid; gap: 2px; max-width: calc(100vw - 16px);
        min-width: 144px; padding: 4px; border: 1px solid var(--dsw-alias-line-secondary, currentColor);
        border-radius: 8px; background: var(--dsw-alias-bg-l2, Canvas); color: var(--dsw-alias-label-primary, CanvasText);
      }
      [${mark}="fallback"] button, [${mark}="fallback"] input { min-height: 44px; font: inherit; }
      [${mark}="fallback"] button { text-align: start; color: inherit; background: transparent; border: 0; }
      [${mark}="fallback"] button:focus-visible { outline-offset: -2px; }
      ${owner} [data-sidebar-terminal]:has(> [${mark}="terminal"]) {
        max-block-size: var(--dsh-mobile-terminal-room, 100%); overflow-y: auto;
      }
      [${mark}="terminal"] { display: grid; flex: none; gap: 4px; padding: 4px 8px max(4px, env(safe-area-inset-bottom)); }
      [${mark}="terminal"] > div { display: flex; gap: 4px; }
      [${mark}="terminal"] > div:last-child { overflow-x: auto; }
      [${mark}="terminal"] input, [${mark}="terminal"] button {
        box-sizing: border-box; min-block-size: 44px; border-radius: 6px; padding: 0 8px;
        background: var(--dsw-alias-bg-l2); color: inherit;
        border: 1px solid var(--dsw-alias-line-secondary, currentColor);
      }
      [${mark}="terminal"] input { flex: 1; min-inline-size: 0; font-size: 16px; }
      [${mark}="terminal"] button { flex: none; min-inline-size: 44px; font: inherit; }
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
      let touchObserved = false
      const mobile = () => media.matches || navigator.maxTouchPoints > 0 || touchObserved
      let frame = null
      let dead = false
      let gesture = null
      let recent = null
      const style = document.createElement('style')
      style.setAttribute(mark, 'style')
      style.textContent = css
      const inSidebar = (el) => Boolean(el?.closest(owner))
      const visible = (el) => el?.isConnected && !el.closest('[hidden], [aria-hidden="true"]')

      function fileAt(element) {
        if (!(element instanceof Element)) return
        const entry = element.closest(entrySelector)
        const anchor = entry ?? element.closest(rootSelector)
        if (!inSidebar(anchor) || !visible(anchor)) return
        const kind = entry?.getAttribute('data-files-entry') ?? 'directory'
        if (kind !== 'file' && kind !== 'directory') return
        const path = entry?.getAttribute('data-files-path') ?? anchor.title
        const primary = entry
          ? entry.querySelector(':scope > button:first-child, :scope > div:first-child > button:first-child')
          : anchor.parentElement.querySelector('[data-files-reload]')
        const action = element.closest('button, a, input, textarea, select, [contenteditable], [role="button"]')
        if (!path || (action && anchor.contains(action) && action !== primary)) return
        return { anchor, kind, path, primary }
      }

      function cancelGesture() {
        if (gesture) window.clearTimeout(gesture.timer)
        gesture = null
      }

      function startPress(origin, x, y) {
        cancelGesture()
        recent = null
        const file = fileAt(origin)
        if (!file) return
        if (!touchObserved) { touchObserved = true; schedule() }
        if (!style.isConnected) document.head.append(style)
        const press = { file, origin, x, y, opened: false, pointerId: null, touchId: null }
        gesture = press
        press.timer = window.setTimeout(() => openPress(press), holdMs)
        return press
      }

      function openPress(press) {
        if (gesture !== press || press.opened || !visible(press.file.anchor)) return
        const { file } = press
        const current = fileAt(press.origin)
        if (current?.anchor !== file.anchor || current.path !== file.path) return
        press.opened = openFileMenu(file, { x: press.x, y: press.y })
      }

      function openFileMenu(file, point) {
        const target = sidebarRight.focusedTarget(file.anchor)
        if (!target) return false
        const value = file.kind === 'directory'
          ? { sessionId: target.sessionId, path: file.path }
          : { sessionId: target.sessionId, paneId: target.paneId, path: file.path }
        const menuTarget = { kind: file.kind, value }
        clearFileSelection(file.anchor)
        const kinds = nativeMenus?.registeredKinds?.getSnapshot()
        if (nativeMenus && (!kinds || kinds.includes(file.kind))) {
          closeFallback()
          nativeMenus.open(menuTarget, point)
        } else showFallback(menuTarget, file.anchor, file.primary, point)
        return true
      }

      function attachFileMenu(row, file) {
        let entry = inserted.get(row)
        const first = row.firstElementChild
        const host = first?.tagName === 'DIV' ? first : row
        if (!entry) {
          const control = button('⋯')
          control.setAttribute(mark, 'file-menu')
          control.setAttribute('aria-haspopup', 'menu')
          control.setAttribute('data-context-menu-trigger', '')
          control.addEventListener('click', event => {
            event.preventDefault()
            event.stopPropagation()
            const current = fileAt(row)
            if (!current) return
            const rect = control.getBoundingClientRect()
            openFileMenu(current, { x: rect.left, y: rect.bottom })
          })
          entry = { element: control, release() { control.remove() } }
          inserted.set(row, entry)
        }
        const copy = localCopy()
        const name = file.path.split(/[/\\]/).filter(Boolean).at(-1) ?? file.path
        const label = copy.actions + ': ' + name
        if (entry.element.getAttribute('aria-label') !== label) entry.element.setAttribute('aria-label', label)
        if (entry.element.parentElement !== host) {
          if (host === row) row.insertBefore(entry.element, first?.nextSibling ?? null)
          else host.append(entry.element)
        }
      }

      function clearFileSelection(anchor) {
        const selection = window.getSelection()
        if (selection && [selection.anchorNode, selection.focusNode].some(node => node && anchor.contains(node))) {
          selection.removeAllRanges()
        }
      }
      function movePress(x, y) {
        if (gesture && !gesture.opened && Math.hypot(x - gesture.x, y - gesture.y) > moveLimit) cancelGesture()
      }
      function finishPress(event) {
        if (!gesture) return
        if (gesture.opened) {
          event?.preventDefault()
          recent = { anchor: gesture.file.anchor, until: Date.now() + 700 }
        }
        cancelGesture()
      }
      function pointerDown(event) {
        if (event.pointerType !== 'touch') return
        if (!event.isPrimary) { finishPress(); return }
        const press = startPress(event.target, event.clientX, event.clientY)
        if (press) press.pointerId = event.pointerId
      }
      function pointerMove(event) {
        if (gesture && gesture.pointerId === event.pointerId) movePress(event.clientX, event.clientY)
      }
      function pointerUp(event) {
        // A Touch Event, when present, will consume the compatibility click
        // through its own touchend. Pointer-only engines suppress it below.
        if (gesture && gesture.pointerId === event.pointerId && gesture.touchId === null) finishPress()
      }
      function pointerCancel(event) {
        if (gesture && gesture.pointerId === event.pointerId) finishPress()
      }
      function touchStart(event) {
        if (event.touches.length !== 1) { finishPress(); return }
        const touch = event.touches[0]
        const file = fileAt(event.target)
        // Pointer Events precede Touch Events in WebKit. Don't restart a
        // gesture reported through both event families.
        let press = gesture
        if (!press || press.pointerId === null || press.file.anchor !== file?.anchor) {
          press = startPress(event.target, touch.clientX, touch.clientY)
        }
        if (press) press.touchId = touch.identifier
      }
      function touchMove(event) {
        if (!gesture || gesture.opened) return
        const touch = event.touches[0]
        if (event.touches.length !== 1 || touch.identifier !== gesture.touchId) cancelGesture()
        else movePress(touch.clientX, touch.clientY)
      }
      function touchEnd(event) {
        if (gesture && Array.from(event.changedTouches).some(touch => touch.identifier === gesture.touchId)) finishPress(event)
      }
      function touchCancel() {
        if (gesture?.touchId != null) finishPress()
      }
      function fromHold(event, anchor) {
        return anchor && fileAt(event.target)?.anchor === anchor
      }
      function recentHold(event) {
        return recent && Date.now() < recent.until && fromHold(event, recent.anchor)
      }
      function contextMenu(event) {
        if (fromHold(event, gesture?.file.anchor) || recentHold(event)) {
          event.preventDefault()
          event.stopImmediatePropagation()
        }
      }
      function afterHoldClick(event) {
        if (event.isTrusted && event.detail !== 0 && recentHold(event)) {
          event.preventDefault()
          event.stopImmediatePropagation()
          recent = null
        }
      }
      function selectStart(event) {
        if (gesture && fromHold(event, gesture.file.anchor)) {
          event.preventDefault()
          clearFileSelection(gesture.file.anchor)
        }
      }
      const touchListeners = [
        ['pointerdown', pointerDown, true], ['pointermove', pointerMove, true],
        ['pointerup', pointerUp, true], ['pointercancel', pointerCancel, true],
        ['touchstart', touchStart, true], ['touchmove', touchMove, true],
        ['touchend', touchEnd, false], ['touchcancel', touchCancel, true],
        ['selectstart', selectStart, false], ['contextmenu', contextMenu, false], ['click', afterHoldClick, false],
      ]
      for (const [type, fn, passive] of touchListeners) document.addEventListener(type, fn, { capture: true, passive })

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

      function attachTerminal(terminal, model) {
        const entry = inserted.get(terminal)
        if (entry?.model === model) {
          if (entry.element.parentNode !== terminal) terminal.append(entry.element)
          return
        }
        entry?.release()
        const copy = localCopy()
        const form = document.createElement('form')
        form.setAttribute(mark, 'terminal')
        const line = document.createElement('div')
        const input = document.createElement('input')
        input.type = 'text'
        input.autocomplete = 'off'
        input.autocapitalize = 'off'
        input.setAttribute('autocorrect', 'off')
        input.spellcheck = false
        input.enterKeyHint = 'send'
        input.placeholder = copy.input
        input.setAttribute('aria-label', copy.input)
        const enter = button(copy.send)
        enter.type = 'submit'
        line.append(input, enter)
        const keys = document.createElement('div')
        const map = [
          ['Esc', '\x1b'], ['Tab', '\t'], ['Ctrl+C', '\x03'],
          ['↑', '\x1b[A'], ['↓', '\x1b[B'], ['←', '\x1b[D'], ['→', '\x1b[C'],
        ]
        let composing = false
        const send = (text) => {
          if (composing || viewOf(terminal) !== model || !model.state.getSnapshot().writable) return false
          model.write(text, true)
          return true
        }
        for (const [name, value] of map) {
          const key = button(name)
          key.addEventListener('pointerdown', (event) => {
            if (document.activeElement === input) event.preventDefault()
          })
          key.addEventListener('click', () => send(value))
          keys.append(key)
        }
        enter.addEventListener('pointerdown', (event) => {
          if (document.activeElement === input) event.preventDefault()
        })
        form.append(line, keys)
        input.addEventListener('compositionstart', () => { composing = true })
        input.addEventListener('compositionend', () => { composing = false })
        input.addEventListener('keydown', (event) => {
          if (event.key === 'Enter' && (composing || event.isComposing || event.keyCode === 229)) event.preventDefault()
          // Preserve the existing shell shortcuts outside the text field.
          event.stopPropagation()
        })
        input.addEventListener('paste', (event) => {
          const text = event.clipboardData?.getData('text')
          if (!text || !/[\r\n]/.test(text)) return
          event.preventDefault()
          input.setRangeText(text.replace(/\r\n|[\r\n]/g, ' '), input.selectionStart, input.selectionEnd, 'end')
        })
        form.addEventListener('submit', (event) => {
          event.preventDefault()
          if (send(input.value.replace(/[\x00-\x1f\x7f-\x9f]/g, '') + '\r')) input.value = ''
        })
        const stateChanged = () => {
          const disabled = !model.state.getSnapshot().writable
          for (const field of [input, enter, ...keys.children]) field.disabled = disabled
        }
        const viewport = window.visualViewport
        const clearRoom = () => terminal.style.removeProperty('--dsh-mobile-terminal-room')
        const syncRoom = () => {
          if (!viewport || viewport.scale !== 1 || !form.contains(document.activeElement) ||
            window.innerHeight - viewport.height - viewport.offsetTop < 80) return clearRoom()
          const room = viewport.height + viewport.offsetTop - terminal.getBoundingClientRect().top
          terminal.style.setProperty('--dsh-mobile-terminal-room', Math.max(0, room) + 'px')
        }
        viewport?.addEventListener('resize', syncRoom)
        viewport?.addEventListener('scroll', syncRoom)
        form.addEventListener('focusin', syncRoom)
        form.addEventListener('focusout', () => queueMicrotask(syncRoom))
        const unsub = model.state.subscribe(stateChanged)
        stateChanged()
        terminal.append(form)
        inserted.set(terminal, { model, element: form, release() {
          unsub()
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
            for (const row of scope.querySelectorAll(entrySelector)) {
              const file = fileAt(row)
              if (!file) continue
              wanted.add(row)
              attachFileMenu(row, file)
            }
            for (const terminal of scope.querySelectorAll('[data-sidebar-terminal]')) {
              const model = viewOf(terminal)
              if (!model) continue
              wanted.add(terminal)
              attachTerminal(terminal, model)
            }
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
          if (record.type === 'attributes') return target === document.documentElement || inSidebar(target) || Boolean(target.querySelector(owner))
          if (inSidebar(target)) return [...record.addedNodes, ...record.removedNodes].some((n) =>
            n.nodeType === 1 && !target.closest('.xterm') && (n.matches('.xterm') || !n.closest('.xterm'))
              && (!n.hasAttribute(mark) || !n.isConnected))
          return [...record.addedNodes, ...record.removedNodes].some((n) =>
            n.nodeType === 1 && (n.matches(owner) || n.querySelector(owner)))
        })) schedule()
      })
      observer.observe(document.documentElement, { subtree: true, childList: true, attributes: true,
        attributeFilter: ['hidden', 'aria-hidden', 'aria-selected', 'lang', 'data-sidebar-right-open', 'data-files-path'] })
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
        cancelGesture()
        for (const [type, fn] of touchListeners) document.removeEventListener(type, fn, true)
        menuFiber?.dispose()
        closeFallback()
        media.removeEventListener('change', schedule)
        if (frame !== null) window.cancelAnimationFrame(frame)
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
