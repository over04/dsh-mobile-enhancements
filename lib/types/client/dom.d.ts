export declare function localCopy(): {
    actions: string;
    input: string;
    send: string;
    open: string;
    expand: string;
    collapse: string;
    refresh: string;
    copy: string;
};
export declare function button(label: string): HTMLButtonElement;
export declare const inSidebar: (el: Element | null | undefined) => boolean;
export declare const visible: <T extends Element>(el: T | null | undefined) => el is T;
export declare function isElement(node: EventTarget | null): node is Element;
//# sourceMappingURL=dom.d.ts.map