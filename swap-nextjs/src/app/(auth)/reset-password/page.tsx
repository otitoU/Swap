"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { AuthHeader, FormMessage, errorMessage } from "@/components/features/auth-form";

export default function ResetPasswordPage() {
  const { isAuthenticated, isLoading, updatePassword } = useAuth();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("Use at least 8 characters for your password.");
      return;
    }
    setSubmitting(true);
    try {
      await updatePassword(password);
      router.replace("/dashboard");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading) return <LoadingSpinner fullPage />;

  // The reset email link signs the user in; without it there is nothing to update.
  if (!isAuthenticated) {
    return (
      <div className="w-full max-w-sm space-y-6 text-center">
        <AuthHeader subtitle="This reset link is invalid or has expired." />
        <Link href="/forgot-password" className="text-sm text-accent-ink hover:underline">
          Request a new link
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full max-w-sm space-y-6">
      <AuthHeader subtitle="Choose a new password." />
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="New password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <FormMessage error={error} />
        <Button type="submit" className="w-full" size="lg" loading={submitting}>
          Save password
        </Button>
      </form>
    </div>
  );
}
