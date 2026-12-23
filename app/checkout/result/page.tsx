import { Suspense } from "react";
import { CheckoutResultClient } from "@/components/CheckoutResultClient";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { LoadingState } from "@/components/StateViews";

export default function CheckoutResultPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#050b09]">
      <Navbar />
      <main className="flex-1 flex items-center justify-center w-full px-4 sm:px-6 py-12">
        <Suspense fallback={<LoadingState message="Checking payment status..." />}>
          <CheckoutResultClient />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
