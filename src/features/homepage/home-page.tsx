import { SiteHeader } from "@/components/ui/site-header";
import { SiteNav } from "@/components/ui/site-nav";
import { siteConfig } from "@/lib/site";
import { LibraryCard, LivePreview } from "@/features/component-library";
import { backgrounds, componentHref, landingPages, registry, sections } from "@/registry";
import { Footer } from "./components/footer";
import { Section } from "./components/section";
import { Hero } from "./sections/hero";

const featured = ["reel-slider", "deal-wheel", "clutch", "koi-pond", "stretchable-id-card", "ascii-card"];

export function HomePage() {
  const picks = [...registry, ...backgrounds].filter((doc) => featured.includes(doc.slug));
  picks.sort((a, b) => featured.indexOf(a.slug) - featured.indexOf(b.slug));

  return (
    <>
      <div className="fixed inset-x-0 top-0 z-40 bg-background/75 backdrop-blur-xl">
        <SiteHeader />
        {/* Too narrow for the header's links, so they get a row of their own. */}
        <SiteNav className="flex justify-center-safe overflow-x-auto pb-2 [scrollbar-width:none] md:hidden" />
      </div>
      <main className="flex-1">
        <Hero />

        <Section title="Components" href="/component">
          <div className="grid gap-x-5 gap-y-8 md:grid-cols-2">
            {picks.map((doc) => (
              <LibraryCard key={doc.slug} href={componentHref(doc)} title={doc.name}>
                <LivePreview name={doc.name} href={componentHref(doc)} />
              </LibraryCard>
            ))}
          </div>
        </Section>

        <Section title="Landing pages" href="/landing-page">
          <div className="grid gap-8">
            {landingPages.slice(0, 2).map((doc) => (
              <LibraryCard key={doc.slug} href={componentHref(doc)} title={doc.name} ratio="aspect-[16/10] sm:aspect-[2/1]">
                <LivePreview name={doc.name} href={componentHref(doc)} />
              </LibraryCard>
            ))}
          </div>
        </Section>

        <Section title="Sections" href="/section">
          <div className="grid gap-x-5 gap-y-8 md:grid-cols-3">
            {sections.slice(0, 3).map((doc) => (
              <LibraryCard key={doc.slug} href={componentHref(doc)} title={doc.name}>
                <LivePreview name={doc.name} href={componentHref(doc)} />
              </LibraryCard>
            ))}
          </div>
        </Section>
      </main>
      <Footer version={siteConfig.version} />
    </>
  );
}
