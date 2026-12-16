import type { ReactNode } from "react";

export function Heading({ children }: { children: ReactNode }) {
  return <h3 className="mb-3 text-[13px] font-medium">{children}</h3>;
}
