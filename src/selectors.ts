export const query = '(any-pointer: coarse), (max-width: 767px)'
export const owner = '[data-sidebar-right-session]'
export const entrySelector = '[data-files-entry][data-files-path]'
export const rootSelector = ':is([data-files-page], [data-files-root]) [data-files-path][title]:not([data-files-entry])'
export const betterFiles = ':is([data-sidebar-surface="files"], [class*="explorerBody"])'
// Better Sidebar scopes its CSS-module names, but keeps the explorer row
// local name. Require its own files surface and the row's path tooltip.
export const betterRow = '[class*="explorerRow"][title]'
export const isBetterRow = (row: HTMLElement) => row.matches(betterRow) && row.closest(betterFiles) &&
  !row.querySelector('input, textarea, [contenteditable="true"]') && [...row.classList].some(name => name === 'explorerRow' || name.endsWith('_explorerRow'))
export const mark = 'data-dsh-mobile-enhancements'
export const en = { actions: 'File actions', input: 'Terminal input', send: 'Send ↵',
  open: 'Open', expand: 'Expand folder', collapse: 'Collapse folder', refresh: 'Refresh', copy: 'Copy path' }
export const zh = { actions: '文件操作', input: '终端输入', send: '发送 ↵',
  open: '打开文件', expand: '展开目录', collapse: '收起目录', refresh: '刷新', copy: '复制路径' }
