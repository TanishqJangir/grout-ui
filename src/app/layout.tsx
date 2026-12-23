import type { Metadata } from "next";
// Self-hosted, so dev/build never needs to reach fonts.googleapis.com.
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";

export const metadata: Metadata = {
  title: "Grout UI",
  description: "React components to copy and make your own.",
  applicationName: "Grout UI",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      // Dark is the site's own look; the toggle switches it.
      data-theme="dark"
      // The theme toggle and the docs preview set data-theme on this element.
      suppressHydrationWarning
      className={`${GeistSans.variable} ${GeistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
