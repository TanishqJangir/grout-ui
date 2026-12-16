import Link from "next/link";
import { CodeBlock } from "@/components/ui/code-block";
import { componentsIn, categories, registry } from "@/registry";
import { AsciiBanner } from "@/registry/ui/ascii-banner";
import { AsciiCard } from "@/registry/ui/ascii-card";
import { AsciiClouds } from "@/registry/ui/ascii-clouds";
import { Arrow, primaryButton, secondaryButton } from "@/features/homepage/components/buttons";
import { HeroStage } from "./hero-stage";

// The same three components as the preview below, as you would write them.
const code = `import { AsciiBanner } from "@/components/ui/ascii-banner"
import { AsciiCard } from "@/components/ui/ascii-card"
import { AsciiClouds } from "@/components/ui/ascii-clouds"

export function Wall() {
  return (
    <div className="grid grid-cols-1 gap-px bg-border lg:grid-cols-12">
      <div className="bg-background p-8 lg:col-span-7">
        <AsciiBanner word="GROUT" />
      </div>
      <div className="bg-background p-6 lg:col-span-5 lg:row-span-2">
        <AsciiCard
          topLeft="To · You"
          topRight="From · Grout UI"
          bottomLeft="Hello, in five languages"
          bottomRight="Hover the letters"
        >
          <p className="py-3 text-sm">Anything you put here sits below the tear line.</p>
        </AsciiCard>
      </div>
      <AsciiClouds className="h-52 lg:col-span-7" />
    </div>
  )
}`;

export function Hero({ version }: { version: string }) {
  const filled = categories.filter((c) => componentsIn(c).length > 0);

  return (
    <div className="relative">
      {/* A dot grid that fades out under the headline. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(var(--border)_1px,transparent_1px)] [background-size:20px_20px] [mask-image:radial-gradient(ellipse_70%_60%_at_30%_0%,black,transparent)]"
      />
      <div className="relative px-5 pt-14 pb-12 sm:px-10 sm:pt-20 sm:pb-16 lg:pt-24">
        <Link
          href="/component"
          className="rise group inline-flex items-center gap-2.5 rounded-full border border-border bg-background/60 py-1 pr-3 pl-1 text-xs text-muted-foreground backdrop-blur transition-colors hover:border-foreground/20 hover:text-foreground"
        >
          <span className="rounded-full bg-brand/12 px-2 py-0.5 font-mono text-[11px] font-medium text-brand">
            v{version}
          </span>
          {registry.length} components across {filled.length} categories
          <Arrow />
        </Link>

        <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:items-end">
          <h1
            className="rise text-[clamp(2.9rem,8.4vw,7rem)] leading-[0.92] font-semibold tracking-[-0.045em] text-balance lg:col-span-8"
            style={{ animationDelay: "80ms" }}
          >
            Interfaces with{" "}
            <span className="font-mono font-medium tracking-[-0.08em] text-brand">character</span>.
          </h1>
          <div className="rise lg:col-span-4 lg:pb-3" style={{ animationDelay: "180ms" }}>
            <p className="max-w-md text-[15px]/7 text-pretty text-muted-foreground">
              Grout UI is a small library of interactive React components drawn in
              ASCII. Banners that ripple under your cursor, skies that drift, cards
              that morph and project sections that decode into view. Copy one file
              and it is yours.
            </p>
            <div className="mt-7 flex flex-wrap gap-2.5">
              <Link href="/component" className={primaryButton}>
                Explore components
                <Arrow />
              </Link>
              <a href="#get-started" className={secondaryButton}>
                Get started
              </a>
            </div>
          </div>
        </div>
      </div>

      <div className="rise relative border-t border-border" style={{ animationDelay: "300ms" }}>
        <HeroStage
          code={<CodeBlock code={code} title="components/wall.tsx" />}
          preview={
            <div className="grid grid-cols-1 gap-px bg-border lg:grid-cols-12">
              <div className="flex items-center bg-background p-6 sm:p-10 lg:col-span-7">
                <AsciiBanner word="GROUT" className="text-foreground" />
              </div>
              <div className="flex items-center justify-center bg-background p-4 sm:p-8 lg:col-span-5 lg:row-span-2">
                <AsciiCard
                  className="w-full max-w-md"
                  topLeft="To · You"
                  topRight="From · Grout UI"
                  bottomLeft="Hello, in five languages"
                  bottomRight="Hover the letters"
                >
                  <p className="py-3 text-sm text-muted-foreground">
                    Anything you put here sits below the tear line.
                  </p>
                </AsciiCard>
              </div>
              <AsciiClouds className="h-44 sm:h-52 lg:col-span-7" />
            </div>
          }
        />
      </div>
    </div>
  );
}
