"use client";

import Link from "next/link";
import { useAuth } from "@/components/providers/auth-provider";

const linkBase =
  "rounded-full px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-spark";

/** Header actions. Signed-in visitors get a way back into the app. */
export function LandingNav() {
  const { isAuthenticated, isLoading } = useAuth();

  if (!isLoading && isAuthenticated) {
    return (
      <Link href="/dashboard" className={`${linkBase} bg-ink text-stone hover:bg-white`}>
        Open my dashboard
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-1 sm:gap-2">
      <Link href="/login" className={`${linkBase} text-ink hover:bg-paper-deep`}>
        Log in
      </Link>
      <Link href="/signup" className={`${linkBase} bg-ink text-stone hover:bg-white`}>
        Create account
      </Link>
    </div>
  );
}
