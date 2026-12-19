import { Shell } from "@/features/component-library";
import { siteConfig } from "@/lib/site";

export default function LandingPageLayout({ children }: LayoutProps<"/landing-page">) {
  return <Shell version={siteConfig.version}>{children}</Shell>;
}
