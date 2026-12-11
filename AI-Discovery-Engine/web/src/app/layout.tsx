import type { Metadata } from "next";
import { DM_Sans, JetBrains_Mono } from "next/font/google";
import { AppNav } from "@/components/AppNav";
import { Atmosphere } from "@/components/Atmosphere";
import { ThemeScript } from "@/components/ThemeScript";
import "./globals.css";

/** Clean product sans close to Urban Company’s system UI feel. */
const dmSans = DM_Sans({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "AI Discovery Engine · Urban Company",
  description:
    "Evidence-linked AI discovery workflow for 90-day repeat booking research (Part 1).",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${dmSans.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="app-bg flex min-h-full flex-col text-[var(--foreground)]">
        <ThemeScript />
        <Atmosphere />
        <AppNav />
        <div className="app-content flex flex-1 flex-col">{children}</div>
      </body>
    </html>
  );
}
