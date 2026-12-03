import type { ModuleLoader } from './host/contract.js';
declare global {
    interface Window {
        __ModuleLoader__: ModuleLoader;
    }
}
//# sourceMappingURL=index.d.ts.map