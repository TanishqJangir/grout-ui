import type { Metadata } from "next";
import { ComponentIndex } from "@/features/component-library";

export const metadata: Metadata = {
  title: "Sections - Grout UI",
  description: "Whole page sections available in Grout UI.",
};

export default function SectionIndexPage() {
  return <ComponentIndex kind="section" />;
}
