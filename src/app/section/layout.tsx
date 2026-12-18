import { Shell } from "@/features/component-library";
import { siteConfig } from "@/lib/site";

export default function SectionLayout({ children }: LayoutProps<"/section">) {
  return <Shell version={siteConfig.version}>{children}</Shell>;
}
