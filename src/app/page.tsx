import type { Metadata } from "next";
import Link from "next/link";
import pkg from "../../package.json";
import { categories, docs, hrefOf, type ComponentDoc } from "./component/data";
import { Arrow, Eyebrow, Footer, Header, Section, frame } from "./_home/chrome";
import { Hero } from "./_home/hero";
import { Library } from "./_home/library";
import { GetStarted, Outro, Principles } from "./_home/sections";

const description =
  "Interactive React components drawn in ASCII: banners, skies, cards and project sections. Copy the source into your project and make it yours.";

// shortcut: no metadataBase or og:image until a production domain and a social image exist.
export const metadata: Metadata = {
  title: "Grout UI · Interfaces with character",
  description,
  openGraph: {
    title: "Grout UI · Interfaces with character",
    description,
    siteName: "Grout UI",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "Grout UI · Interfaces with character",
    description,
  },
};

// One line per category; the Record type makes a new category fail to build until it has one.
const categoryAbout: Record<ComponentDoc["category"], string> = {
  Effects: "Type and texture that answer the cursor.",
  Backgrounds: "Living surfaces to set content on.",
  Cards: "Self-contained pieces with motion built in.",
  Sections: "Whole page sections for showing your work.",
};

export default function Home() {
  const libraryCategories = categories
    .map((name) => {
      const members = docs.filter((doc) => doc.category === name);
      return { name, about: categoryAbout[name], count: members.length, icons: members.map((d) => d.icon) };
    })
    .filter((c) => c.count > 0);

  return (
    <>
      <Header version={pkg.version} />
      <main id="top" className="flex-1 scroll-mt-14">
        <div className={frame}>
          <Hero version={pkg.version} />

          <Section id="library" label="Component library">
            <div className="reveal flex flex-col gap-6 px-5 pt-14 pb-10 sm:px-10 sm:pt-20 md:flex-row md:items-end">
              <div>
                <Eyebrow index="02">Library</Eyebrow>
                <h2 className="mt-5 max-w-2xl text-4xl leading-[1.02] font-semibold tracking-[-0.035em] text-balance sm:text-5xl">
                  Every tile is live.
                </h2>
                <p className="mt-4 max-w-xl text-[15px]/7 text-pretty text-muted-foreground">
                  These are the real components, not screenshots. Hover, draw,
                  scroll and click inside them, flip a tile to light or dark, then
                  open the docs to install.
                </p>
              </div>
              <Link
                href="/component"
                className="group inline-flex shrink-0 items-center gap-1.5 text-sm font-medium underline-offset-4 hover:underline md:ml-auto"
              >
                All {docs.length} components
                <Arrow />
              </Link>
            </div>
            <Library
              categories={libraryCategories}
              items={docs.map((doc) => ({
                slug: doc.slug,
                name: doc.name,
                category: doc.category,
                description: doc.description,
                hint: doc.hint,
                icon: doc.icon,
                href: hrefOf(doc),
              }))}
            />
          </Section>

          <Section label="Principles">
            <Principles />
          </Section>

          <Section id="get-started" label="Get started">
            <GetStarted />
          </Section>

          <Section label="Explore components">
            <Outro />
          </Section>
        </div>
      </main>
      <Footer version={pkg.version} />
    </>
  );
}
