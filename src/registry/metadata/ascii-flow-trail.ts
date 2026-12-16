import { plainRequirements } from "@/registry/constants";
import type { ComponentDoc } from "@/registry/types";

export const asciiFlowTrail: ComponentDoc = {
  slug: "ascii-flow-trail",
  icon: "waves",
  name: "ASCII Flow Trail",
  component: "AsciiFlowTrail",
  category: "Effects",
  description: "A trail of dithered ASCII glyphs that follows the cursor.",
  isNew: true,
  hint: "Move your cursor across the canvas to draw",
  files: ["ascii-flow-trail.tsx"],
  dependencies: [],
  requirements: plainRequirements,
  usage: {
    intro:
      "Import AsciiFlowTrail and place it where the cursor should draw. Every prop is optional; without a tint the trail uses the text color.",
    imports: `import { AsciiFlowTrail } from "@/components/ui/ascii-flow-trail"`,
    example: `<AsciiFlowTrail
  glyphSet={2}
  tint="#3b82f6"
  trackMouse={40}
  className="h-96"
/>`,
  },
  usageNote:
    "Move the cursor over the canvas to draw. Without a tint the trail uses the text color, so it follows your theme. Lower trackMouse to let the trail wander on its own.",
  props: [
    {
      name: "glyphSet",
      about:
        "Glyphs and dithering: halftone dots, halftone square, Bayer, Floyd-Steinberg, Atkinson.",
    },
    { name: "scale", about: "Glyph size, 0 to 100. Never smaller than 6px." },
    { name: "gamma", about: "Brightness curve, -1 to 1." },
    { name: "opacity", about: "Overall visibility, 0 to 100." },
    {
      name: "monochrome",
      about: "Draw in the tint only. When false, colorMix blends white with the tint.",
    },
    { name: "invertOrder", about: "Reverse the glyph ramp." },
    {
      name: "blendMode",
      about: "How the glyphs blend with each other.",
    },
    { name: "radius", about: "Brush size, 0 to 100." },
    { name: "strength", about: "Brush strength, 0 to 100." },
    { name: "turbulence", about: "Wobble in the trail, 0 to 100." },
    { name: "tint", about: "Any CSS color for the trail. Without it the trail uses the text color." },
    {
      name: "colorMix",
      about: "Blend between white and the tint when monochrome is false.",
    },
    { name: "tail", about: "Trail length, 0 to 100." },
    {
      name: "trailBlend",
      about: "How points along the trail combine.",
    },
    {
      name: "trackMouse",
      about: "How closely the trail follows the cursor. Lower values move on their own.",
    },
    { name: "momentum", about: "Smoothness of the trail movement, 0 to 100." },
    {
      name: "className",
      about: "Extra classes. Height sets the size; the default is h-75.",
    },
  ],
  notes: ["Decorative: the canvas is hidden from assistive technology."],
};
