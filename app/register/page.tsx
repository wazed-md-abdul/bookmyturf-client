import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";
import { Navbar } from "@/components/Navbar";
import { LoadingState } from "@/components/StateViews";

export default function RegisterPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#050b09]">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <Suspense fallback={<LoadingState message="Loading registration..." />}>
          <AuthForm mode="register" />
        </Suspense>
      </main>
    </div>
  );
}
