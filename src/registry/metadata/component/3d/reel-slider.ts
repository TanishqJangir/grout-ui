import type { ComponentDoc } from "@/registry/types";

export const reelSlider: ComponentDoc = {
  slug: "reel-slider",
  name: "Reel Slider",
  component: "ReelSlider",
  category: "3D",
  description:
    "A looping coverflow of tall portraits. The front one faces you while its neighbours slide out, turn toward it and soften. Drag, swipe or use the arrow keys to move through them.",
  isNew: true,
  ownColours: true,
  hint: "Drag the reel, or click a neighbour",
  files: ["reel-slider.tsx"],
  dependencies: [],
  requirements: "React and Tailwind CSS v4, plus a cn helper at @/lib/utils. There are no other packages to install.",
  usage: {
    intro:
      "Import ReelSlider and its Reel type, list your portraits, then render the slider inside a box with a height.",
    imports: `import { ReelSlider, type Reel } from "@/components/ui/reel-slider"`,
    example: `const reels: Reel[] = [
  { title: "Plaza session", image: "/reels/plaza.webp" },
  { title: "Big canvas", image: "/reels/canvas.webp", focus: "50% 30%" },
  // one entry per portrait
]

export function Reels() {
  return (
    <div className="h-[640px]">
      <ReelSlider reels={reels} label="Our reels" />
    </div>
  )
}`,
  },
  usageNote:
    "The slider fills its parent and sizes the cards to fit, so the parent needs a height. Six portraits or more show two on each side; fewer show less. Cards are 7:12, so tall 9:16 pictures crop the least.",
  props: [
    { name: "reels", about: "One card each: a title, an image and, to choose what stays in frame, a focus." },
    { name: "label", about: "The slider's accessible name." },
    { name: "className", about: "Extra classes for the stage." },
  ],
  notes: [
    "Real CSS 3D: place, depth, turn, blur and fade all come from one number, a card's distance from the front, so the whole reel moves as one piece.",
    "A drag moves the cards with the pointer. Letting go settles on the nearest card, and a flick carries on to the next one.",
    "Click or tap a neighbour to bring it to the front, or use the two buttons. The reel loops, so it has no ends.",
    "On touch, swipe sideways to move it. Up and down swipes scroll the page.",
    "Focus it and use the left and right arrow keys. Screen readers hear the title and place of each new front card.",
    "In a narrow box the front card takes more of the width, its neighbours tuck in, and the buttons move below.",
    "It paints its own charcoal stage in light and dark. It only runs while moving, and with reduced motion it changes cards without sliding.",
  ],
};
