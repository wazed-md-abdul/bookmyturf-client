import { Suspense } from "react";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { ProfileEditorClient } from "@/components/ProfileEditorClient";
import { LoadingState } from "@/components/StateViews";

export default function ProfilePage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#050b09]">
      <Navbar />
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-10 flex-1">
        <Suspense fallback={<LoadingState message="Loading your profile..." />}>
          <ProfileEditorClient />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
