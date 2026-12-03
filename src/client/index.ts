import { mount } from './runtime.js'
import type { ModuleLoader } from './host/contract.js'

declare global {
  interface Window { __ModuleLoader__: ModuleLoader }
}

window.__ModuleLoader__.load({
  id: 'dsh-mobile-enhancements',
  factory() {
    return {
      inject: ['sidebarRight', 'webTerminals'],
      apply(ctx) { ctx.effect(() => mount(ctx), 'dsh-mobile-enhancements') },
    }
  },
})
