import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AppNav } from "@/components/AppNav";
import { Atmosphere } from "@/components/Atmosphere";
import { ThemeScript } from "@/components/ThemeScript";
import "./globals.css";

const geist = Geist({
  variable: "--font-body",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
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
      className={`${geist.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="app-bg flex min-h-full flex-col text-[var(--foreground)]">
        <ThemeScript />
        <Atmosphere />
        <AppNav />
        <div className="flex flex-1 flex-col">{children}</div>
      </body>
    </html>
  );
}
