import type { ComponentDoc } from "@/registry/types";

export const sky: ComponentDoc = {
  slug: "sky",
  name: "Sky",
  component: "SkyLanding",
  category: "Immersive",
  description:
    "A landing page for an art gallery above the clouds. A ring of portraits turns in front of its giant name, then full-screen rooms, a wall of pictures and a ticket follow.",
  isNew: true,
  ownColours: true,
  hint: "Watch the intro, then scroll",
  files: ["sky-landing.tsx", "sky.tsx"],
  dependencies: ["@fontsource/shippori-mincho-b1", "@fontsource/instrument-sans"],
  requirements:
    "React 19, and two font packages: Shippori Mincho B1 for headlines and Instrument Sans for text. Keep both files side by side. The styles come with them.",
  usage: {
    intro: "Import SkyLanding and pass portraits for the ring, your rooms, the pictures on the walls, a sky and a cloud bank.",
    imports: `import { SkyLanding, type SkyPicture, type SkyRoom } from "@/components/ui/sky-landing"`,
    example: `const portraits = ["/ring/one.webp", "/ring/two.webp" /* about fifteen */]

const rooms: SkyRoom[] = [
  { title: "Sea breeze", text: "The first door on the left.", image: "/rooms/sea.webp", focus: "72% 50%" },
  // three to five
]

const walls: SkyPicture[] = [
  { title: "Overcast", image: "/walls/overcast.webp" },
  // five to eight
]

export default function Page() {
  return (
    <SkyLanding
      portraits={portraits}
      rooms={rooms}
      walls={walls}
      sky="/sky.webp"
      clouds="/clouds.webp"
      bookHref="/tickets"
    />
  )
}`,
  },
  usageNote:
    "Sora is a made-up gallery. The menu, the big sentence and the ticket are lists at the top of sky-landing.tsx, and the headlines are in the markup. The scene sits behind the page, so nothing around it can have a background of its own.",
  props: [
    { name: "portraits", about: "One image per card in the ring, each used once. It is sized for about fifteen. Around 9:16 crops the least." },
    { name: "rooms", about: "One full-screen picture each: title, text, a landscape image, and the part to keep in view on narrow screens." },
    { name: "walls", about: "The strips that open: title and a tall image. The first three also appear inside the big sentence." },
    { name: "sky", about: "The background image, cropped to fill the window." },
    { name: "clouds", about: "A wide image with a transparent top. It is used for the scene, the way down and the night." },
    { name: "name", about: "The giant name in the sky, also in the menu, on the ticket and in the footer. Four to six letters look best." },
    { name: "bookHref", about: "Where \"Book a visit\" goes." },
  ],
  notes: [
    "The intro waits for the images to load, but never longer than 4 seconds. The name climbs out of the clouds as the camera lands.",
    "The counter is part of the animation and does not measure the download.",
    "The name stands between the sky and the ring, so portraits pass in front of it and the clouds cover its feet.",
    "Each room pins to the window and steps back as the next one slides over it.",
    "The sentence and the rooms use CSS scroll-driven animations. Browsers without them show the sentence lit and the rooms sliding over each other.",
    "Pointing at a strip opens it, and so does a tap or the Tab key. On phones the strips become a row to swipe through.",
    "Once the page covers the scene, the scene stops.",
    "Its colours are fixed, so it looks the same in light and dark.",
    "To use the scene on its own, import Sky from sky.tsx and put your content after it.",
    "With reduced motion it opens on the finished scene and stays still, without the petals.",
  ],
};
