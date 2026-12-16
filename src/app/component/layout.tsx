import pkg from "../../../package.json";
import { Shell } from "./shell";

export default function ComponentLayout({
  children,
}: LayoutProps<"/component">) {
  return <Shell version={pkg.version}>{children}</Shell>;
}
