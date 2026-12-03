export declare const query = "(any-pointer: coarse), (max-width: 767px)";
export declare const owner = "[data-sidebar-right-session]";
export declare const entrySelector = "[data-files-entry][data-files-path]";
export declare const rootSelector = ":is([data-files-page], [data-files-root]) [data-files-path][title]:not([data-files-entry])";
export declare const betterFiles = ":is([data-sidebar-surface=\"files\"], [class*=\"explorerBody\"])";
export declare const betterRow = "[class*=\"explorerRow\"][title]";
export declare const isBetterRow: (row: HTMLElement) => boolean | null;
export declare const mark = "data-dsh-mobile-enhancements";
export declare const en: {
    actions: string;
    input: string;
    send: string;
    open: string;
    expand: string;
    collapse: string;
    refresh: string;
    copy: string;
};
export declare const zh: {
    actions: string;
    input: string;
    send: string;
    open: string;
    expand: string;
    collapse: string;
    refresh: string;
    copy: string;
};
//# sourceMappingURL=selectors.d.ts.map