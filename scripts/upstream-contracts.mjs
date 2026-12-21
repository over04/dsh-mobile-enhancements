import { execFileSync } from 'node:child_process'
import { stripTypeScriptTypes } from 'node:module'
import { runInNewContext } from 'node:vm'
import assert from 'node:assert/strict'

export const names = [
  '0.2.0-rc.1', '0.2.0-rc.2',
  '0.2.1-alpha.1', '0.2.1-alpha.2', '0.2.1-alpha.3', '0.2.1-alpha.4', '0.2.1-alpha.5',
  '0.2.1-rc.1', '0.2.1-rc.2', '0.2.1-rc.3', '0.2.1-rc.4', '0.2.1-rc.5',
  '0.2.2-alpha.2', '0.2.2-alpha.3',
  '0.2.2-rc.1', '0.2.2-rc.2', '0.2.2-rc.3', '0.2.2-rc.4', '0.2.2-rc.5',
  '0.2.3-alpha.1', '0.2.3-alpha.2', '0.2.3-alpha.3',
  '0.3.0-rc.4',
]

export function readContract(checkout, version) {
  const tag = 'dsh-v' + version
  const read = (path, optional = false) => {
    try {
      return execFileSync('git', ['-C', checkout, 'show', tag + ':' + path], {
        encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
      })
    } catch (error) {
      if (optional && error.stderr?.includes('does not exist')) return ''
      if (optional && error.stderr?.includes('exists on disk, but not in')) return ''
      throw error
    }
  }
  const web = read('packages/bundle/web-app/cordis.patch.yml')
  const files = read('packages/client/ui-sidebar-files/src/client/FilesBody.tsx')
  const tree = read('packages/client/ui-sidebar-files/src/client/FileTree.tsx', true) || files
  const term = read('packages/client/ui-sidebar-terminal/src/client/terminal.tsx')
  const termBinding = read('packages/client/ui-sidebar-terminal/src/client/index.ts')
  const service = read('packages/api/terminal-controller/src/client/index.ts')
  const focus = read('packages/client/ui-sidebar-right/src/client/focus.ts')
  const sidebar = read('packages/client/ui-sidebar-right/src/client/service.ts')
  const menus = read('packages/client/ui-context-menu/src/client/types.ts', true)
  const dockNew = read('packages/client/ui-dockkit/src/client/components/TabPanel.tsx', true)
  const dock = dockNew || read('packages/client/ui-dockkit/src/components/TabPanel.tsx')
  const loader = read('packages/client/tsdown.client.ts')
  assert.match(web, /@deepseek-ai\/dsh-client-ui-sidebar-right/)
  assert.match(web, /@deepseek-ai\/dsh-api-terminal-controller/)
  assert.match(loader, /window\.__ModuleLoader__\.load/)
  assert.match(tree, /data-files-entry="file" data-files-path=/)
  assert.match(tree, /data-files-entry="directory" data-files-path=/)
  assert.match(files, /data-files-(page|root)/)
  assert.match(dock, /data-dockkit-strip=/)
  assert.match(dock, /data-dockkit-tab=/)
  assert.match(dock, /onContextMenu/)
  assert.match(term, /data-sidebar-terminal/)
  assert.match(term, /xterm\.onData/)
  assert.match(termBinding, /ctx\.webTerminals\.view\(sessionId, key, contentId/)
  assert.match(service, /let view = views\.get\(key\)/)
  assert.match(sidebar, /focusedTarget\(/)
  assert.match(sidebar, /tabsIn\(/)
  if (menus) {
    assert.match(menus, /readonly active: ObservableSnapshot/)
    assert.match(menus, /directory:/)
    assert.match(menus, /file:/)
    assert.match(menus, /tab:/)
  }
  const focusCode = focus.slice(0, focus.indexOf('export function visibleSidebarPane'))
    .replace(/^import type .*$/gm, '').replace(/\bexport (?=(interface|function)\b)/g, '')
  const actualFocus = runInNewContext(stripTypeScriptTypes(focusCode) + '\nsidebarTargetFromElement')
  return { legacy: !menus, noKinds: Boolean(menus) && !menus.includes('readonly registeredKinds'),
    directView: !service.includes('boundTerminal('), flatRows: !files.includes('data-files-page'),
    focus: actualFocus }
}
