import type { Metadata } from "next";
import { ComponentIndex } from "@/features/component-library";

export const metadata: Metadata = {
  title: "Components - Grout UI",
  description: "All the components available in Grout UI.",
};

export default function ComponentIndexPage() {
  return <ComponentIndex />;
}
