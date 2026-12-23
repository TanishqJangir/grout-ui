import type { Metadata } from "next";
import { ComponentIndex } from "@/features/component-library";

export const metadata: Metadata = {
  title: "Backgrounds - Grout UI",
  description: "Living backgrounds available in Grout UI.",
};

export default function BackgroundIndexPage() {
  return <ComponentIndex kind="background" />;
}
