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
  var isBetterRow = (row) => row.matches(betterRow) && row.closest(betterFiles) && !row.querySelector('input, textarea, [contenteditable="true"]') && [...row.classList].some((name) => name === "explorerRow" || name.endsWith("_explorerRow"));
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
    function showFallback(target, anchor2, primary, point) {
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
            if (fallback?.anchor === anchor2) closeFallback(true);
            return;
          } catch {
          }
        }
        if (fallback?.anchor !== anchor2) return;
        const field = document.createElement("input");
        field.readOnly = true;
        field.value = path;
        field.setAttribute("aria-label", copy.copy);
        menu.replaceChildren(field);
        field.focus();
        field.select();
      });
      const outside = (event) => {
        if (event.target instanceof Node && !menu.contains(event.target) && !anchor2.contains(event.target)) closeFallback();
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
      fallback = { anchor: anchor2, release() {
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
    function fileAt(anchor2) {
      if (!visible(anchor2) || !inSidebar(anchor2)) return;
      const kind = anchor2.getAttribute("data-files-entry") ?? "directory";
      if (kind !== "file" && kind !== "directory") return;
      const path = anchor2.getAttribute("data-files-path") || anchor2.title;
      if (!path) return;
      const primary = anchor2.matches(entrySelector) ? anchor2.querySelector(":scope > button:first-child, :scope > div:first-child > button:first-child") : anchor2.parentElement?.querySelector("[data-files-reload]") ?? null;
      return { anchor: anchor2, kind, path, primary };
    }
    function openFileMenu(file, point) {
      const target = sidebarRight.focusedTarget(file.anchor);
      if (!target) return;
      const value = file.kind === "directory" ? { sessionId: target.sessionId, path: file.path } : { sessionId: target.sessionId, paneId: target.paneId, path: file.path };
      const menuTarget = { kind: file.kind, value };
      const kinds = nativeMenus?.registeredKinds?.getSnapshot();
      if (nativeMenus && (!kinds || kinds.includes(file.kind))) {
        closeFallback();
        nativeMenus.open(menuTarget, point);
      } else showFallback(menuTarget, file.anchor, file.primary, point);
    }
    function fileHost(row) {
      if (row.matches(rootSelector)) return row.parentElement;
      const first = row.firstElementChild;
      return first instanceof HTMLDivElement ? first : row;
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
        const anchor2 = control.getBoundingClientRect();
        const ox = popup.left - (Number.isNaN(lastLeft) ? 0 : lastLeft);
        const oy = popup.top - (Number.isNaN(lastTop) ? 0 : lastTop);
        const clamp = (value, min, max) => Math.max(min, Math.min(value, max));
        const above = anchor2.top - oy - gap - popup.height;
        const below = anchor2.bottom - oy + gap;
        const top = below + popup.height <= vy + height - gap ? below : above;
        set("left", Math.round(clamp(anchor2.right - ox - popup.width, vx + gap, vx + width - gap - popup.width)) + "px");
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
    function openBetterMenu(row, control, point) {
      if (!visible(row) || !isBetterRow(row)) return;
      stopBetterMenu?.();
      const previous = new Set(document.querySelectorAll(betterPopup));
      const handled = !row.dispatchEvent(new MouseEvent("contextmenu", {
        bubbles: true,
        cancelable: true,
        composed: true,
        button: 2,
        clientX: point.x,
        clientY: point.y
      }));
      const scope = row.closest(betterFiles);
      if (handled && scope) stopBetterMenu = trackBetterPopup(scope, control, previous);
    }
    function attachFileMenu(row, host, better) {
      let entry = inserted.get(row);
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
            openBetterMenu(row, control, point);
          } else {
            const file = fileAt(row);
            if (file) openFileMenu(file, point);
          }
        });
        entry = { element: control, release() {
          control.remove();
        } };
        inserted.set(row, entry);
      }
      entry.element.toggleAttribute("data-flat-menu", !better && host === row);
      const path = better ? row.title : fileAt(row)?.path;
      const name = path?.split(/[/\\]/).filter(Boolean).at(-1) ?? path;
      const label = localCopy().actions + ": " + name;
      if (entry.element.getAttribute("aria-label") !== label) entry.element.setAttribute("aria-label", label);
      if (entry.element.parentElement !== host) {
        if (row.matches(rootSelector)) row.after(entry.element);
        else if (!better && host === row) row.insertBefore(entry.element, row.firstElementChild?.nextSibling ?? null);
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

  // src/client/translation/scroll.ts
  var translation = '[data-cot-translation="true"]';
  var transcript = "[data-conversation-scroll]";
  var processBody = "[data-step-process-body]";
  var expanded = "[data-group-expanded-mode]";
  var hidden = '[hidden], [aria-hidden="true"]';
  var anchor = "[data-chat-anchor-key]";
  var textBlock = "p, li, pre, blockquote, h1, h2, h3, h4, h5, h6, table";
  var structure = [translation, transcript, processBody, "[data-chat-flow]", "[data-step-process-content]"].join(", ");
  var scrollKeys = /* @__PURE__ */ new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "]);
  var gestureGrace = 220;
  var tolerance = 1;
  var folding = '[data-input-fold], [data-chat-motion="collapse"], [data-chat-motion="reveal"]';
  var reduceMotion = "(prefers-reduced-motion: reduce)";
  var readingPort = (node) => {
    const body = node.closest(processBody);
    return body && !body.closest(expanded) ? body : node.closest(transcript);
  };
  var portsFor = (node) => {
    const outer = node.closest(transcript);
    const inner = readingPort(node);
    return outer && inner && inner !== outer ? [outer, inner] : inner ? [inner] : [];
  };
  var usable = (node, host) => !!node?.isConnected && host.contains(node) && !node.closest(hidden) && readingPort(node) === host;
  var followsTail = (host) => host.matches(transcript) && (host.hasAttribute("data-chat-following-tail") || [...host.querySelectorAll("[data-chat-following-tail]")].some((node) => node.closest(transcript) === host && !node.closest(hidden)));
  function mountTranslationScroll(media, mobile) {
    const ports = /* @__PURE__ */ new Map();
    const translations = /* @__PURE__ */ new Map();
    const queued = /* @__PURE__ */ new Set();
    const guards = /* @__PURE__ */ new Set();
    const reduce = window.matchMedia(reduceMotion);
    let active = false;
    let frame = null;
    let guardFrame = null;
    let easing = 0;
    const now = () => window.performance.now();
    function capture(host, state) {
      state.snapshot = void 0;
      if (!host.isConnected || host.closest(hidden)) return;
      const rect = host.getBoundingClientRect();
      const { scrollTop: top, clientWidth: width, clientHeight: height } = host;
      const outer = host.matches(processBody) ? host.closest(transcript)?.getBoundingClientRect() : null;
      const viewport = window.visualViewport;
      const screenTop = viewport?.offsetTop ?? 0;
      const start = Math.max(rect.top, outer?.top ?? 0, screenTop);
      const end = Math.min(rect.bottom, outer?.bottom ?? window.innerHeight, screenTop + (viewport?.height ?? window.innerHeight));
      if (!width || !height || start >= end || top < 0) return;
      const floor = host.scrollHeight - height;
      const tail = host.matches(processBody) && floor > 4 && Math.abs(floor - top) <= tolerance;
      const snapshot = { top, width, height, tail };
      state.snapshot = snapshot;
      if (top <= tolerance || tail || followsTail(host)) return;
      const remember = (row, node) => {
        const position = { row, rowY: row.getBoundingClientRect().top - rect.top };
        if (node) {
          const wrapper = node.closest(translation);
          const bounds = node.getBoundingClientRect();
          position.block = {
            node,
            text: node.textContent,
            y: bounds.top - rect.top,
            height: bounds.height,
            inset: Math.max(0, Math.min(bounds.height, start - bounds.top)),
            wrapper: wrapper ? [...row.querySelectorAll(translation)].indexOf(wrapper) : -1,
            ordinal: [...(wrapper ?? row).querySelectorAll(textBlock)].indexOf(node)
          };
        }
        snapshot.position = position;
      };
      for (const offset of [Math.min(20, (end - start) / 2), 48, 80]) {
        const line = start + offset;
        if (line >= end) break;
        let hitRow;
        for (const fraction of [0.5, 0.27, 0.73]) {
          const hit = document.elementFromPoint?.(rect.left + rect.width * fraction, line);
          if (!usable(hit, host)) continue;
          const row = hit.closest(anchor);
          if (!usable(row, host)) continue;
          const block = hit.closest(textBlock);
          if (block && row.contains(block)) {
            remember(row, block);
            return;
          }
          hitRow ??= row;
        }
        for (const block of (hitRow ?? host).querySelectorAll(translation + " :is(" + textBlock + ")")) {
          if (!usable(block, host)) continue;
          const bounds = block.getBoundingClientRect();
          if (bounds.top > line || line >= bounds.bottom) continue;
          const row = block.closest(anchor);
          if (usable(row, host)) {
            remember(row, block);
            return;
          }
        }
        if (hitRow) {
          remember(hitRow);
          return;
        }
      }
      for (const row of host.querySelectorAll(anchor)) {
        if (!usable(row, host)) continue;
        const bounds = row.getBoundingClientRect();
        if (bounds.bottom > start && bounds.top < end) {
          remember(row);
          return;
        }
      }
    }
    function restore(host, state, rebuilding) {
      const saved = state.snapshot;
      if (!saved || !host.isConnected || state.touching || state.readingUntil > now() || host.closest(hidden) || followsTail(host) || host.querySelector("[data-input-fold]") || host.clientHeight !== saved.height || host.clientWidth !== saved.width) return;
      const top = host.scrollTop;
      const max = Math.max(0, host.scrollHeight - host.clientHeight);
      if (top < 0 || top > max + tolerance) return;
      const oldBlock = saved.position?.block?.node;
      const rebuiltDuringClamp = top < saved.top && (rebuilding || oldBlock !== void 0 && !host.contains(oldBlock));
      if (!rebuiltDuringClamp && Math.abs(top - Math.min(saved.top, max)) > tolerance) return;
      let target = max;
      if (!saved.tail) {
        if (!saved.position) return;
        const { row, rowY, block } = saved.position;
        const key = row.getAttribute("data-chat-anchor-key");
        const nextRow = usable(row, host) ? row : [...host.querySelectorAll(anchor)].find((candidate) => candidate.getAttribute("data-chat-anchor-key") === key && usable(candidate, host));
        if (!nextRow || nextRow.closest('[data-chat-motion="collapse"], [data-chat-motion="reveal"]')) return;
        let node = nextRow;
        let y = rowY;
        let inset = 0;
        if (block) {
          const scope = block.wrapper < 0 ? nextRow : nextRow.querySelectorAll(translation)[block.wrapper] ?? nextRow;
          let next = block.node;
          if (!usable(next, host) || !scope.contains(next) || next.textContent !== block.text) {
            const blocks = [...scope.querySelectorAll(textBlock)];
            const sameText = blocks.filter((candidate) => candidate.tagName === block.node.tagName && candidate.textContent === block.text && usable(candidate, host));
            next = sameText.length === 1 ? sameText[0] : blocks[block.ordinal];
          }
          if (usable(next, host) && nextRow.contains(next)) {
            node = next;
            y = block.y + block.inset;
            inset = block.height > 0 ? block.inset / block.height * node.getBoundingClientRect().height : 0;
          }
        }
        const delta = node.getBoundingClientRect().top - host.getBoundingClientRect().top + inset - y;
        target = Math.max(0, Math.min(max, top + delta));
      }
      if (Math.abs(target - top) > tolerance) host.scrollTo({ top: target, behavior: "instant" });
    }
    function settle(changed) {
      for (const [host, rebuilding] of changed) {
        const state = ports.get(host);
        if (state) restore(host, state, rebuilding);
      }
      for (const host of changed.keys()) {
        const state = ports.get(host);
        if (state) capture(host, state);
      }
    }
    const naturalHeight = (wrapper) => {
      const last = wrapper.lastElementChild;
      return last ? last.getBoundingClientRect().bottom - wrapper.getBoundingClientRect().top : void 0;
    };
    function easeTail(host, wrapper, entry, state) {
      if (entry.current === void 0) {
        const from = entry.height;
        const natural = naturalHeight(wrapper);
        const inner = entry.ports[1];
        if (from === void 0 || natural === void 0 || !host.matches(transcript) || inner !== void 0 && inner.scrollHeight - inner.clientHeight > tolerance || Math.abs(natural - from) < 16 || natural < from * 0.25 || !followsTail(host) || state.touching || state.readingUntil > now() || reduce.matches || wrapper.closest(hidden + ", " + folding)) return;
        entry.style ??= wrapper.getAttribute("style");
        entry.current = from;
        wrapper.setAttribute("style", (entry.style ? entry.style + ";" : "") + "overflow:clip;height:" + from + "px");
        const floor = host.scrollHeight - host.clientHeight;
        if (floor - host.scrollTop > tolerance) host.scrollTop = floor;
        easing++;
      }
      guards.add(host);
      if (guardFrame === null) guardFrame = window.requestAnimationFrame(tick);
    }
    function releaseTail(wrapper, entry) {
      if (entry.current === void 0) return;
      entry.current = void 0;
      easing--;
      if (entry.style === null) wrapper.removeAttribute("style");
      else if (entry.style !== void 0) wrapper.setAttribute("style", entry.style);
      entry.style = void 0;
    }
    function releaseAll(host) {
      for (const [wrapper, entry] of translations) {
        if (entry.current !== void 0 && (!host || entry.ports.includes(host))) releaseTail(wrapper, entry);
      }
    }
    function tick() {
      guardFrame = null;
      const time = now();
      for (const [wrapper, entry] of translations) {
        if (entry.current === void 0) continue;
        const host = entry.ports[0];
        const state = host && ports.get(host);
        const target = state && !state.touching && state.readingUntil <= time && followsTail(host) ? naturalHeight(wrapper) : void 0;
        const delta = target === void 0 ? 0 : target - entry.current;
        if (Math.abs(delta) <= 1) {
          releaseTail(wrapper, entry);
          continue;
        }
        entry.current += Math.max(-20, Math.min(20, delta * 0.3));
        wrapper.setAttribute("style", (entry.style ? entry.style + ";" : "") + "overflow:clip;height:" + entry.current + "px");
      }
      for (const host of guards) {
        const state = ports.get(host);
        if (!state || !host.isConnected || !followsTail(host)) {
          guards.delete(host);
          continue;
        }
        const floor = host.scrollHeight - host.clientHeight;
        if (Math.abs(floor - host.scrollTop) > tolerance) host.scrollTop = floor;
      }
      if (easing > 0) guardFrame = window.requestAnimationFrame(tick);
      else guards.clear();
    }
    function schedule(hosts) {
      for (const host of hosts) if (ports.has(host)) queued.add(host);
      if (!queued.size || frame !== null) return;
      frame = window.requestAnimationFrame(() => {
        frame = null;
        for (const host of queued) {
          const state = ports.get(host);
          if (state) capture(host, state);
        }
        queued.clear();
      });
    }
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver((entries) => {
      const changed = /* @__PURE__ */ new Map();
      const refresh = /* @__PURE__ */ new Set();
      for (const { target, contentRect } of entries) {
        const entry = translations.get(target);
        if (entry) {
          if (entry.height !== void 0 && Math.abs(entry.height - contentRect.height) > 0.5) {
            for (const host of entry.ports) changed.set(host, false);
          }
          entry.height = contentRect.height;
        }
        for (const host of portsFor(target)) refresh.add(host);
      }
      settle(changed);
      schedule(refresh);
    });
    function watch(host) {
      const state = { content: null, touching: false, readingUntil: 0, release };
      const scroll = () => {
        if (state.readingUntil > now()) state.readingUntil = now() + gestureGrace;
        if (easing > 0 && !followsTail(host)) releaseAll(host);
        schedule([host]);
        if (host.matches(transcript)) {
          schedule([...ports.keys()].filter((port) => port !== host && host.contains(port)));
        }
      };
      host.addEventListener("scroll", scroll, { passive: true });
      resize?.observe(host);
      function release() {
        host.removeEventListener("scroll", scroll);
        resize?.unobserve(host);
        if (state.content) resize?.unobserve(state.content);
        queued.delete(host);
        ports.delete(host);
      }
      ports.set(host, state);
      capture(host, state);
      return state;
    }
    function input(event) {
      if (event.type === "touchend" || event.type === "touchcancel") {
        if (typeof TouchEvent === "undefined" || !(event instanceof TouchEvent) || event.touches.length === 0) {
          for (const state of ports.values()) state.touching = false;
        }
        return;
      }
      if (!isElement(event.target) || event.type === "keydown" && (!(event instanceof KeyboardEvent) || !scrollKeys.has(event.key) || event.target.closest("input, textarea, select, button, [contenteditable]"))) return;
      for (const host of portsFor(event.target)) {
        const state = ports.get(host);
        if (!state) continue;
        if (event.type === "touchstart") state.touching = true;
        else state.readingUntil = now() + gestureGrace;
      }
    }
    function reconcile() {
      const live = /* @__PURE__ */ new Set();
      for (const host of document.querySelectorAll(transcript + ", " + processBody)) {
        if (host.closest(hidden) || host.matches(processBody) && (host.closest(expanded) || !host.closest(transcript))) continue;
        live.add(host);
        const state = ports.get(host) ?? watch(host);
        const flow = host.matches(transcript) ? "[data-chat-flow]" : "[data-step-process-content]";
        const child = [...host.querySelectorAll(flow)].find((node) => readingPort(node) === host) ?? host.firstElementChild;
        const content = child && !child.matches([transcript, processBody, translation].join(", ")) ? child : null;
        if (state.content !== content) {
          if (state.content) resize?.unobserve(state.content);
          state.content = content;
          if (content) resize?.observe(content);
        }
      }
      for (const [host, state] of ports) if (!live.has(host)) state.release();
      const wrappers = new Set(document.querySelectorAll(translation));
      for (const wrapper of wrappers) {
        const entry = translations.get(wrapper);
        const parents = portsFor(wrapper);
        if (entry) entry.ports = parents;
        else {
          translations.set(wrapper, { ports: parents });
          resize?.observe(wrapper);
        }
      }
      for (const [wrapper, entry] of translations) if (!wrappers.has(wrapper)) {
        releaseTail(wrapper, entry);
        resize?.unobserve(wrapper);
        translations.delete(wrapper);
      }
    }
    const observer = new MutationObserver((records) => {
      const changed = /* @__PURE__ */ new Map();
      const change = (host, rebuilding) => changed.set(host, rebuilding || changed.get(host) === true);
      const refresh = /* @__PURE__ */ new Set();
      const reflow = /* @__PURE__ */ new Set();
      let scan = false;
      for (const record of records) {
        const target = isElement(record.target) ? record.target : record.target.parentElement;
        if (!target) continue;
        const outer = target.closest(transcript);
        if (!outer) {
          if (record.type === "childList" && [...record.addedNodes, ...record.removedNodes].some((node) => isElement(node) && (node.matches(transcript) || node.querySelector(transcript)))) scan = true;
          if (record.type === "attributes" && target.querySelector(transcript)) scan = true;
          continue;
        }
        const wrapper = target.closest(translation);
        if (wrapper) {
          if (record.attributeName === "data-translation-view") {
            const entry = translations.get(wrapper);
            if (entry) {
              releaseTail(wrapper, entry);
              entry.height = void 0;
            }
            reflow.delete(wrapper);
          } else if (record.type !== "attributes") reflow.add(wrapper);
        }
        const rebuilding = !!wrapper && record.type === "childList" && [...record.removedNodes].some((node) => isElement(node) && (node.matches(textBlock) || node.querySelector(textBlock)));
        for (const host of portsFor(target)) {
          refresh.add(host);
          if (wrapper) change(host, rebuilding);
        }
        if (record.type === "childList" && !wrapper) {
          for (const node of [...record.addedNodes, ...record.removedNodes]) {
            if (!isElement(node)) continue;
            if (node.matches(structure) || node.querySelector(structure)) scan = true;
            const wrappers = node.matches(translation) ? [node] : node.querySelectorAll(translation);
            for (const item of wrappers) {
              for (const host of translations.get(item)?.ports ?? []) change(host, !item.isConnected);
              if (item.isConnected) for (const host of portsFor(item)) change(host, false);
            }
          }
        } else if (record.type === "attributes" && record.attributeName !== "data-translation-view" && (record.attributeName === "data-cot-translation" || target.matches(structure) || target.querySelector(structure))) {
          scan = true;
          if (record.attributeName === "data-cot-translation") {
            for (const host of translations.get(target)?.ports ?? []) change(host, false);
          }
        }
      }
      for (const wrapper of reflow) {
        const entry = translations.get(wrapper);
        const host = entry?.ports[0];
        const state = host && ports.get(host);
        if (entry && host && state) easeTail(host, wrapper, entry, state);
      }
      settle(changed);
      if (scan) reconcile();
      schedule(refresh);
    });
    const inputTypes = ["touchstart", "touchmove", "touchend", "touchcancel", "wheel", "keydown"];
    const viewportChange = () => schedule(ports.keys());
    function disconnect() {
      observer.disconnect();
      resize?.disconnect();
      for (const type of inputTypes) document.removeEventListener(type, input, true);
      window.removeEventListener("resize", viewportChange);
      window.visualViewport?.removeEventListener("resize", viewportChange);
      window.visualViewport?.removeEventListener("scroll", viewportChange);
      if (frame !== null) window.cancelAnimationFrame(frame);
      if (guardFrame !== null) window.cancelAnimationFrame(guardFrame);
      frame = null;
      guardFrame = null;
      guards.clear();
      releaseAll();
      for (const state of ports.values()) state.release();
      translations.clear();
      active = false;
    }
    function sync() {
      if (!mobile()) {
        disconnect();
        return;
      }
      if (active) return;
      active = true;
      observer.observe(document.documentElement, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: ["data-translation-view", "data-cot-translation", "data-group-expanded-mode", "hidden", "aria-hidden"]
      });
      for (const type of inputTypes) document.addEventListener(type, input, { capture: true, passive: true });
      window.addEventListener("resize", viewportChange);
      window.visualViewport?.addEventListener("resize", viewportChange);
      window.visualViewport?.addEventListener("scroll", viewportChange);
      reconcile();
    }
    media.addEventListener("change", sync);
    sync();
    return () => {
      media.removeEventListener("change", sync);
      disconnect();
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
    const row = (attr) => {
      const node = document.createElement("div");
      node.setAttribute(attr, "");
      return node;
    };
    const line = row("data-terminal-input-row");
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
    const quick = row("data-terminal-quick");
    quick.setAttribute("role", "group");
    quick.setAttribute("aria-label", cn ? "\u7EC8\u7AEF\u4FEE\u9970\u952E\u4E0E\u5FEB\u6377\u952E" : "Terminal modifiers and shortcuts");
    const panel = row("data-terminal-extra");
    panel.hidden = true;
    const tabs = row("data-terminal-tabs");
    tabs.setAttribute("role", "group");
    tabs.setAttribute("aria-label", cn ? "\u5FEB\u6377\u952E\u5206\u7EC4" : "Shortcut groups");
    const groups = [];
    const status = row("data-terminal-mod-status");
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
    const editorBody = row("data-terminal-input-editor");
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
    const outputBody = row("data-terminal-copy-body");
    const output = document.createElement("textarea");
    output.readOnly = true;
    output.inputMode = "none";
    output.spellcheck = false;
    output.wrap = "off";
    output.setAttribute("aria-label", cn ? "\u7EC8\u7AEF\u5C4F\u5E55\u6587\u672C" : "Terminal screen text");
    outputBody.append(output);
    const outputFooter = document.createElement("footer");
    const copyStatus = row("data-terminal-copy-status");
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
      const group = row("data-terminal-key-group");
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
      const keyRow = row("data-terminal-key-row");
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
    const touchMedia = window.matchMedia("(any-pointer: coarse)");
    const stopTranslationScroll = mountTranslationScroll(touchMedia, () => touchMedia.matches || navigator.maxTouchPoints > 0);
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
          for (const row of scope.querySelectorAll(entrySelector + ", " + rootSelector)) {
            if (!files.fileAt(row)) continue;
            const host = files.fileHost(row);
            if (!host) continue;
            if (Array.from(host.querySelectorAll('button[data-context-menu-trigger][aria-haspopup="menu"]:not([' + mark + "])")).some((control) => !control.closest(entrySelector) || control.closest(entrySelector) === row)) continue;
            wanted.add(row);
            files.attachFileMenu(row, host, false);
          }
          for (const terminal of scope.querySelectorAll("[data-sidebar-terminal]")) {
            const model = viewOf(terminal);
            if (!model) continue;
            wanted.add(terminal);
            attachTerminal(terminal, model, inserted, viewOf);
          }
        }
        for (const row of document.querySelectorAll(betterFiles + " " + betterRow)) {
          if (!isBetterRow(row) || !visible(row)) continue;
          wanted.add(row);
          files.attachFileMenu(row, row, true);
        }
      } else style.remove();
      for (const [anchor2, entry] of inserted) if (!wanted.has(anchor2)) {
        entry.release();
        inserted.delete(anchor2);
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
      stopTranslationScroll();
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
