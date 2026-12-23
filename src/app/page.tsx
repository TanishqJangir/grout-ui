import type { Metadata } from "next";
import { HomePage } from "@/features/homepage";

const description =
  "Interactive React components, backgrounds, sections and whole landing pages. Copy the source into your project and make it yours.";

// shortcut: no metadataBase or og:image until a production domain and a social image exist.
export const metadata: Metadata = {
  title: "Grout UI · React components to make your own",
  description,
  openGraph: {
    title: "Grout UI · React components to make your own",
    description,
    siteName: "Grout UI",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "Grout UI · React components to make your own",
    description,
  },
};

export default function Home() {
  return <HomePage />;
}
