"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { AuthHeader, FormMessage, GoogleButton, errorMessage } from "@/components/features/auth-form";

export default function SignupPage() {
  const { isAuthenticated, isLoading, signUpWithPassword, signInWithGoogle } = useAuth();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkEmail, setCheckEmail] = useState(false);

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace("/onboarding");
    }
  }, [isLoading, isAuthenticated, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("Use at least 8 characters for your password.");
      return;
    }
    setSubmitting(true);
    try {
      const needsConfirmation = await signUpWithPassword(email, password, name);
      if (needsConfirmation) setCheckEmail(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading) return <LoadingSpinner fullPage />;

  if (checkEmail) {
    return (
      <div className="w-full max-w-sm space-y-6 text-center">
        <AuthHeader subtitle="Check your email" />
        <p className="text-sm text-text-secondary">
          We sent a confirmation link to <span className="text-text-primary">{email}</span>. Open it
          to finish creating your account.
        </p>
        <Link href="/login" className="text-sm text-accent-ink hover:underline">
          Back to login
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full max-w-sm space-y-6">
      <AuthHeader subtitle="Create your free account and start trading skills." />

      <GoogleButton onClick={() => signInWithGoogle().catch((err) => setError(errorMessage(err)))} />

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Your name"
          autoComplete="name"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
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
          autoComplete="new-password"
          required
          minLength={8}
          placeholder="At least 8 characters"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <FormMessage error={error} />
        <Button type="submit" className="w-full" size="lg" loading={submitting}>
          Create account
        </Button>
      </form>

      <p className="text-center text-sm text-text-muted">
        Already have an account?{" "}
        <Link href="/login" className="text-accent-ink hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
