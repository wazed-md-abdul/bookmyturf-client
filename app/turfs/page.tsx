import { Suspense } from "react";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { LoadingState } from "@/components/StateViews";
import { TurfsListClient } from "@/components/TurfsListClient";

export default function TurfsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#050b09]">
      <Navbar />
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-10 flex-1">
        <Suspense fallback={<LoadingState message="Loading turfs..." />}>
          <TurfsListClient />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
