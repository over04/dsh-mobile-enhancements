import { entrySelector, mark, owner } from './selectors.js'

export const css = `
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
