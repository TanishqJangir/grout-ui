import Link from "next/link";
import { AsciiFlowTrail } from "@/registry/ui/ascii-flow-trail";
import { Arrow, primaryButton, secondaryButton } from "@/features/homepage/components/buttons";

export function Outro() {
  return (
    <div className="relative isolate overflow-hidden">
      <AsciiFlowTrail
        className="absolute! inset-0 h-full! text-muted-foreground"
        opacity={55}
        trackMouse={55}
      />
      <div className="pointer-events-none relative flex min-h-[440px] flex-col items-center justify-center px-5 py-20 text-center sm:min-h-[520px]">
        <p className="font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
          Draw on this tile
        </p>
        <h2 className="mt-5 max-w-3xl text-[clamp(2.4rem,6vw,4.75rem)] leading-[0.95] font-semibold tracking-[-0.045em] text-balance">
          Set the first tile.
        </h2>
        <p className="mt-5 max-w-md text-[15px]/7 text-pretty text-muted-foreground">
          Pick a component, copy one file and build the rest of the wall around it.
        </p>
        <div className="pointer-events-auto mt-8 flex flex-wrap justify-center gap-2.5">
          <Link href="/component" className={primaryButton}>
            Explore components
            <Arrow />
          </Link>
          <a href="#top" className={secondaryButton}>
            Back to top
          </a>
        </div>
      </div>
    </div>
  );
}
