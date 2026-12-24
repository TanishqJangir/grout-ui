import type { ReactNode } from "react";

export function Heading({ children }: { children: ReactNode }) {
  return <h3 className="mb-2 text-sm font-medium">{children}</h3>;
}
