import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { PitchBackdrop } from "@/components/PitchBackdrop";
import { LoadingState } from "@/components/StateViews";

export default function LoginPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#050b09]">
      <Navbar />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center page-enter">
        <div className="hidden lg:flex relative overflow-hidden rounded-3xl border border-[#1d2f27] bg-[#0c1713] p-10 min-h-[480px] flex-col justify-between">
          <PitchBackdrop lit />
          <div className="relative z-10">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#c8ff4d]">
              Match night access
            </p>
            <h2
              className="mt-2 text-5xl uppercase leading-none text-[#eef5ef]"
              style={{ fontFamily: "Anton, sans-serif" }}
            >
              Lights on.
              <br />
              <span className="text-[#c8ff4d]">Pitch ready.</span>
            </h2>
          </div>
          <ul className="relative z-10 space-y-2.5 text-sm text-[#eef5ef]/90">
            <li>• httpOnly session cookie keeps your login safe from scripts.</li>
            <li>• Real-time slot locks prevent double bookings.</li>
            <li>• Track holds, verified payments, and owner approvals.</li>
          </ul>
        </div>

        <div className="flex justify-center">
          <Suspense fallback={<LoadingState message="Loading sign in..." />}>
            <AuthForm mode="login" />
          </Suspense>
        </div>
      </main>
      <Footer />
    </div>
  );
}
