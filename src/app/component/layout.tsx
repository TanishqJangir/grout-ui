import { Shell } from "@/features/component-library";

export default function ComponentLayout({
  children,
}: LayoutProps<"/component">) {
  return <Shell>{children}</Shell>;
}
