/** Narrow surface exposed by DSH's injected browser services. No private xterm access. */
interface Snapshot<T> {
    getSnapshot(): T;
}
interface Observable<T> extends Snapshot<T> {
    subscribe(listener: () => void): () => void;
}
export type Point = Readonly<{
    x: number;
    y: number;
}>;
type SessionId = string;
type PaneId = string;
type TabId = string;
type TerminalId = string;
type TabAddress = string;
interface Navigation {
    address?: TabAddress;
    params?: {
        terminalId?: TerminalId;
        shellPath?: string;
    };
}
interface SidebarTarget {
    sessionId: SessionId;
    paneId?: PaneId;
    tabId?: TabId;
    occurrence?: {
        navigation: Snapshot<Navigation | undefined>;
    };
}
interface SidebarTab {
    id: TabId;
    kind: string;
    contentId: TabAddress;
}
export interface SidebarRight {
    focusedTarget(element: HTMLElement): SidebarTarget | undefined;
    tabsIn(session: SessionId): readonly SidebarTab[];
}
export type MenuTarget = {
    kind: 'directory';
    value: {
        sessionId: SessionId;
        path: string;
    };
} | {
    kind: 'file';
    value: {
        sessionId: SessionId;
        paneId?: PaneId;
        path: string;
    };
};
export interface ContextMenus {
    registeredKinds?: Snapshot<readonly string[]>;
    open(target: MenuTarget, point: Point): void;
}
export interface TerminalModel {
    state: Observable<{
        writable: boolean;
    }>;
    write(text: string, userTriggered: boolean): void;
}
interface WebTerminals {
    boundTerminal?(session: SessionId, address: TabAddress): TerminalId | undefined;
    view(session: SessionId, tab: TabId, address: TabAddress, id?: TerminalId, shellPath?: string): TerminalModel | undefined;
}
type Cleanup = () => void;
type Effect = () => Cleanup | void;
interface MenuScope {
    contextMenus?: ContextMenus;
    effect(effect: Effect): void;
}
export interface HostContext {
    sidebarRight: SidebarRight;
    webTerminals: WebTerminals;
    inject(names: ['contextMenus'], install: (scope: MenuScope) => void): {
        dispose(): void;
    } | void;
    effect(effect: Effect, label?: string): void;
}
interface ClientPlugin {
    inject: ['sidebarRight', 'webTerminals'];
    apply(ctx: HostContext): void;
}
export interface ModuleLoader {
    load(module: {
        id: string;
        factory(): ClientPlugin;
    }): void;
}
export interface MountedControl {
    element: HTMLElement;
    model?: TerminalModel;
    release: Cleanup;
}
export type Inserted = Map<HTMLElement, MountedControl>;
export {};
//# sourceMappingURL=contract.d.ts.map