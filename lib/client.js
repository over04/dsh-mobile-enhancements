// Generated from src by npm run build. Do not edit.
"use strict";
(() => {
  // src/client/selectors.ts
  var query = "(any-pointer: coarse), (max-width: 767px)";
  var owner = "[data-sidebar-right-session]";
  var entrySelector = "[data-files-entry][data-files-path]";
  var rootSelector = ":is([data-files-page], [data-files-root]) [data-files-path][title]:not([data-files-entry])";
  var betterFiles = ':is([data-sidebar-surface="files"], [class*="explorerBody"])';
  var betterRow = '[class*="explorerRow"][title]';
  var isBetterRow = (row2) => row2.matches(betterRow) && row2.closest(betterFiles) && !row2.querySelector('input, textarea, [contenteditable="true"]') && [...row2.classList].some((name) => name === "explorerRow" || name.endsWith("_explorerRow"));
  var mark = "data-dsh-mobile-enhancements";
  var en = {
    actions: "File actions",
    input: "Terminal input",
    send: "Send \u21B5",
    open: "Open",
    expand: "Expand folder",
    collapse: "Collapse folder",
    refresh: "Refresh",
    copy: "Copy path"
  };
  var zh = {
    actions: "\u6587\u4EF6\u64CD\u4F5C",
    input: "\u7EC8\u7AEF\u8F93\u5165",
    send: "\u53D1\u9001 \u21B5",
    open: "\u6253\u5F00\u6587\u4EF6",
    expand: "\u5C55\u5F00\u76EE\u5F55",
    collapse: "\u6536\u8D77\u76EE\u5F55",
    refresh: "\u5237\u65B0",
    copy: "\u590D\u5236\u8DEF\u5F84"
  };

  // src/client/dom.ts
  function localCopy() {
    return /^zh\b/i.test(document.documentElement.lang || navigator.language) ? zh : en;
  }
  function button(label) {
    const control = document.createElement("button");
    control.type = "button";
    control.textContent = label;
    return control;
  }
  var inSidebar = (el) => Boolean(el?.closest(owner));
  var visible = (el) => Boolean(el?.isConnected && !el.closest('[hidden], [aria-hidden="true"]'));
  function isElement(node) {
    return node instanceof Element;
  }

  // src/client/styles.ts
  var css = `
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
`;

  // src/client/files/menus.ts
  function dispatchContextMenu(target, point) {
    return !target.dispatchEvent(new MouseEvent("contextmenu", {
      bubbles: true,
      cancelable: true,
      composed: true,
      button: 2,
      clientX: point.x,
      clientY: point.y
    }));
  }
  function createFileMenus(sidebarRight, inserted) {
    let stopBetterMenu = null;
    let nativeMenus;
    let fallback = null;
    function closeFallback(restore = false) {
      const current = fallback;
      fallback = null;
      current?.release();
      if (restore && current && visible(current.anchor)) current.anchor.focus({ preventScroll: true });
    }
    function showFallback(target, anchor, primary, point) {
      closeFallback();
      const copy = localCopy();
      const menu = document.createElement("div");
      menu.setAttribute(mark, "fallback");
      menu.setAttribute("role", "dialog");
      menu.setAttribute("aria-label", copy.actions);
      const action = (label, run) => {
        const element = button(label);
        element.addEventListener("click", run);
        menu.append(element);
      };
      if (primary && !primary.disabled) {
        const label = primary.hasAttribute("data-files-reload") ? copy.refresh : target.kind === "file" ? copy.open : primary.getAttribute("aria-expanded") === "true" ? copy.collapse : copy.expand;
        action(label, () => {
          closeFallback(true);
          if (visible(primary)) primary.click();
        });
      }
      action(copy.copy, async () => {
        const path = target.value.path;
        if (navigator.clipboard?.writeText) {
          try {
            await navigator.clipboard.writeText(path);
            if (fallback?.anchor === anchor) closeFallback(true);
            return;
          } catch {
          }
        }
        if (fallback?.anchor !== anchor) return;
        const field = document.createElement("input");
        field.readOnly = true;
        field.value = path;
        field.setAttribute("aria-label", copy.copy);
        menu.replaceChildren(field);
        field.focus();
        field.select();
      });
      const outside = (event) => {
        if (event.target instanceof Node && !menu.contains(event.target) && !anchor.contains(event.target)) closeFallback();
      };
      const keydown = (event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          closeFallback(true);
        }
      };
      const reposition = () => {
        const { x, y } = point;
        menu.style.left = Math.max(8, Math.min(x, window.innerWidth - menu.offsetWidth - 8)) + "px";
        menu.style.top = Math.max(8, Math.min(y, window.innerHeight - menu.offsetHeight - 8)) + "px";
      };
      fallback = { anchor, release() {
        document.removeEventListener("pointerdown", outside, true);
        document.removeEventListener("keydown", keydown, true);
        window.removeEventListener("resize", reposition);
        document.removeEventListener("scroll", reposition, true);
        menu.remove();
      } };
      document.body.append(menu);
      reposition();
      document.addEventListener("pointerdown", outside, true);
      document.addEventListener("keydown", keydown, true);
      window.addEventListener("resize", reposition);
      document.addEventListener("scroll", reposition, true);
      menu.querySelector("button")?.focus({ preventScroll: true });
    }
    function fileAt(anchor) {
      if (!visible(anchor) || !inSidebar(anchor)) return;
      const kind = anchor.getAttribute("data-files-entry") ?? "directory";
      if (kind !== "file" && kind !== "directory") return;
      const path = anchor.getAttribute("data-files-path") || anchor.title;
      if (!path) return;
      const primary = anchor.matches(entrySelector) ? anchor.querySelector(":scope > button:first-child, :scope > div:first-child > button:first-child") : anchor.parentElement?.querySelector("[data-files-reload]") ?? null;
      return { anchor, kind, path, primary };
    }
    function openFileMenu(file, point) {
      const kinds = nativeMenus?.registeredKinds?.getSnapshot();
      const menu = !kinds || kinds.includes(file.kind) ? nativeMenus : void 0;
      const trigger = file.anchor.matches(rootSelector) ? file.anchor : file.primary;
      if (menu && trigger && dispatchContextMenu(trigger, point)) {
        closeFallback();
        return;
      }
      const target = sidebarRight.focusedTarget(file.anchor);
      if (!target) return;
      const value = file.kind === "directory" ? { sessionId: target.sessionId, path: file.path } : { sessionId: target.sessionId, paneId: target.paneId, path: file.path };
      const menuTarget = { kind: file.kind, value };
      if (menu) {
        closeFallback();
        menu.open(menuTarget, point);
      } else showFallback(menuTarget, file.anchor, file.primary, point);
    }
    function fileHost(row2) {
      if (row2.matches(rootSelector)) return row2.parentElement;
      const first = row2.firstElementChild;
      return first instanceof HTMLDivElement ? first : row2;
    }
    const betterPopup = 'body > [role="menu"][data-anchor-side]:not([data-context-menu])';
    function trackBetterPopup(scope, control, previous) {
      const viewport = window.visualViewport;
      const deadline = Date.now() + 1600;
      const changed = /* @__PURE__ */ new Map();
      let activeMenu = null;
      let frame = null;
      let timer = null;
      let resize = null;
      let finished = false;
      const remember = (name) => {
        if (!activeMenu) return;
        if (!changed.has(name)) changed.set(name, [activeMenu.style.getPropertyValue(name), activeMenu.style.getPropertyPriority(name)]);
      };
      const set = (name, value) => {
        if (!activeMenu) return;
        remember(name);
        if (activeMenu.style.getPropertyValue(name) !== value || activeMenu.style.getPropertyPriority(name) !== "important") {
          activeMenu.style.setProperty(name, value, "important");
        }
      };
      const restore = () => {
        resize?.disconnect();
        resize = null;
        if (activeMenu) for (const [name, [value, priority]] of changed) {
          if (value) activeMenu.style.setProperty(name, value, priority);
          else activeMenu.style.removeProperty(name);
        }
        changed.clear();
        activeMenu = null;
      };
      function place() {
        if (!activeMenu) return;
        const width = viewport?.width ?? window.innerWidth;
        const height = viewport?.height ?? window.innerHeight;
        const vx = viewport?.offsetLeft ?? 0;
        const vy = viewport?.offsetTop ?? 0;
        const gap = 8;
        if (width <= 2 * gap || height <= 2 * gap) return;
        for (const [name, value] of [
          ["position", "fixed"],
          ["right", "auto"],
          ["bottom", "auto"],
          ["margin", "0px"],
          ["position-anchor", "auto"],
          ["position-try-fallbacks", "none"],
          ["position-area", "none"],
          ["max-width", width - 2 * gap + "px"],
          ["max-height", height - 2 * gap + "px"],
          ["overflow-y", "auto"]
        ]) set(name, value);
        const lastLeft = activeMenu.style.getPropertyPriority("left") === "important" ? Number.parseFloat(activeMenu.style.left) : NaN;
        const lastTop = activeMenu.style.getPropertyPriority("top") === "important" ? Number.parseFloat(activeMenu.style.top) : NaN;
        if (Number.isNaN(lastLeft)) set("left", "0px");
        if (Number.isNaN(lastTop)) set("top", "0px");
        const popup = activeMenu.getBoundingClientRect();
        const anchor = control.getBoundingClientRect();
        const ox = popup.left - (Number.isNaN(lastLeft) ? 0 : lastLeft);
        const oy = popup.top - (Number.isNaN(lastTop) ? 0 : lastTop);
        const clamp = (value, min, max) => Math.max(min, Math.min(value, max));
        const above = anchor.top - oy - gap - popup.height;
        const below = anchor.bottom - oy + gap;
        const top = below + popup.height <= vy + height - gap ? below : above;
        set("left", Math.round(clamp(anchor.right - ox - popup.width, vx + gap, vx + width - gap - popup.width)) + "px");
        set("top", Math.round(clamp(top, vy + gap, vy + height - gap - popup.height)) + "px");
      }
      const fit = () => {
        frame = null;
        if (finished) return;
        if (!visible(control)) {
          stop();
          return;
        }
        const available = [...document.querySelectorAll(betterPopup)];
        if (activeMenu && !available.includes(activeMenu)) {
          stop();
          return;
        }
        if (!activeMenu) {
          const fresh = available.filter((menu) => !previous.has(menu));
          const names = new Set([...scope.children].filter((child) => child instanceof HTMLSpanElement).map((child) => child.style.getPropertyValue("anchor-name")).filter(Boolean));
          const owned = available.filter((menu) => names.has(menu.style.getPropertyValue("position-anchor")));
          const candidate = owned.length === 1 ? owned[0] : fresh.length === 1 ? fresh[0] : null;
          if (candidate) {
            activeMenu = candidate;
            if (typeof ResizeObserver === "function") {
              resize = new ResizeObserver(scheduleFit);
              resize.observe(activeMenu);
            }
          } else if (Date.now() >= deadline) {
            stop();
            return;
          }
        }
        if (activeMenu) place();
      };
      const scheduleFit = () => {
        if (!finished && frame === null) frame = window.requestAnimationFrame(fit);
      };
      const mutation = new MutationObserver(scheduleFit);
      mutation.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["role"] });
      viewport?.addEventListener("resize", scheduleFit);
      viewport?.addEventListener("scroll", scheduleFit);
      window.addEventListener("resize", scheduleFit);
      const stop = () => {
        if (finished) return;
        finished = true;
        if (frame !== null) window.cancelAnimationFrame(frame);
        if (timer !== null) window.clearTimeout(timer);
        mutation.disconnect();
        viewport?.removeEventListener("resize", scheduleFit);
        viewport?.removeEventListener("scroll", scheduleFit);
        window.removeEventListener("resize", scheduleFit);
        restore();
        if (stopBetterMenu === stop) stopBetterMenu = null;
      };
      timer = window.setTimeout(scheduleFit, 1650);
      scheduleFit();
      return stop;
    }
    function openBetterMenu(row2, control, point) {
      if (!visible(row2) || !isBetterRow(row2)) return;
      stopBetterMenu?.();
      const previous = new Set(document.querySelectorAll(betterPopup));
      const handled = dispatchContextMenu(row2, point);
      const scope = row2.closest(betterFiles);
      if (handled && scope) stopBetterMenu = trackBetterPopup(scope, control, previous);
    }
    function attachFileMenu(row2, host, better) {
      let entry = inserted.get(row2);
      if (!entry) {
        const control = button("\u22EF");
        control.setAttribute(mark, "file-menu");
        control.setAttribute("aria-haspopup", "menu");
        control.setAttribute("data-context-menu-trigger", "");
        if (better) {
          control.setAttribute("data-better-menu", "");
          control.addEventListener("keydown", (event) => {
            if (event.key === "Enter" || event.key === " ") event.stopPropagation();
          });
        }
        control.addEventListener("click", (event) => {
          event.preventDefault();
          event.stopPropagation();
          const rect = control.getBoundingClientRect();
          const point = { x: rect.left, y: rect.bottom };
          if (better) {
            openBetterMenu(row2, control, point);
          } else {
            const file = fileAt(row2);
            if (file) openFileMenu(file, point);
          }
        });
        entry = { element: control, release() {
          control.remove();
        } };
        inserted.set(row2, entry);
      }
      entry.element.toggleAttribute("data-flat-menu", !better && host === row2);
      const path = better ? row2.title : fileAt(row2)?.path;
      const name = path?.split(/[/\\]/).filter(Boolean).at(-1) ?? path;
      const label = localCopy().actions + ": " + name;
      if (entry.element.getAttribute("aria-label") !== label) entry.element.setAttribute("aria-label", label);
      if (entry.element.parentElement !== host) {
        if (row2.matches(rootSelector)) row2.after(entry.element);
        else if (!better && host === row2) row2.insertBefore(entry.element, row2.firstElementChild?.nextSibling ?? null);
        else host.append(entry.element);
      }
    }
    return {
      fileAt,
      fileHost,
      attachFileMenu,
      setNativeMenus(value) {
        nativeMenus = value;
      },
      dispose() {
        closeFallback();
        stopBetterMenu?.();
      }
    };
  }

  // src/client/conversation-scroll.ts
  var conversation = "[data-conversation-scroll]";
  var process = "[data-step-process-body]";
  var flow = "[data-chat-flow]";
  var row = "[data-chat-anchor-key]";
  var hostFollow = "[data-chat-following-tail]";
  var block = "p, li, pre, blockquote, h1, h2, h3, h4, h5, h6, table";
  var hidden = '[hidden], [aria-hidden="true"]';
  var chatChrome = "[data-composer-seat], [data-chat-turn-spacer]";
  var nativeTail = "data-dsh-mobile-native-tail";
  var tailSpace = "data-dsh-mobile-tail-space";
  var tailRoom = "--dsh-mobile-tail-room";
  var streamingReply = '[data-chat-flow-kind="assistant-step"]:not([data-chat-group-part="reasoning"]) div[data-streaming]';
  var prose = ":is(" + block + '):not([data-variant="think"] *)';
  var snappingPort = conversation + "[" + nativeTail + "]";
  var tailCSS = snappingPort + " {scroll-snap-type: y mandatory; overflow-anchor: none; overscroll-behavior-y: none; }" + conversation + ":is([" + nativeTail + "], [" + tailSpace + '])::after {content: ""; display: block; block-size: var(' + tailRoom + ", 0px); flex: none; scroll-snap-align: end; pointer-events: none; }";
  var structure = [conversation, process, flow, chatChrome].join(", ");
  var pixel = 1;
  var scrollKeys = /* @__PURE__ */ new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "]);
  var towardHistory = /* @__PURE__ */ new Set(["ArrowUp", "PageUp", "Home"]);
  function position(port) {
    const end = Math.max(0, port.scrollHeight - port.clientHeight);
    return { end, top: Math.max(0, Math.min(end, port.scrollTop)) };
  }
  function readingLandmark(port, owns) {
    const box = port.getBoundingClientRect();
    const outer = port.matches(process) ? port.closest(conversation)?.getBoundingClientRect() : void 0;
    const viewport = window.visualViewport;
    const screenTop = viewport?.offsetTop ?? 0;
    const top = Math.max(box.top, outer?.top ?? 0, screenTop);
    const bottom = Math.min(box.bottom, outer?.bottom ?? window.innerHeight, screenTop + (viewport?.height ?? window.innerHeight));
    function remember(owner2, item) {
      const bounds = item.getBoundingClientRect();
      const progress = item !== owner2 && bounds.height > 0 ? Math.max(0, Math.min(1, (top - bounds.top) / bounds.height)) : 0;
      return {
        row: owner2,
        key: owner2.dataset.chatAnchorKey,
        item,
        index: item === owner2 ? -1 : [...owner2.querySelectorAll(block)].indexOf(item),
        text: item === owner2 ? void 0 : item.textContent ?? void 0,
        offset: bounds.top - box.top + progress * bounds.height,
        progress
      };
    }
    let fallback;
    for (const dy of [20, 48, 4]) {
      if (top + dy >= bottom) continue;
      for (const x of [0.5, 0.25, 0.75]) {
        for (const hit of document.elementsFromPoint(box.left + box.width * x, top + dy)) {
          const owner2 = hit.closest(row);
          if (!owner2 || !owns(owner2) || owner2.closest(hidden)) continue;
          fallback ??= owner2;
          const item = owns(hit) ? hit.closest(block) : null;
          if (item && owner2.contains(item)) return remember(owner2, item);
        }
      }
    }
    return fallback && remember(fallback, fallback);
  }
  function locate(content, anchor, owns) {
    const owner2 = content.contains(anchor.row) && anchor.row.dataset.chatAnchorKey === anchor.key ? anchor.row : content.querySelector(`[data-chat-anchor-key="${CSS.escape(anchor.key)}"]`);
    if (!owner2 || !owns(owner2) || owner2.closest(hidden + ', [data-chat-motion="collapse"], [data-chat-motion="reveal"]')) return;
    if (anchor.index < 0) return owner2;
    const matchesText = (item) => item.tagName === anchor.item.tagName && item.textContent === anchor.text;
    if (owner2.contains(anchor.item) && matchesText(anchor.item)) return anchor.item;
    const items = [...owner2.querySelectorAll(block)];
    const previousIndex = items[anchor.index];
    if (previousIndex && matchesText(previousIndex)) return previousIndex;
    const matches = items.filter(matchesText);
    return matches.length === 1 ? matches[0] : previousIndex ?? owner2;
  }
  var ReplyRoom = class {
    constructor(view, onSettle) {
      this.view = view;
      this.onSettle = onSettle;
    }
    view;
    onSettle;
    reply;
    size = 0;
    width = 0;
    viewport = 0;
    room = 0;
    timer = 0;
    frame = 0;
    update(reply, end, previousEnd) {
      const viewport = this.view.clientHeight;
      const width = this.view.clientWidth;
      const size = reply?.offsetHeight ?? 0;
      const sameViewport = width === this.width && viewport === this.viewport;
      const comparable = this.reply === reply && sameViewport;
      const shrink = comparable ? this.size - size : 0;
      const changedSize = size !== this.size;
      this.reply = reply;
      this.size = size;
      this.width = width;
      this.viewport = viewport;
      if (!sameViewport || !comparable || !reply) {
        this.scheduleSettle();
        return false;
      }
      const needed = Math.max(0, previousEnd - end + this.room);
      const changed = this.setRoom(Math.min(Math.floor(viewport / 4), needed, Math.max(0, this.room + shrink)));
      if (!this.room || changed || changedSize) this.cancelSettle();
      this.scheduleSettle();
      return changed;
    }
    get active() {
      return this.room > 0;
    }
    hold() {
      this.reply = void 0;
      this.cancelSettle();
    }
    releaseBelow(gap) {
      this.hold();
      return this.setRoom(Math.max(0, this.room - Math.floor(gap)));
    }
    reset() {
      this.hold();
      this.setRoom(0);
    }
    scheduleSettle() {
      if (this.room && !this.timer && !this.frame) this.timer = window.setTimeout(this.settle, 200);
    }
    setRoom(room) {
      if (this.room === room) return false;
      this.room = room;
      if (room > 0) this.view.style.setProperty(tailRoom, room + "px");
      else this.view.style.removeProperty(tailRoom);
      this.view.toggleAttribute(tailSpace, room > 0);
      return true;
    }
    cancelSettle() {
      window.clearTimeout(this.timer);
      window.cancelAnimationFrame(this.frame);
      this.timer = this.frame = 0;
    }
    settle = () => {
      this.timer = 0;
      const room = this.room;
      let start;
      const tick = (time) => {
        start ??= time;
        const progress = Math.min(1, (time - start) / 180);
        this.frame = progress < 1 ? window.requestAnimationFrame(tick) : 0;
        if (this.setRoom(Math.round(room * (1 - progress)))) this.onSettle();
      };
      this.frame = window.requestAnimationFrame(tick);
    };
  };
  function mountConversationScroll(media) {
    const supportsSnap = typeof CSS !== "undefined" && CSS.supports("scroll-snap-type", "y mandatory");
    const ports = /* @__PURE__ */ new Map();
    const observed = /* @__PURE__ */ new Map();
    const contacts = /* @__PURE__ */ new Set();
    let dispose;
    function portFor(node) {
      const group = node.closest(process);
      const outer = node.closest(conversation);
      return group && ports.get(group) || outer && ports.get(outer) || void 0;
    }
    class Port {
      constructor(view, content, chrome) {
        this.view = view;
        this.content = content;
        this.chrome = chrome;
        this.last = position(view);
        this.pinned = this.atBottom(this.last) || this.hostFollows();
        if (supportsSnap && view.matches(conversation)) this.replyRoom = new ReplyRoom(view, () => this.layout());
      }
      view;
      content;
      chrome;
      last;
      pinned;
      anchor;
      frame = 0;
      inputTimer = 0;
      direction;
      touching = false;
      touchPan = false;
      dirty = false;
      replyRoom;
      atBottom({ top, end }) {
        return end - top <= pixel && (end > pixel || !this.view.matches(process));
      }
      hostFollows() {
        const owner2 = this.content.closest(hostFollow);
        return !!owner2 && !this.view.matches(process) && this.view.contains(owner2);
      }
      hostLanded() {
        if (this.touching || !this.hostFollows()) return;
        if ((this.direction === "up" || this.direction === "either") && this.movement(position(this.view)) <= pixel) return;
        this.clearInput();
        this.pinned = true;
      }
      owns = (node) => portFor(node) === this;
      sample(current) {
        this.last = current;
        this.anchor = !this.pinned && current.top > pixel ? readingLandmark(this.view, this.owns) : void 0;
      }
      observe(target) {
        observed.set(target, this);
        resize?.observe(target, { box: "border-box" });
      }
      unobserve(target) {
        resize?.unobserve(target);
        observed.delete(target);
      }
      start() {
        this.view.addEventListener("scroll", this.scroll, { capture: true, passive: true });
        this.sample(this.last);
        for (const target of [this.view, this.content, ...this.chrome]) this.observe(target);
      }
      updateChrome(next) {
        const previous = this.chrome;
        if (previous.length === next.length && previous.every((target, i) => target === next[i])) return;
        for (const target of previous) if (!next.includes(target)) this.unobserve(target);
        for (const target of next) if (!previous.includes(target)) this.observe(target);
        this.chrome = next;
        this.changed();
      }
      stop() {
        this.view.removeEventListener("scroll", this.scroll, true);
        this.releaseNativeTail();
        this.replyRoom?.reset();
        for (const target of [this.view, this.content, ...this.chrome]) this.unobserve(target);
        window.cancelAnimationFrame(this.frame);
        window.clearTimeout(this.inputTimer);
      }
      // Keep the last input direction through native momentum; it applies only to movement in this port.
      input(direction, touch = false) {
        this.clearInput();
        this.direction = direction;
        this.touchPan = touch;
        if (touch || direction !== "down") {
          this.replyRoom?.hold();
          this.releaseNativeTail();
        }
        this.inputTimer = window.setTimeout(() => {
          this.clearInput();
          this.layout();
        }, 160);
      }
      setTouching(touching) {
        this.touching = touching;
        if (touching) {
          this.replyRoom?.hold();
          this.releaseNativeTail();
        } else this.changed();
      }
      get gestureActive() {
        return this.touching || this.touchPan;
      }
      releaseNativeTail() {
        const snapped = this.view.hasAttribute(nativeTail);
        if (snapped) this.view.removeAttribute(nativeTail);
        return snapped;
      }
      syncNativeTail(current) {
        if (!this.replyRoom) return false;
        if (this.gestureActive) return this.releaseNativeTail();
        if (!this.pinned || this.direction === "up" || this.direction === "either") {
          const released = this.releaseNativeTail();
          const shrank = this.replyRoom.releaseBelow(current.end - current.top);
          return released || shrank;
        }
        const replies = this.content.querySelectorAll(streamingReply);
        let reply;
        for (let i = replies.length - 1; i >= 0; i--) {
          const node = replies.item(i);
          if (!node.closest(hidden) && node.querySelector(prose)) {
            reply = node;
            break;
          }
        }
        const resized = this.replyRoom.update(reply, current.end, this.last.end);
        const snap = !!reply || this.replyRoom.active;
        if (this.view.hasAttribute(nativeTail) === snap) return resized;
        this.view.toggleAttribute(nativeTail, snap);
        return true;
      }
      clearInput() {
        window.clearTimeout(this.inputTimer);
        this.inputTimer = 0;
        this.direction = void 0;
        this.touchPan = false;
      }
      changed() {
        this.dirty = true;
        if (!this.frame) this.frame = window.requestAnimationFrame(() => {
          this.frame = 0;
          this.layout();
          this.dirty = false;
        });
      }
      movement(current) {
        return current.top - Math.min(this.last.top, current.end);
      }
      readerMoved(current) {
        const delta = this.movement(current);
        return this.direction === "up" ? delta < -pixel : this.direction === "down" ? !this.pinned && delta > pixel : this.direction === "either" && Math.abs(delta) > pixel;
      }
      acceptMovement(current) {
        this.pinned = this.atBottom(current);
        if (this.pinned) this.clearInput();
        else if (this.direction) this.input(this.direction, this.touchPan);
        this.sample(this.syncNativeTail(current) ? position(this.view) : current);
      }
      yieldToHostFold(current) {
        if (this.view.matches(process) || !this.content.hasAttribute("data-input-fold")) return false;
        this.replyRoom?.hold();
        this.sample(this.releaseNativeTail() ? position(this.view) : current);
        return true;
      }
      scroll = (event) => {
        if (event.target !== this.view || !this.view.clientHeight || this.view.closest(hidden)) return;
        const current = position(this.view);
        const delta = this.movement(current);
        const reflow = this.dirty || current.end !== this.last.end;
        if (this.readerMoved(current)) {
          this.acceptMovement(current);
          return;
        }
        if (this.yieldToHostFold(current)) return;
        if (!this.touching && delta > pixel && this.atBottom(current)) {
          this.acceptMovement(current);
        } else if (this.gestureActive) {
          this.sample(current);
        } else if (this.pinned || reflow) {
          this.layout();
        } else if (Math.abs(delta) > pixel && !this.direction) {
          this.acceptMovement(current);
        }
      };
      layout() {
        if (!this.view.isConnected || !this.view.clientHeight || !this.content.isConnected || this.view.closest(hidden)) return;
        let current = position(this.view);
        if (this.readerMoved(current)) {
          this.acceptMovement(current);
          return;
        }
        if (this.yieldToHostFold(current)) return;
        if (this.gestureActive) {
          this.sample(current);
          return;
        }
        if (this.syncNativeTail(current)) current = position(this.view);
        if (this.view.hasAttribute(nativeTail)) {
          this.sample(current);
          return;
        }
        if (this.direction && !this.pinned && !this.dirty && current.end === this.last.end) return;
        let target = current.top;
        if (this.pinned) target = current.end;
        else if (this.anchor) {
          const item = locate(this.content, this.anchor, this.owns);
          if (item) {
            const bounds = item.getBoundingClientRect();
            const offset = bounds.top - this.view.getBoundingClientRect().top + this.anchor.progress * bounds.height;
            const desired = current.top + offset - this.anchor.offset;
            if (Math.abs(this.movement(current)) <= pixel || this.dirty || Math.abs(desired - this.last.top) > pixel) target = desired;
          }
        }
        if (Math.abs(current.top - Math.max(0, Math.min(current.end, target))) > pixel) {
          this.view.scrollTo({ top: target, behavior: "instant" });
        }
        this.sample(position(this.view));
      }
    }
    const resize = typeof ResizeObserver === "undefined" ? void 0 : new ResizeObserver((entries) => {
      const affected = new Set(entries.map(({ target }) => observed.get(target)));
      for (const port of ports.values()) if (affected.has(port)) port.layout();
    });
    function reconcile() {
      const live = /* @__PURE__ */ new Set();
      const started = [];
      function bind(view, content, ...extra) {
        live.add(view);
        const previous = ports.get(view);
        if (previous?.content === content) {
          previous.updateChrome(extra);
          return;
        }
        previous?.stop();
        const port = new Port(view, content, extra);
        if (contacts.has(view)) port.setTouching(true);
        ports.set(view, port);
        started.push(port);
      }
      for (const view of document.querySelectorAll(conversation)) {
        if (view.closest(hidden) && !ports.has(view)) continue;
        const content = [...view.querySelectorAll(flow)].find((node) => !node.closest(process));
        if (!content) continue;
        bind(view, content, ...view.querySelectorAll(chatChrome));
        for (const body of content.querySelectorAll(process)) {
          if (body.closest("[data-group-expanded-mode]") || body.closest(hidden) && !ports.has(body)) continue;
          const inner = body.querySelector("[data-step-process-content]");
          if (inner) bind(body, inner);
        }
      }
      for (const [view, port] of ports) if (!live.has(view)) {
        port.stop();
        ports.delete(view);
      }
      for (const port of started) port.start();
    }
    function enable() {
      const style = document.createElement("style");
      style.textContent = tailCSS;
      document.head.append(style);
      const observer = new MutationObserver((records) => {
        let scan = false;
        for (const { target, type, addedNodes, removedNodes, attributeName } of records) {
          const node = isElement(target) ? target : target.parentElement;
          if (!node) continue;
          const inner = portFor(node);
          if (attributeName === "data-chat-following-tail" && node.matches(hostFollow)) inner?.hostLanded();
          inner?.changed();
          const outer = node.closest(conversation);
          if (outer && inner?.view !== outer) ports.get(outer)?.changed();
          if (type === "childList") {
            for (const child of [...addedNodes, ...removedNodes]) {
              if (isElement(child) && (child.matches(structure) || child.querySelector(structure))) scan = true;
            }
          } else if (attributeName === "data-group-expanded-mode" || (attributeName === "hidden" || attributeName === "aria-hidden") && (node.matches(structure) || node.querySelector(structure))) scan = true;
        }
        if (scan) reconcile();
      });
      observer.observe(document.documentElement, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true,
        attributeFilter: ["hidden", "aria-hidden", "aria-expanded", "data-group-expanded-mode", "data-chat-following-tail", "data-input-fold", "data-streaming"]
      });
      function onInput(node, direction) {
        if (!isElement(node)) return;
        const port = portFor(node);
        port?.input(direction);
        const outer = node.closest(conversation);
        if (outer && outer !== port?.view) ports.get(outer)?.input(direction);
      }
      let start;
      const releaseContacts = () => {
        for (const view of contacts) ports.get(view)?.setTouching(false);
        contacts.clear();
      };
      const touchStart = (event) => {
        start = event.touches.length === 1 ? event.touches[0] : void 0;
        if (!start) return;
        releaseContacts();
        if (!isElement(event.target)) return;
        const port = portFor(event.target);
        const outer = event.target.closest(conversation);
        if (port) contacts.add(port.view);
        if (outer && ports.has(outer)) contacts.add(outer);
        for (const view of contacts) ports.get(view)?.setTouching(true);
      };
      const touchEnd = (event) => {
        start = void 0;
        if (!event.touches.length) releaseContacts();
      };
      const touchMove = (event) => {
        if (!start || event.touches.length !== 1) return;
        const touch = event.touches[0];
        const dy = touch.clientY - start.clientY;
        if (Math.abs(dy) > Math.max(4, Math.abs(touch.clientX - start.clientX))) {
          const direction = dy > 0 ? "up" : "down";
          for (const view of contacts) ports.get(view)?.input(direction, true);
          start = touch;
        }
      };
      const wheel = (event) => {
        if (event.deltaY && !event.ctrlKey) onInput(event.target, event.deltaY < 0 ? "up" : "down");
      };
      const key = (event) => {
        if (scrollKeys.has(event.key) && !event.defaultPrevented && isElement(event.target) && !event.target.closest("input, textarea, select, button, [contenteditable]")) {
          onInput(event.target, towardHistory.has(event.key) || event.key === " " && event.shiftKey ? "up" : "down");
        }
      };
      const navigate = (event) => {
        if (isElement(event.target) && event.target.closest("nav button[data-index]")) onInput(event.target, "either");
      };
      const listeners = new AbortController();
      const options = { capture: true, passive: true, signal: listeners.signal };
      document.addEventListener("touchstart", touchStart, options);
      document.addEventListener("touchmove", touchMove, options);
      document.addEventListener("touchend", touchEnd, options);
      document.addEventListener("touchcancel", touchEnd, options);
      document.addEventListener("wheel", wheel, options);
      document.addEventListener("keydown", key, options);
      document.addEventListener("click", navigate, options);
      document.addEventListener("beforematch", (event) => onInput(event.target, "either"), options);
      reconcile();
      return () => {
        observer.disconnect();
        listeners.abort();
        for (const port of ports.values()) port.stop();
        ports.clear();
        contacts.clear();
        style.remove();
      };
    }
    const sync = () => {
      if (media.matches || navigator.maxTouchPoints > 0) dispose ??= enable();
      else {
        dispose?.();
        dispose = void 0;
      }
    };
    media.addEventListener("change", sync);
    sync();
    return () => {
      media.removeEventListener("change", sync);
      dispose?.();
    };
  }

  // src/client/host/terminal.ts
  function terminalView({ sidebarRight, webTerminals }, terminal) {
    if (!visible(terminal) || !terminal.querySelector(".xterm")) return;
    const target = sidebarRight.focusedTarget(terminal);
    if (!target?.tabId) return;
    const tab = sidebarRight.tabsIn(target.sessionId).find((entry) => entry.id === target.tabId);
    if (tab?.kind !== "terminal") return;
    const nav = target.occurrence?.navigation.getSnapshot();
    const address = nav?.address ?? tab.contentId;
    const id = webTerminals.boundTerminal?.(target.sessionId, address) ?? nav?.params?.terminalId;
    return webTerminals.view(target.sessionId, target.tabId, address, id, nav?.params?.shellPath);
  }

  // src/client/terminal/keys.ts
  var shiftKeys = Object.fromEntries(Array.from("1234567890-=[]\\;'`,./", (key, i) => [key, '!@#$%^&*()_+{}|:"~<>?'[i]]));
  var controlKeys = {
    " ": 0,
    "@": 0,
    "2": 0,
    "[": 27,
    "3": 27,
    "\\": 28,
    "4": 28,
    "]": 29,
    "5": 29,
    "^": 30,
    "6": 30,
    "_": 31,
    "/": 31,
    "7": 31,
    "?": 127,
    "8": 127
  };
  var cursorKeys = { ArrowUp: "A", ArrowDown: "B", ArrowRight: "C", ArrowLeft: "D", Home: "H", End: "F" };
  var fnKeys = { F1: "P", F2: "Q", F3: "R", F4: "S" };
  var editKeys = {
    Insert: 2,
    Delete: 3,
    PageUp: 5,
    PageDown: 6,
    F5: 15,
    F6: 17,
    F7: 18,
    F8: 19,
    F9: 20,
    F10: 21,
    F11: 23,
    F12: 24
  };
  var shifted = (key) => shiftKeys[key] ?? key.toUpperCase();
  function terminalBytes(key, modifiers) {
    const esc = "\x1B";
    const shift = (modifiers & 1) !== 0;
    const alt = (modifiers & 2) !== 0;
    const ctrl = (modifiers & 4) !== 0;
    const prefix = alt ? esc : "";
    if (Object.hasOwn(cursorKeys, key)) return esc + "[" + (modifiers ? "1;" + (modifiers + 1) : "") + cursorKeys[key];
    if (Object.hasOwn(fnKeys, key)) return esc + (modifiers ? "[1;" + (modifiers + 1) : "O") + fnKeys[key];
    if (Object.hasOwn(editKeys, key)) return esc + "[" + editKeys[key] + (modifiers ? ";" + (modifiers + 1) : "") + "~";
    if (key === "Backspace") return prefix + (ctrl ? "\b" : "\x7F");
    if (key === "Enter" || key === "Escape" || key === "Tab") {
      if (ctrl) return null;
      return prefix + (key === "Enter" ? "\r" : key === "Escape" ? esc : shift ? esc + "[Z" : "	");
    }
    if (!/^[\x20-\x7e]$/.test(key)) return null;
    let value = shift ? shifted(key) : key;
    if (ctrl) {
      const code = /^[a-z]$/i.test(value) ? value.toUpperCase().charCodeAt(0) - 64 : controlKeys[value] ?? controlKeys[key];
      if (code === void 0) return null;
      value = String.fromCharCode(code);
    }
    return prefix + value;
  }

  // src/client/terminal/panel.ts
  var modifierSpecs = [[4, "Ctrl"], [2, "Alt"], [1, "Shift"]];
  function attachTerminal(terminal, model, inserted, viewOf) {
    const entry = inserted.get(terminal);
    if (entry?.model === model) {
      if (entry.element.parentNode !== terminal) terminal.append(entry.element);
      return;
    }
    entry?.release();
    const copy = localCopy();
    const cn = copy === zh;
    const form = document.createElement("form");
    form.setAttribute(mark, "terminal");
    const row2 = (attr) => {
      const node = document.createElement("div");
      node.setAttribute(attr, "");
      return node;
    };
    const line = row2("data-terminal-input-row");
    const input = document.createElement("textarea");
    input.rows = 2;
    input.autocomplete = "off";
    input.autocapitalize = "off";
    input.setAttribute("autocorrect", "off");
    input.spellcheck = false;
    input.enterKeyHint = "enter";
    input.placeholder = copy.input;
    input.setAttribute("aria-label", copy.input);
    const enter = button(copy.send);
    enter.type = "submit";
    line.append(input, enter);
    const quick = row2("data-terminal-quick");
    quick.setAttribute("role", "group");
    quick.setAttribute("aria-label", cn ? "\u7EC8\u7AEF\u4FEE\u9970\u952E\u4E0E\u5FEB\u6377\u952E" : "Terminal modifiers and shortcuts");
    const panel = row2("data-terminal-extra");
    panel.hidden = true;
    const tabs = row2("data-terminal-tabs");
    tabs.setAttribute("role", "group");
    tabs.setAttribute("aria-label", cn ? "\u5FEB\u6377\u952E\u5206\u7EC4" : "Shortcut groups");
    const groups = [];
    const status = row2("data-terminal-mod-status");
    status.setAttribute("role", "status");
    status.hidden = true;
    const gated = [input, enter];
    const modifierButtons = /* @__PURE__ */ new Map();
    const letters = /* @__PURE__ */ new Map();
    let modifiers = 0, locked = false, composing = false;
    let message = "";
    const ready = () => !composing && viewOf(terminal) === model && model.state.getSnapshot().writable;
    const send = (text) => {
      if (!ready()) return false;
      model.write(text, true);
      return true;
    };
    const keepInput = (event) => {
      if (document.activeElement === input) event.preventDefault();
    };
    const action = (label, use, { name, writable = true } = {}) => {
      const key = button(label);
      if (name) key.setAttribute("aria-label", name);
      key.addEventListener("pointerdown", keepInput);
      key.addEventListener("click", use);
      if (writable) gated.push(key);
      return key;
    };
    const dialog = document.createElement("dialog");
    dialog.setAttribute("data-terminal-input-dialog", "");
    dialog.setAttribute("aria-label", copy.input);
    const header = document.createElement("header");
    const title = document.createElement("h2");
    title.textContent = copy.input;
    const editorBody = row2("data-terminal-input-editor");
    const editorFooter = document.createElement("footer");
    const icon = (control, paths) => {
      const ns = "http://www.w3.org/2000/svg";
      const svg = document.createElementNS(ns, "svg");
      for (const [key, value] of Object.entries({
        width: "18",
        height: "18",
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "1.7",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        "aria-hidden": "true"
      })) svg.setAttribute(key, value);
      const path = document.createElementNS(ns, "path");
      path.setAttribute("d", paths);
      svg.append(path);
      control.append(svg);
    };
    const selection = () => [input.selectionStart, input.selectionEnd, input.selectionDirection];
    const restoreEditor = (focus = true) => {
      if (!dialog.open && input.parentNode === line) return;
      const cursor = selection();
      if (dialog.open) dialog.close();
      line.prepend(input);
      input.setSelectionRange(...cursor);
      zoom.setAttribute("aria-expanded", "false");
      if (focus && form.isConnected) zoom.focus({ preventScroll: true });
      syncRoom();
    };
    const closeEditor = action("", () => restoreEditor(), { name: cn ? "\u5173\u95ED\u7EC8\u7AEF\u8F93\u5165\u6846" : "Close terminal editor", writable: false });
    closeEditor.setAttribute("data-terminal-input-close", "");
    icon(closeEditor, "M6 6l12 12M18 6 6 18");
    header.append(title, closeEditor);
    const saveEditor = action(cn ? "\u4FDD\u5B58" : "Save", () => {
      if (!composing) restoreEditor();
    }, { writable: false });
    editorFooter.append(saveEditor);
    dialog.append(header, editorBody, editorFooter);
    const zoom = action("", () => {
      if (dialog.open) return;
      const cursor = selection();
      editorBody.append(input);
      syncEditorViewport(dialog);
      try {
        dialog.showModal();
      } catch {
        restoreEditor(false);
        return;
      }
      zoom.setAttribute("aria-expanded", "true");
      input.focus({ preventScroll: true });
      input.setSelectionRange(...cursor);
    }, { name: cn ? "\u653E\u5927\u7EC8\u7AEF\u8F93\u5165\u6846" : "Enlarge terminal input", writable: false });
    zoom.setAttribute("data-terminal-input-zoom", "");
    zoom.setAttribute("aria-haspopup", "dialog");
    zoom.setAttribute("aria-expanded", "false");
    icon(zoom, "M14 4h6v6m0-6-7 7M10 20H4v-6m0 6 7-7");
    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      restoreEditor();
    });
    dialog.addEventListener("close", () => {
      if (!dialog.open) restoreEditor();
    });
    line.insertBefore(zoom, enter);
    const outputDialog = document.createElement("dialog");
    const outputTitle = cn ? "\u590D\u5236\u7EC8\u7AEF\u5C4F\u5E55" : "Copy terminal screen";
    outputDialog.setAttribute("data-terminal-copy-dialog", "");
    outputDialog.setAttribute("aria-label", outputTitle);
    const outputHead = document.createElement("header");
    const outputHeading = document.createElement("h2");
    outputHeading.textContent = outputTitle;
    const outputBody = row2("data-terminal-copy-body");
    const output = document.createElement("textarea");
    output.readOnly = true;
    output.inputMode = "none";
    output.spellcheck = false;
    output.wrap = "off";
    output.setAttribute("aria-label", cn ? "\u7EC8\u7AEF\u5C4F\u5E55\u6587\u672C" : "Terminal screen text");
    outputBody.append(output);
    const outputFooter = document.createElement("footer");
    const copyStatus = row2("data-terminal-copy-status");
    copyStatus.setAttribute("role", "status");
    let outputGeneration = 0;
    const closeOutput = () => {
      if (!outputDialog.open) return;
      outputDialog.close();
      clearOutput();
      if (form.isConnected) copyButton.focus({ preventScroll: true });
    };
    function clearOutput() {
      if (outputDialog.open) return;
      outputGeneration++;
      output.value = "";
      copyStatus.textContent = "";
      copyButton.setAttribute("aria-expanded", "false");
    }
    const closeCopy = action("", closeOutput, { name: cn ? "\u5173\u95ED\u590D\u5236\u7A97\u53E3" : "Close copy dialog", writable: false });
    closeCopy.setAttribute("data-terminal-input-close", "");
    icon(closeCopy, "M6 6l12 12M18 6 6 18");
    outputHead.append(outputHeading, closeCopy);
    const copyOutput = async (all) => {
      const start = all ? 0 : output.selectionStart;
      const end = all ? output.value.length : output.selectionEnd;
      if (start === end) {
        copyStatus.textContent = cn ? "\u5148\u5728\u6587\u672C\u4E2D\u9009\u62E9\u8981\u590D\u5236\u7684\u5185\u5BB9\u3002" : "Select text to copy first.";
        return;
      }
      const generation = outputGeneration;
      const activateSelection = () => {
        output.focus({ preventScroll: true });
        output.setSelectionRange(start, end);
      };
      let copied = false;
      if (typeof navigator.clipboard?.writeText === "function") {
        try {
          await navigator.clipboard.writeText(output.value.slice(start, end));
          copied = true;
        } catch {
        }
      } else {
        activateSelection();
        try {
          copied = document.execCommand?.("copy") === true;
        } catch {
        }
      }
      if (!outputDialog.open || generation !== outputGeneration) return;
      if (!copied) activateSelection();
      copyStatus.textContent = copied ? cn ? "\u5DF2\u590D\u5236" : "Copied" : cn ? "\u6587\u672C\u5DF2\u9009\u4E2D\uFF0C\u8BF7\u4F7F\u7528\u7CFB\u7EDF\u83DC\u5355\u4E2D\u7684\u300C\u590D\u5236\u300D\u3002" : "Text selected. Tap Copy in the system selection menu.";
    };
    const selectedOutput = action(cn ? "\u590D\u5236\u6240\u9009" : "Copy selected", () => void copyOutput(false), { writable: false });
    const fullOutput = action(cn ? "\u590D\u5236\u5C4F\u5E55" : "Copy screen", () => void copyOutput(true), { writable: false });
    for (const control of [selectedOutput, fullOutput]) control.addEventListener("pointerdown", (event) => {
      if (document.activeElement === output) event.preventDefault();
    });
    outputFooter.append(selectedOutput, fullOutput, copyStatus);
    outputDialog.append(outputHead, outputBody, outputFooter);
    const copyButton = action("", () => {
      if (outputDialog.open || viewOf(terminal) !== model) return;
      const rows = terminal.querySelector(".xterm .xterm-rows");
      if (!rows) return;
      const lines = Array.from(rows.children, (line2) => (line2.textContent ?? "").trimEnd());
      while (lines.at(-1) === "") lines.pop();
      output.value = lines.join("\n");
      selectedOutput.disabled = fullOutput.disabled = !output.value;
      copyStatus.textContent = output.value ? "" : cn ? "\u6B64\u5C4F\u5E55\u6CA1\u6709\u6587\u672C\u3002" : "No text on this screen.";
      syncEditorViewport(outputDialog);
      try {
        outputDialog.showModal();
      } catch {
        clearOutput();
        return;
      }
      copyButton.setAttribute("aria-expanded", "true");
      closeCopy.focus({ preventScroll: true });
    }, { name: outputTitle, writable: false });
    copyButton.setAttribute("data-terminal-copy", "");
    copyButton.setAttribute("aria-haspopup", "dialog");
    copyButton.setAttribute("aria-expanded", "false");
    icon(copyButton, "M8 8h11v12H8zM16 8V4H4v12h4");
    output.addEventListener("keydown", (event) => event.stopPropagation());
    outputDialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      closeOutput();
    });
    outputDialog.addEventListener("close", clearOutput);
    line.insertBefore(copyButton, enter);
    const paintModifiers = () => {
      for (const [bit, key] of modifierButtons) key.setAttribute("aria-pressed", String(Boolean(modifiers & bit)));
      lock.setAttribute("aria-pressed", String(locked));
      for (const [key, control] of letters) control.textContent = modifiers & 1 ? shifted(key) : key;
      const active = modifierSpecs.filter(([bit]) => modifiers & bit).map(([, label]) => label).join(" + ");
      const suffix = locked ? cn ? " \xB7 \u5DF2\u9501\u5B9A" : " \xB7 locked" : cn ? " \xB7 \u4E0B\u4E00\u4E2A\u952E" : " \xB7 next key";
      status.textContent = message || (active ? active + suffix : "");
      status.hidden = !status.textContent;
    };
    const clearAfterKey = () => {
      if (!locked) modifiers = 0;
      message = "";
      paintModifiers();
    };
    const unsupported = () => {
      message = cn ? "\u7EC8\u7AEF\u4E0D\u8BC6\u522B\u8FD9\u4E2A\u7EC4\u5408\u952E" : "This combination has no standard terminal encoding";
      paintModifiers();
    };
    const pressKey = (key, bits = modifiers) => {
      if (!ready()) return false;
      const bytes = terminalBytes(key, bits);
      if (bytes === null) {
        unsupported();
        return false;
      }
      if (!send(bytes)) return false;
      clearAfterKey();
      return true;
    };
    for (const [bit, label] of modifierSpecs) {
      const key = action(label, () => {
        modifiers ^= bit;
        message = "";
        paintModifiers();
      });
      modifierButtons.set(bit, key);
      quick.append(key);
    }
    quick.append(
      action("Esc", () => pressKey("Escape")),
      action("Tab", () => pressKey("Tab")),
      action("Ctrl+C", () => pressKey("c", 4))
    );
    const moreLabel = cn ? "\u66F4\u591A\u7EC8\u7AEF\u6309\u952E" : "More terminal keys";
    const more = action("\u2328\uFE0E", () => {
      panel.hidden = !panel.hidden;
      more.setAttribute("aria-expanded", String(!panel.hidden));
    }, { name: moreLabel, writable: false });
    more.setAttribute("aria-expanded", "false");
    panel.setAttribute("role", "group");
    panel.setAttribute("aria-label", moreLabel);
    quick.append(more);
    const lock = action(cn ? "\u9501\u5B9A" : "Lock", () => {
      locked = !locked;
      message = "";
      paintModifiers();
    }, { name: cn ? "\u9501\u5B9A\u4FEE\u9970\u952E" : "Lock modifiers" });
    function addGroup(id, label, specs = []) {
      const group = row2("data-terminal-key-group");
      group.setAttribute("data-terminal-key-group", id);
      group.setAttribute("role", "group");
      group.setAttribute("aria-label", label);
      const tab = action(label, () => {
        for (const [b, g] of groups) {
          g.hidden = g !== group;
          b.setAttribute("aria-pressed", String(g === group));
        }
      }, { writable: false });
      group.hidden = groups.length !== 0;
      tab.setAttribute("aria-pressed", String(!group.hidden));
      groups.push([tab, group]);
      tabs.append(tab);
      for (const [key, caption = key, name] of specs) group.append(action(caption, () => pressKey(key), { name }));
      return group;
    }
    const english = addGroup("letters", cn ? "\u82F1\u6587" : "English");
    for (const keys of ["1234567890", "qwertyuiop", "asdfghjkl", "zxcvbnm"]) {
      const keyRow = row2("data-terminal-key-row");
      for (const key of keys) {
        const control = action(key, () => pressKey(key));
        letters.set(key, control);
        keyRow.append(control);
      }
      english.append(keyRow);
    }
    addGroup("nav", cn ? "\u5BFC\u822A" : "Nav", [
      ["ArrowLeft", "\u2190", cn ? "\u5DE6\u65B9\u5411\u952E" : "Left arrow"],
      ["ArrowUp", "\u2191", cn ? "\u4E0A\u65B9\u5411\u952E" : "Up arrow"],
      ["ArrowDown", "\u2193", cn ? "\u4E0B\u65B9\u5411\u952E" : "Down arrow"],
      ["ArrowRight", "\u2192", cn ? "\u53F3\u65B9\u5411\u952E" : "Right arrow"],
      ["Home"],
      ["End"],
      ["PageUp", "PgUp"],
      ["PageDown", "PgDn"],
      ["Insert", "Ins"],
      ["Delete", "Del"],
      ["Backspace", "\u232B", cn ? "\u9000\u683C" : "Backspace"],
      ["Enter", "\u21B5", cn ? "\u7EC8\u7AEF\u56DE\u8F66" : "Terminal Enter"]
    ]);
    addGroup("fn", "F1\u2013F12", Array.from({ length: 12 }, (_, i) => ["F" + (i + 1)]));
    addGroup("symbols", cn ? "\u7B26\u53F7" : "Symbols", Array.from("`~-_=+[]{}\\|;:'\",.<>/?@#$%^&*()! ").map((key) => key === " " ? [key, "\u2423", cn ? "\u7A7A\u683C" : "Space"] : [key]));
    tabs.append(lock);
    panel.append(tabs, ...groups.map(([, group]) => group));
    form.append(line, quick, status, panel, dialog, outputDialog);
    input.addEventListener("compositionstart", () => {
      composing = true;
    });
    input.addEventListener("compositionend", () => {
      composing = false;
    });
    input.addEventListener("keydown", (event) => event.stopPropagation());
    enter.addEventListener("pointerdown", keepInput);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (dialog.open || outputDialog.open || !ready()) return;
      const draft = input.value.replace(/[\x00-\x08\x0b-\x1f\x7f-\x9f]/g, "");
      let pasted = false;
      const native = terminal.querySelector(".xterm-helper-textarea");
      if (draft.includes("\n") && native && typeof DataTransfer === "function" && typeof ClipboardEvent === "function") {
        try {
          const transfer = new DataTransfer();
          transfer.setData("text/plain", draft);
          const paste = new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData: transfer });
          if (paste.clipboardData) {
            const completed = (event2) => {
              if (event2 === paste) pasted = event2.cancelBubble || event2.defaultPrevented;
            };
            native.addEventListener("paste", completed);
            try {
              native.dispatchEvent(paste);
            } finally {
              native.removeEventListener("paste", completed);
            }
          }
        } catch {
        }
      }
      if (send((pasted ? "" : draft.replaceAll("\n", "\r")) + "\r")) input.value = "";
    });
    let disabledState;
    const stateChanged = () => {
      const disabled = !model.state.getSnapshot().writable;
      if (disabled === disabledState) return;
      disabledState = disabled;
      for (const field of gated) field.disabled = disabled;
      if (disabled) {
        modifiers = 0;
        locked = false;
        message = "";
      }
      paintModifiers();
    };
    const viewport = window.visualViewport;
    const syncEditorViewport = (surface) => {
      const width = viewport?.width || window.innerWidth;
      const height = viewport?.height || window.innerHeight;
      for (const [name, value] of Object.entries({
        width,
        height,
        x: (viewport?.offsetLeft ?? 0) + width / 2,
        y: (viewport?.offsetTop ?? 0) + height / 2
      })) surface.style.setProperty("--dsh-editor-" + name, value + "px");
    };
    const clearRoom = () => {
      form.removeAttribute("data-mobile-keyboard");
      terminal.style.removeProperty("--dsh-mobile-terminal-room");
    };
    const syncRoom = () => {
      if (dialog.open) syncEditorViewport(dialog);
      if (outputDialog.open) syncEditorViewport(outputDialog);
      if (!viewport || viewport.scale !== 1 || !form.contains(document.activeElement) || window.innerHeight - viewport.height - viewport.offsetTop < 80) return clearRoom();
      const room = viewport.height + viewport.offsetTop - terminal.getBoundingClientRect().top;
      terminal.style.setProperty("--dsh-mobile-terminal-room", Math.max(0, room) + "px");
      form.setAttribute("data-mobile-keyboard", "");
    };
    window.addEventListener("resize", syncRoom);
    viewport?.addEventListener("resize", syncRoom);
    viewport?.addEventListener("scroll", syncRoom);
    form.addEventListener("focusin", syncRoom);
    form.addEventListener("focusout", () => queueMicrotask(syncRoom));
    const unsub = model.state.subscribe(stateChanged);
    stateChanged();
    terminal.append(form);
    inserted.set(terminal, { model, element: form, release() {
      unsub();
      window.removeEventListener("resize", syncRoom);
      if (dialog.open) restoreEditor(false);
      if (outputDialog.open) outputDialog.close();
      clearOutput();
      viewport?.removeEventListener("resize", syncRoom);
      viewport?.removeEventListener("scroll", syncRoom);
      form.remove();
      clearRoom();
    } });
  }

  // src/client/runtime.ts
  function mount(ctx) {
    const inserted = /* @__PURE__ */ new Map();
    const files = createFileMenus(ctx.sidebarRight, inserted);
    const viewOf = (terminal) => terminalView(ctx, terminal);
    const media = window.matchMedia(query);
    const mobile = () => media.matches || navigator.maxTouchPoints > 0;
    const stopConversationScroll = mountConversationScroll(window.matchMedia("(any-pointer: coarse)"));
    let frame = null;
    let dead = false;
    const style = document.createElement("style");
    style.setAttribute(mark, "style");
    style.textContent = css;
    function reconcile() {
      if (dead) return;
      const wanted = /* @__PURE__ */ new Set();
      if (mobile()) {
        if (!style.isConnected) document.head.append(style);
        for (const scope of document.querySelectorAll(owner)) {
          for (const row2 of scope.querySelectorAll(entrySelector + ", " + rootSelector)) {
            if (!files.fileAt(row2)) continue;
            const host = files.fileHost(row2);
            if (!host) continue;
            if (Array.from(host.querySelectorAll('button[data-context-menu-trigger][aria-haspopup="menu"]:not([' + mark + "])")).some((control) => !control.closest(entrySelector) || control.closest(entrySelector) === row2)) continue;
            wanted.add(row2);
            files.attachFileMenu(row2, host, false);
          }
          for (const terminal of scope.querySelectorAll("[data-sidebar-terminal]")) {
            const model = viewOf(terminal);
            if (!model) continue;
            wanted.add(terminal);
            attachTerminal(terminal, model, inserted, viewOf);
          }
        }
        for (const row2 of document.querySelectorAll(betterFiles + " " + betterRow)) {
          if (!isBetterRow(row2) || !visible(row2)) continue;
          wanted.add(row2);
          files.attachFileMenu(row2, row2, true);
        }
      } else style.remove();
      for (const [anchor, entry] of inserted) if (!wanted.has(anchor)) {
        entry.release();
        inserted.delete(anchor);
      }
    }
    function schedule() {
      if (!dead && frame === null) frame = window.requestAnimationFrame(() => {
        frame = null;
        reconcile();
      });
    }
    const observer = new MutationObserver((records) => {
      if (records.some((record) => {
        const target = record.target;
        if (!isElement(target) || target.closest("[" + mark + "]")) return false;
        if (record.type === "attributes") return target === document.documentElement || inSidebar(target) || Boolean(target.closest(betterFiles) || target.querySelector(owner + ", " + betterFiles));
        if (inSidebar(target) || target.closest(betterFiles)) return [...record.addedNodes, ...record.removedNodes].some((n) => isElement(n) && !target.closest(".xterm") && (n.matches(".xterm") || !n.closest(".xterm")) && (!n.hasAttribute(mark) || !n.isConnected));
        return [...record.addedNodes, ...record.removedNodes].some((n) => isElement(n) && (n.matches(owner + ", " + betterFiles) || n.querySelector(owner + ", " + betterFiles)));
      })) schedule();
    });
    observer.observe(document.documentElement, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["hidden", "aria-hidden", "aria-selected", "lang", "data-sidebar-right-open", "data-files-path", "data-sidebar-surface", "title"]
    });
    const menuFiber = ctx.inject(["contextMenus"], (scope) => {
      scope.effect(() => {
        files.setNativeMenus(scope.contextMenus);
        return () => {
          files.setNativeMenus(void 0);
        };
      });
    });
    media.addEventListener("change", schedule);
    reconcile();
    return () => {
      dead = true;
      observer.disconnect();
      menuFiber?.dispose();
      files.dispose();
      media.removeEventListener("change", schedule);
      if (frame !== null) window.cancelAnimationFrame(frame);
      stopConversationScroll();
      for (const entry of inserted.values()) entry.release();
      inserted.clear();
      style.remove();
    };
  }

  // src/client/index.ts
  window.__ModuleLoader__.load({
    id: "dsh-mobile-enhancements",
    factory() {
      return {
        inject: ["sidebarRight", "webTerminals"],
        apply(ctx) {
          ctx.effect(() => mount(ctx), "dsh-mobile-enhancements");
        }
      };
    }
  });
})();
//# sourceMappingURL=client.js.map
