import { Suspense } from "react";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { PlayerDashboardClient } from "@/components/PlayerDashboardClient";
import { LoadingState } from "@/components/StateViews";

export default function PlayerDashboardPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#050b09]">
      <Navbar />
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-10 flex-1">
        <Suspense fallback={<LoadingState message="Loading player dashboard..." />}>
          <PlayerDashboardClient />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
