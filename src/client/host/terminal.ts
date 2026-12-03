import { visible } from '../dom.js'
import type { HostContext, TerminalModel } from './contract.js'

export function terminalView({ sidebarRight, webTerminals }: HostContext, terminal: HTMLElement): TerminalModel | undefined {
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
