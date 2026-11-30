"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { AuthHeader, FormMessage, GoogleButton, errorMessage } from "@/components/features/auth-form";

export default function LoginPage() {
  const { isAuthenticated, isLoading, signInWithPassword, signInWithGoogle } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace("/dashboard");
    }
  }, [isLoading, isAuthenticated, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await signInWithPassword(email, password);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading) return <LoadingSpinner fullPage />;

  return (
    <div className="w-full max-w-sm space-y-6">
      <AuthHeader subtitle="Welcome back. Sign in to keep swapping." />

      <GoogleButton onClick={() => signInWithGoogle().catch((err) => setError(errorMessage(err)))} />

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Input
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <FormMessage error={error} />
        <Button type="submit" className="w-full" size="lg" loading={submitting}>
          Log in
        </Button>
      </form>

      <div className="space-y-2 text-center text-sm text-text-muted">
        <p>
          <Link href="/forgot-password" className="text-accent-ink hover:underline">
            Forgot your password?
          </Link>
        </p>
        <p>
          New to $wap?{" "}
          <Link href="/signup" className="text-accent-ink hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
