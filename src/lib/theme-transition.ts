// Switches a document's theme with a circle of the new theme growing from
// (x, y), in that document's viewport pixels. Without View Transitions, or
// with reduced motion, it just switches.
export function switchTheme(doc: Document, apply: () => void, x: number, y: number) {
  const win = doc.defaultView;
  if (!win || !doc.startViewTransition || win.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    apply();
    return;
  }
  const root = doc.documentElement;
  // Turns off the default crossfade (see preview-canvas.css) while this runs.
  root.dataset.themeFlip = "";
  const t = doc.startViewTransition(apply);
  void t.ready.then(() => {
    // Far enough to cover the furthest corner.
    const r = Math.hypot(Math.max(x, win.innerWidth - x), Math.max(y, win.innerHeight - y));
    root.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
      { duration: 1000, easing: "cubic-bezier(0.22, 1, 0.36, 1)", pseudoElement: "::view-transition-new(root)" },
    );
    // Rejects when the document goes away mid-switch; there is nothing left to animate.
  }, () => {});
  void t.finished.finally(() => delete root.dataset.themeFlip);
}
