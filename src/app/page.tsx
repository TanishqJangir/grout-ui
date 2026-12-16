import type { Metadata } from "next";
import { HomePage } from "@/features/homepage";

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

export default function Home() {
  return <HomePage />;
}
