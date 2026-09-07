import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Archivo_Black, Montserrat, Geist_Mono } from "next/font/google";
import "./globals.css";
import { PageCanvas } from "@/components/page-canvas";
import { RevealProvider } from "@/components/reveal";

const montserrat = Montserrat({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

/**
 * The display face: one weight, very heavy, uppercase.
 *
 * It carries the wordmark and the headlines and nothing else. Body copy stays
 * on Montserrat, because a face this heavy is a shout and a paragraph of
 * shouting is unreadable.
 */
const archivoBlack = Archivo_Black({
  variable: "--font-display",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "RCRUT, swipe your way to the right hire", template: "%s · RCRUT" },
  description:
    "Swipe based job matching. Candidates build one rich profile. Each open role gets its own account and sees only the people who fit it.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "RCRUT", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
};

/**
 * Runs before first paint, flagging that JavaScript is available so scroll
 * reveal can hide elements without a flash. Without JS the class never lands
 * and every element renders visible, which is what crawlers get too.
 */
const BOOT_SCRIPT = `document.documentElement.classList.add("js");`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      dir="ltr"
      // The boot script adds the js class before React hydrates, so the
      // server HTML and the client tree legitimately differ on this node.
      suppressHydrationWarning
      className={`${montserrat.variable} ${archivoBlack.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Script id="rcrut-boot" strategy="beforeInteractive">
          {BOOT_SCRIPT}
        </Script>
        <PageCanvas />
        <RevealProvider />
        {children}
      </body>
    </html>
  );
}
