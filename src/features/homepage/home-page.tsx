import { siteConfig } from "@/lib/site";
import { Footer } from "./components/footer";
import { Header } from "./components/header";
import { frame, Section } from "./components/section";
import { GetStarted } from "./sections/get-started";
import { Hero } from "./sections/hero";
import { LibrarySection } from "./sections/library-section";
import { Outro } from "./sections/outro";
import { Principles } from "./sections/principles";

export function HomePage() {
  return (
    <>
      <Header version={siteConfig.version} />
      <main id="top" className="flex-1 scroll-mt-14">
        <div className={frame}>
          <Hero version={siteConfig.version} />

          <Section id="library" label="Component library">
            <LibrarySection />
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
      <Footer version={siteConfig.version} />
    </>
  );
}
