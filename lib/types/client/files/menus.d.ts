import type { ContextMenus, Inserted, SidebarRight } from '../host/contract.js';
type FileEntry = {
    anchor: HTMLElement;
    kind: 'file' | 'directory';
    path: string;
    primary: HTMLButtonElement | null;
};
export declare function createFileMenus(sidebarRight: SidebarRight, inserted: Inserted): {
    fileAt: (anchor: HTMLElement) => FileEntry | undefined;
    fileHost: (row: HTMLElement) => HTMLElement | null;
    attachFileMenu: (row: HTMLElement, host: HTMLElement, better: boolean) => void;
    setNativeMenus(value: ContextMenus | undefined): void;
    dispose(): void;
};
export {};
//# sourceMappingURL=menus.d.ts.map