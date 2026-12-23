import type { Metadata } from "next";
import { FootballCursor } from "@/components/FootballCursor";
import { QueryProvider } from "@/components/QueryProvider";
import { SiteNoticeDialog } from "@/components/SiteNoticeDialog";
import { SmoothScrollProvider } from "@/components/SmoothScrollProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "BookMyTurf — Match Night Under Floodlights",
  description:
    "Search football turfs, pick an hourly slot under the lights, pay online securely, and play.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#050b09] text-[#eef5ef]">
        <QueryProvider>
          <SmoothScrollProvider>
            <FootballCursor />
            <SiteNoticeDialog />
            {children}
          </SmoothScrollProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
