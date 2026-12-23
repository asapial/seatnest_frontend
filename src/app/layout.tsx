import type { Metadata, Viewport } from "next";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/instrument-sans";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import { Providers } from "@/components/providers";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: {
    default: "SeatNest — find your hostel seat",
    template: "%s · SeatNest",
  },
  description:
    "SeatNest helps students find verified hostel rooms, hold a seat in minutes and pay without the group-chat chase. Managers get one calm dashboard for rooms, seats and approvals.",
  applicationName: "SeatNest",
  keywords: ["hostel", "student housing", "rooms", "seat booking", "SeatNest"],
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1e4d3b",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full">
      <body className="flex min-h-full flex-col bg-paper text-ink antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
