// One line per category, and the only place to add one. The order here is the
// display order everywhere: sidebar, overview, search and the homepage.
export const categoryDescriptions = {
  Banners: "Wide pieces that open a page.",
  Elements: "Small living marks to place anywhere.",
  Effects: "Texture that answers the cursor.",
  Cards: "Self-contained pieces with motion built in.",
  "3D": "Depth you can turn, drag and look into.",
  Sections: "Whole page sections for showing your work.",
};

export type Category = keyof typeof categoryDescriptions;

export const categories = Object.keys(categoryDescriptions) as Category[];

// Backgrounds live under /background, grouped by how they look.
export const backgroundGroupDescriptions = {
  "Pixel art": "Living scenes drawn in square pixels.",
  ASCII: "Scenes typed out in characters.",
  Painted: "Soft, storybook scenes painted in code.",
  Particles: "Scenes built from thousands of points of light.",
  Liquid: "Glass and other fluids that flow, fold and melt.",
  Water: "Calm surfaces that ripple when touched.",
  City: "Streets and skylines after dark.",
  Nature: "Grass, flowers, snow, sand and open sky.",
  Space: "Other worlds, seen from the ground.",
};

export type BackgroundGroup = keyof typeof backgroundGroupDescriptions;

// Whole page sections are not components: they live apart, under /section,
// grouped by what they are for.
export const sectionGroupDescriptions = {
  Hero: "Openers that fill the first screen and set the tone.",
  Process: "Sections that walk through who you are and how you work.",
  "404 pages": "Whole pages for links that lead nowhere.",
};

export type SectionGroup = keyof typeof sectionGroupDescriptions;

// Full landing pages live under /landing-page, grouped by how they open.
export const landingPageGroupDescriptions = {
  Immersive: "Full-screen scenes that pull the visitor in.",
};

export type LandingPageGroup = keyof typeof landingPageGroupDescriptions;
