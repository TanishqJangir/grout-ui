import { plainRequirements } from "@/registry/constants";
import type { ComponentDoc } from "@/registry/types";

export const pricingCards: ComponentDoc = {
  slug: "pricing-cards",
  name: "Pricing Cards",
  component: "PricingCards",
  category: "Cards",
  description:
    "Plan cards with a price panel on top and an icon list of what is included below, one featured in chili red.",
  isNew: true,
  imageOnly: true,
  hint: "Hover the buttons",
  files: ["pricing-cards.tsx"],
  dependencies: [],
  requirements: plainRequirements,
  usage: {
    intro:
      "Import PricingCards and its types, describe your plans, then render them. Each feature line takes one of the built-in icon names.",
    imports: `import {
  PricingCards,
  type PricingPlan,
} from "@/components/ui/pricing-cards"`,
    example: `const plans: PricingPlan[] = [
  {
    name: "Launch",
    description: "A premium one-page website that helps you stand out online.",
    price: "$1119",
    priceNote: "starting price",
    button: "Start your project",
    href: "/contact",
    details: ["Typical delivery: 7 to 10 days"],
    features: [
      { icon: "browser", text: "1 custom landing page" },
      { icon: "rocket", text: "Deployment included" },
    ],
    addOn: "Extra page $200",
  },
  {
    name: "Startup",
    description: "Everything needed for a real company website.",
    price: "$2999",
    priceNote: "starting price",
    button: "Build with me",
    href: "/contact",
    featured: true,
    features: [
      { icon: "files", text: "4 to 6 custom pages" },
      { icon: "database", text: "CMS integration" },
    ],
    plus: "Everything in Launch",
  },
]


export function Pricing() {
  return <PricingCards plans={plans} />
}`,
  },
  usageNote:
    "One to three plans sit side by side on large screens and stack on small ones. Mark one plan featured for the red card with the Most popular badge. Colors follow the page theme.",
  props: [
    {
      name: "plans",
      about:
        "One card each: name, description, price, button, href and features, plus optional priceNote, featured, details, plus and addOn.",
    },
    { name: "className", about: "Classes for the wrapper." },
  ],
  notes: [
    "The buttons are plain links, so they work without JavaScript.",
    "Feature icons are inline SVG and hidden from screen readers; the text carries the meaning.",
    "The featured card keeps white text in both themes.",
  ],
};
