import { plainRequirements } from "@/registry/constants";
import type { ComponentDoc } from "@/registry/types";

export const processLine: ComponentDoc = {
  slug: "process-line",
  icon: "route",
  name: "Process Line",
  component: "ProcessLine",
  category: "Process",
  description:
    "A thick line that draws itself as you scroll, weaving through six illustrated steps from idea to launch, then curling off the page.",
  isNew: true,
  hint: "Scroll to draw the line through the steps",
  files: ["process-line.tsx"],
  dependencies: [],
  requirements: plainRequirements,
  usage: {
    intro:
      "Import ProcessLine and render it. The six steps, their icons and the path are built in; pass children only to replace the heading.",
    imports: `import { ProcessLine } from "@/components/ui/process-line"`,
    example: `export function Process() {
  return <ProcessLine />
}`,
  },
  usageNote:
    "The line follows the window's scroll, so the section belongs in the normal page flow, not inside its own scrolling box. It spans the full width of its parent.",
  props: [
    {
      name: "children",
      about: "Replaces the built-in heading (\"From idea to launch, step by step.\") and its subline.",
    },
  ],
  notes: [
    "Above 1100px the line follows a hand-drawn path, with a small loop between UX and UI. From 1024 to 1100px it wiggles down a vertical list; on touch and small screens it enters from the left edge and snakes through the icons.",
    "The tip glows and eases toward a point 62% down the screen. Each step's icon pops in and plays its own animation (rays, a cursor click, a swinging sign, a check, a rocket lift) the moment the line reaches it, then its number, title and text rise in.",
    "In the closing curl, where the line climbs back up, it keeps drawing at 0.35px per px scrolled instead of waiting for the scroll to catch up. At the very bottom of the page it finishes.",
    "The path is rebuilt from the icons' real positions whenever the section resizes.",
    "The red follows light and dark mode. Before the script runs, a static line shows in its place.",
    "With reduced motion the whole line and every step show at once, with no animation.",
  ],
};
