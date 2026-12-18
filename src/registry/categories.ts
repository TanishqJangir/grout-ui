// Display order everywhere: sidebar, index page, search and the homepage.
export const categories = ["Effects", "Backgrounds", "Cards", "Sections"] as const;

export type Category = (typeof categories)[number];

// Whole page sections are not components: they live apart, under /section,
// grouped by what they are for.
export const sectionGroups = ["Process"] as const;

export type SectionGroup = (typeof sectionGroups)[number];

// The Record type makes a new category fail to build until it has a line here.
export const categoryDescriptions: Record<Category, string> = {
  Effects: "Type and texture that answer the cursor.",
  Backgrounds: "Living surfaces to set content on.",
  Cards: "Self-contained pieces with motion built in.",
  Sections: "Whole page sections for showing your work.",
};
