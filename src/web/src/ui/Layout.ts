/** Where the workspace sections go on a wider screen. A phone always shows them as tabs. */
export type Layout = "sidebar" | "top";

const KEY = "madar:layout";

export const storedLayout = (): Layout => (localStorage.getItem(KEY) === "top" ? "top" : "sidebar");

/** Applies the person's choice; the sidebar is the default and needs no mark. */
export function applyLayout(layout: Layout = storedLayout()) {
  if (layout === "top") {
    document.documentElement.dataset.nav = "top";
    localStorage.setItem(KEY, "top");
  } else {
    delete document.documentElement.dataset.nav;
    localStorage.removeItem(KEY);
  }
}

const SIDEBAR = "madar:sidebar";

/** Whether the person folded the sidebar to its icons; remembered on this device. */
export const storedCollapsed = (): boolean => localStorage.getItem(SIDEBAR) === "collapsed";

export function applyCollapsed(collapsed: boolean = storedCollapsed()) {
  if (collapsed) {
    document.documentElement.dataset.sidebar = "collapsed";
    localStorage.setItem(SIDEBAR, "collapsed");
  } else {
    delete document.documentElement.dataset.sidebar;
    localStorage.removeItem(SIDEBAR);
  }
}
