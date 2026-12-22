import { Navbar } from "@/components/Navbar";
import { TurfDetailClient } from "@/components/TurfDetailClient";

export default async function TurfDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <div className="min-h-screen flex flex-col bg-[#050b09]">
      <Navbar />
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-10 flex-1">
        <TurfDetailClient turfId={id} />
      </main>
    </div>
  );
}
