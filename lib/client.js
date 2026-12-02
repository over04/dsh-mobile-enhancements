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
      const mobile = () => media.matches || navigator.maxTouchPoints > 0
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
        const clearRoom = () => {
          form.removeAttribute('data-mobile-keyboard')
          terminal.style.removeProperty('--dsh-mobile-terminal-room')
        }
        const syncRoom = () => {
          if (!viewport || viewport.scale !== 1 || !form.contains(document.activeElement) ||
            window.innerHeight - viewport.height - viewport.offsetTop < 80) return clearRoom()
          const room = viewport.height + viewport.offsetTop - terminal.getBoundingClientRect().top
          terminal.style.setProperty('--dsh-mobile-terminal-room', Math.max(0, room) + 'px')
          form.setAttribute('data-mobile-keyboard', '')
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
