import type { ComponentDoc } from "@/registry/types";

export const globeOrb: ComponentDoc = {
  slug: "globe-orb",
  name: "Globe Orb",
  component: "GlobeOrb",
  category: "Elements",
  description:
    "A glass globe pinned to the bottom-left corner, its lattice turning slowly, that spins up its T monogram like a coin on hover.",
  isNew: true,
  hint: "Hover the globe to spin it",
  files: ["orb-shader.ts", "globe-orb.tsx"],
  dependencies: [],
  requirements:
    "Next.js, React and Tailwind CSS v4, plus a cn helper at @/lib/utils. It draws with WebGL2 and falls back to CSS and SVG without it.",
  usage: {
    intro: "Import GlobeOrb and render it once. It pins itself to the bottom-left corner of the screen.",
    imports: `import { GlobeOrb } from "@/components/ui/globe-orb"`,
    example: `export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <GlobeOrb href="/" />
    </>
  )
}`,
  },
  usageNote:
    "The glass refracts the colour of the nearest ancestor with an opaque background, so it suits a plain dark page. It is hidden below 650px wide, and below 1000px in portrait.",
  props: [
    { name: "href", about: "Where a click goes, through the Next.js router." },
    { name: "speed", about: "How fast the globe turns on its own, in turns a minute. 0 keeps it still, and a negative number turns it the other way." },
    { name: "hoverSpeed", about: "How fast it spins up to on hover, in turns a minute. 0 turns the hover spin off, and a negative number spins it the other way." },
    { name: "spinLogo", about: "Whether the T in the middle spins too on hover. Off, it stays face on while the globe spins around it." },
  ],
  notes: [
    "At rest the lattice turns once every 24 seconds. Under a mouse pointer or keyboard focus the globe and its T spin up towards 8 turns a second with motion blur, and the glass darkens.",
    "On leave a critically damped spring carries the spin on to the next whole turn, so the T always lands face on. Its stem and dot are chili red. The lines and crossbar are cream on a dark page and near black on a light one, and follow a theme switch.",
    "Pressing shrinks the ball a little and it springs back on release. It fades and swells in half a second after load.",
    "With reduced motion nothing spins; the darkening on hover remains.",
  ],
};
