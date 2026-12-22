import type { Metadata } from "next";
import { QueryProvider } from "@/components/QueryProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "BookMyTurf — Book Football Turfs by the Hour",
  description: "Search football turfs, pick an hourly slot, pay online, and play.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#050b09] text-[#eef5ef]">
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
