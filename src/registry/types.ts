import type { BackgroundGroup, Category, LandingPageGroup, SectionGroup } from "@/registry/categories";

// Only the description lives here: names, types, defaults and whether a prop is
// required are read from the component source, so they cannot drift.
export type Prop = {
  name: string;
  about: string;
};

export type ComponentDoc = {
  // Unique within its category; another category may reuse it.
  slug: string;
  name: string;
  // The exported component function, read for its props.
  component: string;
  category: Category | BackgroundGroup | SectionGroup | LandingPageGroup;
  description: string;
  isNew: boolean;
  // Paints the whole page in its own colours, so its preview offers no theme or background.
  ownColours?: boolean;
  // Adds a "Demo content" switch to the toolbar. Its demo in previews.tsx says what to show, with DemoContent.
  demoContent?: boolean;
  // How to interact with the live preview, shown in the toolbar.
  hint: string;
  // Files under src/registry/ui, in install order.
  files: string[];
  // A folder under public with the pictures the files load, when they are not passed as props.
  assets?: string;
  // npm packages the files import, beyond React and Tailwind. Drives the
  // install command; leave empty when there are none.
  dependencies: string[];
  requirements: string;
  // Two blocks in the Usage tab: what to import, then how to render it.
  usage: { intro: string; imports: string; example: string };
  usageNote: string;
  props: Prop[];
  // Behaviour, theming and accessibility facts taken from the source.
  notes: string[];
};
