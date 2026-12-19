import type { Metadata } from "next";
import { Footer } from "@/features/homepage/components/footer";
import { Header } from "@/features/homepage/components/header";
import { frame } from "@/features/homepage/components/section";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "Landing pages - Grout UI",
  description: "Full landing pages built with Grout UI.",
};

export default function LandingPagesPage() {
  return (
    <>
      <Header version={siteConfig.version} />
      <main className="flex flex-1 flex-col">
        <div className={`${frame} flex-1 px-5 py-16 sm:px-10`}>
          <h1 className="text-2xl font-semibold tracking-tight">Landing pages</h1>
          <p className="mt-1 text-sm text-muted-foreground">Coming soon.</p>
        </div>
      </main>
      <Footer version={siteConfig.version} />
    </>
  );
}
