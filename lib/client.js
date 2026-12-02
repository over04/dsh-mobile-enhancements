window.__ModuleLoader__.load({
  id: 'dsh-mobile-enhancements',
  factory() {
    const query = '(any-pointer: coarse), (max-width: 767px)'
    const owner = '[data-sidebar-right-session]'
    const pane = '[data-dockkit-pane], [data-dockkit-float]'
    const mark = 'data-dsh-mobile-enhancements'
    const en = { actions: 'Actions', input: 'Terminal input', send: 'Send ↵',
      open: 'Open', expand: 'Expand folder', collapse: 'Collapse folder', refresh: 'Refresh', copy: 'Copy path', copied: 'Copied' }
    const zh = { actions: '操作', input: '终端输入', send: '发送 ↵',
      open: '打开文件', expand: '展开目录', collapse: '收起目录', refresh: '刷新', copy: '复制路径', copied: '已复制' }
    const css = `
      [${mark}="menu"] {
        box-sizing: border-box; display: inline-grid; place-items: center; flex: none;
        inline-size: 44px; min-block-size: 44px; padding: 0; border: 0;
        border-radius: 6px; background: transparent; color: inherit; font: 20px/1 system-ui;
      }
      ${owner} [data-files-entry]:has(> button[${mark}]) { position: relative; }
      ${owner} [data-files-entry] > button[${mark}] { position: absolute; inset: 0 0 auto auto; }
      ${owner} [data-files-entry]:has(> button[${mark}]) > :first-child:not([${mark}]) {
        min-block-size: 44px; padding-inline-end: 44px; box-sizing: border-box;
      }
      [${mark}="fallback"] {
        position: fixed; z-index: 10000; display: grid; gap: 2px; max-width: calc(100vw - 16px);
        min-width: 144px; padding: 4px; border: 1px solid var(--dsw-alias-line-secondary, currentColor);
        border-radius: 8px; background: var(--dsw-alias-bg-l2, Canvas); color: var(--dsw-alias-label-primary, CanvasText);
      }
      [${mark}="fallback"] button, [${mark}="fallback"] input { min-height: 44px; font: inherit; }
      [${mark}="fallback"] button { text-align: start; color: inherit; background: transparent; border: 0; }
      [${mark}="fallback"] button:focus-visible { outline-offset: -2px; }
      [${mark}="menu"]:focus-visible { outline-offset: -3px; }
      [${mark}="menu"][aria-expanded="true"] { background: var(--dsw-alias-interactive-bg-active); }
      ${owner} [data-files-entry] > div { min-block-size: 44px; }
      ${owner} [data-files-entry] > div > button:not([${mark}]) { min-block-size: 44px; }
      ${owner} [data-dockkit-split-button][disabled] { display: none; }
      ${owner} [data-dockkit-split-control]:has(> button[disabled]) { display: none; }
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
      function showFallback(target, anchor, primary) {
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
          const { x, y } = point(anchor)
          menu.style.left = Math.max(8, Math.min(x, window.innerWidth - menu.offsetWidth - 8)) + 'px'
          menu.style.top = Math.max(8, Math.min(y, window.innerHeight - menu.offsetHeight - 8)) + 'px'
        }
        fallback = { anchor, release() {
          anchor.setAttribute('aria-expanded', 'false')
          document.removeEventListener('pointerdown', outside, true)
          document.removeEventListener('keydown', keydown, true)
          window.removeEventListener('resize', reposition)
          document.removeEventListener('scroll', reposition, true)
          menu.remove()
        } }
        anchor.setAttribute('aria-expanded', 'true')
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
      let seq = 0
      let frame = null
      let dead = false
      const style = document.createElement('style')
      style.setAttribute(mark, 'style')
      style.textContent = css
      const inSidebar = (el) => Boolean(el?.closest(owner))
      const visible = (el) => el?.isConnected && !el.closest('[hidden], [aria-hidden="true"]')
      function point(el) {
        const rect = el.getBoundingClientRect()
        return { x: rect.left, y: rect.bottom }
      }

      function attachMenu(anchor, resolve, label, position = null, primary = null) {
        const entry = inserted.get(anchor)
        if (entry) {
          if (entry.element.parentNode !== anchor) anchor.insertBefore(entry.element, position)
          if (entry.element.getAttribute('aria-label') !== label) entry.element.setAttribute('aria-label', label)
          return
        }
        const control = button('⋯')
        const opener = 'dsh-mobile-enhancements:' + ++seq
        control.setAttribute(mark, 'menu')
        control.setAttribute('aria-label', label)
        control.setAttribute('aria-haspopup', 'menu')
        control.setAttribute('data-context-menu-trigger', '')
        const menus = nativeMenus
        let opened = null
        const expanded = () => opened !== null && menus?.active.getSnapshot() === opened
        const sync = () => {
          const next = String(expanded())
          if (control.getAttribute('aria-expanded') !== next) control.setAttribute('aria-expanded', next)
        }
        const unsub = menus?.active.subscribe(sync)
        sync()
        control.addEventListener('pointerdown', (event) => event.stopPropagation())
        control.addEventListener('click', (event) => {
          event.stopPropagation()
          const target = resolve()
          if (!target) return
          if (menus) {
            closeFallback()
            if (expanded()) menus.close()
            else {
              control.focus({ preventScroll: true })
              opened = target
              menus.open(target, point(control), { opener, button: opener })
            }
          } else if (target.kind === 'tab') {
            closeFallback()
            const chip = anchor.querySelector('[data-dockkit-tab][aria-selected="true"]')
            if (!chip) return
            chip.focus({ preventScroll: true })
            const { x, y } = point(control)
            chip.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 2 }))
          } else if (fallback?.anchor === control) closeFallback(true)
          else showFallback(target, control, primary?.())

        })
        anchor.insertBefore(control, position)
        inserted.set(anchor, { element: control, release() {
          unsub?.()
          if (expanded()) menus.close()
          if (fallback?.anchor === control) closeFallback()
          control.remove()
        } })
      }

      function fileTarget(anchor, kind, path) {
        const target = sidebarRight.focusedTarget(anchor)
        if (!target || !path) return
        return { kind, value: kind === 'directory'
          ? { sessionId: target.sessionId, path }
          : { sessionId: target.sessionId, paneId: target.paneId, path } }
      }

      function tabTarget(anchor) {
        const target = sidebarRight.focusedTarget(anchor)
        if (!target?.tabId) return
        const tab = sidebarRight.tabsIn(target.sessionId).find((entry) => entry.id === target.tabId)
        if (tab) return { kind: 'tab', value: { sessionId: target.sessionId, paneId: target.paneId, tab } }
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
        if (media.matches) {
          if (!style.isConnected) document.head.append(style)
          const copy = localCopy()
          const kinds = nativeMenus?.registeredKinds?.getSnapshot() ?? ['file', 'directory', 'tab']
          for (const scope of document.querySelectorAll(owner)) {
            for (const row of scope.querySelectorAll('[data-files-entry][data-files-path]')) {
              const first = row.firstElementChild
              const bar = first?.tagName === 'DIV' ? first : row
              const kind = row.getAttribute('data-files-entry')
              if (!visible(bar) || !kinds.includes(kind) || (kind !== 'file' && kind !== 'directory')) continue
              const path = row.getAttribute('data-files-path')
              if (!path) continue
              wanted.add(bar)
              attachMenu(bar, () => fileTarget(bar, kind, row.getAttribute('data-files-path')), copy.actions + ': ' + path,
                null, () => bar.querySelector(':scope > button:not([' + mark + '])'))
            }
            for (const root of scope.querySelectorAll(':is([data-files-page], [data-files-root]) [data-files-path][title]:not([data-files-entry])')) {
              const header = root.parentElement
              if (!visible(header) || !kinds.includes('directory')) continue
              wanted.add(header)
              attachMenu(header, () => fileTarget(root, 'directory', root.title), copy.actions + ': ' + root.title, root.nextSibling, () => header.querySelector('[data-files-reload]'))
            }
            if (kinds.includes('tab')) for (const strip of scope.querySelectorAll('[data-dockkit-strip], [data-dockkit-float-grip]')) {
              if (!visible(strip) || !strip.closest(pane)) continue
              wanted.add(strip)
              attachMenu(strip, () => tabTarget(strip), copy.actions,
                strip.querySelector(':scope > [data-dockkit-strip-fill]')?.nextSibling ?? null)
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
      function changeMenus(menus) {
        for (const [anchor, entry] of inserted) if (!entry.model) {
          entry.release()
          inserted.delete(anchor)
        }
        nativeMenus = menus
        schedule()
      }
      const menuFiber = ctx.inject(['contextMenus'], (scope) => {
        scope.effect(() => {
          changeMenus(scope.contextMenus)
          const stop = nativeMenus.registeredKinds?.subscribe(schedule)
          return () => { stop?.(); if (!dead) changeMenus(undefined) }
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
