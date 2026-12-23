import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { PitchBackdrop } from "@/components/PitchBackdrop";
import { LoadingState } from "@/components/StateViews";

export default function RegisterPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#050b09]">
      <Navbar />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center page-enter">
        <div className="hidden lg:flex relative overflow-hidden rounded-3xl border border-[#1d2f27] bg-[#0c1713] p-10 min-h-[520px] flex-col justify-between">
          <PitchBackdrop />
          <div className="relative z-10">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#c8ff4d]">
              One account
            </p>
            <h2
              className="mt-2 text-5xl uppercase leading-none text-[#eef5ef]"
              style={{ fontFamily: "Anton, sans-serif" }}
            >
              Book fast.
              <br />
              <span className="text-[#fff4cf]">Play more.</span>
            </h2>
          </div>
          <ul className="relative z-10 space-y-2.5 text-sm text-[#eef5ef]/90">
            <li>• Sign up in seconds and start booking right away.</li>
            <li>• Own a turf? Ask our admin team for owner access.</li>
            <li>• Plans changed? Cancel your booking anytime.</li>
          </ul>
        </div>

        <div className="flex justify-center">
          <Suspense fallback={<LoadingState message="Loading registration..." />}>
            <AuthForm mode="register" />
          </Suspense>
        </div>
      </main>
      <Footer />
    </div>
  );
}
