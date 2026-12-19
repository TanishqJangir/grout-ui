"use client";

import {
  createContext,
  useCallback,
  useContext,
  useState,
  useSyncExternalStore,
} from "react";

export type Tab = "overview" | "install" | "usage" | "props";
export type Viewport = "desktop" | "tablet" | "mobile";
export type Canvas = "plain" | "dots" | "checker";
export type PackageManager = "pnpm" | "npm" | "yarn" | "bun";

// Lives in the layout, so preview settings and the docs panel survive
// moving from one component to the next.
export function useWorkspaceState() {
  const [panel, setPanelState] = useState<Tab | null>(null);
  // Where the docs toggle reopens the panel.
  const [lastTab, setLastTab] = useState<Tab>("overview");
  const setPanel = useCallback((tab: Tab | null) => {
    setPanelState(tab);
    if (tab) setLastTab(tab);
  }, []);
  const [navCollapsed, setNavCollapsed] = useState(false);
  const [packageManager, setPackageManager] = useState<PackageManager>("npm");
  const [viewport, setViewport] = useState<Viewport>("desktop");
  const [canvas, setCanvas] = useState<Canvas>("plain");
  const [previewTheme, setPreviewTheme] = useState<"light" | "dark" | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  return {
    panel, setPanel, lastTab,
    navCollapsed, setNavCollapsed,
    packageManager, setPackageManager,
    viewport, setViewport,
    canvas, setCanvas,
    previewTheme, setPreviewTheme,
    searchOpen, setSearchOpen,
  };
}

export const WorkspaceContext = createContext<ReturnType<typeof useWorkspaceState> | null>(null);

export function useWorkspace() {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error("useWorkspace must be used inside <Shell>");
  return value;
}

// Keys typed while a preview has focus never reach this page, so pass ⌘K on.
export function forwardSearchKey(win: Window, openSearch: () => void) {
  win.addEventListener("keydown", (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      openSearch();
    }
  });
}

const noop = () => () => {};
export function useIsMac() {
  return useSyncExternalStore(
    noop,
    () => /Mac|iPhone|iPad/.test(navigator.userAgent),
    () => false,
  );
}
