import type { Metadata, Viewport } from "next";
import { BottomNav } from "@/components/BottomNav";
import { PwaRegister } from "@/components/PwaRegister";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Crumb — Homebaker Order & Ingredient Planner",
    template: "%s · Crumb",
  },
  description:
    "Mobile-first order dashboard, automatic ingredient aggregator, recipe manager, and pantry tracker for homebakers.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Crumb",
  },
  icons: {
    icon: "/icons/icon.svg",
    apple: "/icons/icon.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#C25E2E",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased bg-cream text-cocoa">
        <PwaRegister />
        <div className="min-h-dvh pb-24">{children}</div>
        <BottomNav />
      </body>
    </html>
  );
}
