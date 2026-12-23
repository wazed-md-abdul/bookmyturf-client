import Link from "next/link";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { PitchBackdrop } from "@/components/PitchBackdrop";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col bg-[#050b09]">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="relative overflow-hidden w-full max-w-2xl rounded-3xl border border-[#1d2f27] bg-[#0c1713] p-10 sm:p-14 text-center">
          <PitchBackdrop />
          <div className="relative z-10">
            <p className="text-[11px] font-bold uppercase tracking-[0.26em] text-[#c8ff4d]">
              Ball out of play
            </p>
            <h1
              className="scoreboard-num mt-2 text-8xl sm:text-9xl text-[#fff4cf] leading-none"
            >
              404
            </h1>
            <p
              className="mt-2 text-2xl sm:text-3xl uppercase text-[#eef5ef]"
              style={{ fontFamily: "Anton, sans-serif" }}
            >
              That pitch doesn&apos;t exist
            </p>
            <p className="mt-3 text-sm text-[#c3d3ca] max-w-md mx-auto">
              The page you were looking for may have moved or been removed. Head
              back to the stadium to pick an open slot.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/"
                className="rounded-full bg-[#c8ff4d] px-7 py-3 text-sm font-bold text-[#0a1400] hover:brightness-95"
              >
                Back to home
              </Link>
              <Link
                href="/turfs"
                className="rounded-full border border-[#1d2f27] bg-[#050b09]/85 px-7 py-3 text-sm font-semibold text-[#eef5ef] hover:border-[#c8ff4d]"
              >
                Browse turfs
              </Link>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
