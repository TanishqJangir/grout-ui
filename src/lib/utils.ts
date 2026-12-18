// Joins class names, skipping falsy ones.
// shortcut: no tailwind-merge, so conflicting classes are not deduped; add clsx + tailwind-merge if a component needs that.
export function cn(...inputs: (string | false | null | undefined)[]) {
  return inputs.filter(Boolean).join(" ");
}
