"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/components/providers/auth-provider";
import { Sidebar } from "@/components/layout/sidebar";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { useProfile } from "@/hooks/use-profile";
import { ApiError } from "@/lib/api";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const { profile, error: profileError } = useProfile();
  // New accounts (including first Google sign-in) have no profile until onboarding.
  const needsOnboarding = profileError instanceof ApiError && profileError.status === 404;

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/login");
    } else if (needsOnboarding) {
      router.replace("/onboarding");
    }
  }, [isLoading, isAuthenticated, needsOnboarding, router]);

  if (isLoading || (isAuthenticated && !profile && !profileError)) return <LoadingSpinner fullPage />;
  if (!isAuthenticated || needsOnboarding) return null;

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 ml-60 p-6 lg:p-8">
        {children}
      </main>
    </div>
  );
}
