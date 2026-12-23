import { Suspense } from "react";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { LoadingState } from "@/components/StateViews";
import { TurfDetailClient } from "@/components/TurfDetailClient";

async function TurfDetailLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <TurfDetailClient turfId={id} />;
}

export default function TurfDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-[#050b09]">
      <Navbar />
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-10 flex-1">
        <Suspense fallback={<LoadingState message="Loading turf details..." />}>
          <TurfDetailLoader params={params} />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
