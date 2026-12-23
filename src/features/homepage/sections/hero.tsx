import Link from "next/link";
import { arcWaveTeam } from "@/registry/arc-wave-team";
import { ArcWave } from "@/registry/ui/arc-wave";

export function Hero() {
  return (
    <div className="overflow-hidden pt-40 text-center sm:pt-36">
      <h1 className="text-[clamp(3.75rem,10vw,9rem)] leading-[0.9] font-medium tracking-[-0.065em]">Grout UI</h1>
      <p className="mt-6 px-5 text-lg text-balance text-muted-foreground">React components to copy and make your own.</p>
      <Link
        href="/component"
        className="mt-8 inline-flex h-11 items-center rounded-full bg-primary px-6 text-[15px] font-medium text-primary-foreground transition-colors hover:bg-primary/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
      >
        Browse
      </Link>
      {/* The library's own Arc Wave, to drag. */}
      <div className="rise mt-10 h-[clamp(340px,40vw,680px)] text-left sm:mt-4">
        <ArcWave people={arcWaveTeam} label="Arc Wave, a component from the library, with anime portraits" />
      </div>
    </div>
  );
}
