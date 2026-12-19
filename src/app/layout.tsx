import type { Metadata } from "next";
// Self-hosted, so dev/build never needs to reach fonts.googleapis.com.
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";

export const metadata: Metadata = {
  title: "Grout UI",
  description: "Interactive React components drawn in ASCII.",
  applicationName: "Grout UI",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      // The theme toggle and the docs preview set data-theme on this element.
      suppressHydrationWarning
      className={`${GeistSans.variable} ${GeistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
