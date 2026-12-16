import { Shell } from "@/features/component-library";
import { siteConfig } from "@/lib/site";

export default function ComponentLayout({
  children,
}: LayoutProps<"/component">) {
  return <Shell version={siteConfig.version}>{children}</Shell>;
}
