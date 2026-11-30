"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/auth-provider";
import { useProfile } from "@/hooks/use-profile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { LoadingSpinner } from "@/components/ui/loading-spinner";

const steps = ["Basics", "Skills", "Preferences", "Done"];

const timezones = [
  { value: "America/New_York", label: "Eastern Time (ET)" },
  { value: "America/Chicago", label: "Central Time (CT)" },
  { value: "America/Denver", label: "Mountain Time (MT)" },
  { value: "America/Los_Angeles", label: "Pacific Time (PT)" },
  { value: "Europe/London", label: "GMT / London" },
  { value: "Europe/Paris", label: "CET / Paris" },
  { value: "Asia/Tokyo", label: "JST / Tokyo" },
  { value: "Australia/Sydney", label: "AEST / Sydney" },
];

export default function OnboardingPage() {
  const router = useRouter();
  const { user, uid, email, isAuthenticated, isLoading: authLoading } = useAuth();
  const { upsertProfile } = useProfile();

  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const signupName = (user?.user_metadata?.full_name as string | undefined) ?? "";
  const [form, setForm] = useState({
    display_name: signupName,
    full_name: signupName,
    username: "",
    bio: "",
    city: "",
    timezone: "",
    skills_to_offer: "",
    services_needed: "",
    account_type: "person",
  });

  const update = (field: string, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleFinish = async () => {
    if (!uid || !email) return;
    setSaving(true);
    setError(null);
    try {
      await upsertProfile({
        uid,
        email,
        ...form,
      });
      router.replace("/dashboard");
    } catch (e) {
      console.error("Onboarding failed:", e);
      setError("We could not save your profile. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    if (!authLoading && !isAuthenticated) router.replace("/login");
  }, [authLoading, isAuthenticated, router]);

  if (authLoading || !isAuthenticated) return <LoadingSpinner fullPage />;

  return (
    <div className="space-y-8">
      {/* Progress */}
      <div className="text-center">
        <h1 className="text-2xl font-bold text-text-primary mb-2">Set up your profile</h1>
        <p className="text-sm text-text-muted">Step {step + 1} of {steps.length}</p>
        <div className="flex gap-2 mt-4">
          {steps.map((_, i) => (
            <div
              key={i}
              className={`h-1 flex-1 rounded-full ${i <= step ? "bg-accent" : "bg-border"}`}
            />
          ))}
        </div>
      </div>

      {/* Step content */}
      <div className="rounded-xl border border-border bg-bg-card p-6 space-y-4">
        {step === 0 && (
          <>
            <Input
              label="Display Name"
              value={form.display_name}
              onChange={(e) => update("display_name", e.target.value)}
              placeholder="How you want to be known"
            />
            <Input
              label="Full Name"
              value={form.full_name}
              onChange={(e) => update("full_name", e.target.value)}
              placeholder="Your full name"
            />
            <Input
              label="Username"
              value={form.username}
              onChange={(e) => update("username", e.target.value)}
              placeholder="unique_username"
            />
            <Textarea
              label="Bio"
              value={form.bio}
              onChange={(e) => update("bio", e.target.value)}
              placeholder="Tell us about yourself..."
            />
          </>
        )}

        {step === 1 && (
          <>
            <Textarea
              label="Skills You Can Offer"
              value={form.skills_to_offer}
              onChange={(e) => update("skills_to_offer", e.target.value)}
              placeholder="e.g., Python programming, guitar lessons, graphic design..."
            />
            <Textarea
              label="Skills You Want to Learn"
              value={form.services_needed}
              onChange={(e) => update("services_needed", e.target.value)}
              placeholder="e.g., Spanish language, photography, cooking..."
            />
          </>
        )}

        {step === 2 && (
          <>
            <Input
              label="City"
              value={form.city}
              onChange={(e) => update("city", e.target.value)}
              placeholder="Your city"
            />
            <Select
              label="Timezone"
              value={form.timezone}
              onChange={(e) => update("timezone", e.target.value)}
              options={timezones}
              placeholder="Select your timezone"
            />
            <Select
              label="Account Type"
              value={form.account_type}
              onChange={(e) => update("account_type", e.target.value)}
              options={[
                { value: "person", label: "Personal" },
                { value: "business", label: "Business" },
              ]}
            />
          </>
        )}

        {step === 3 && (
          <div className="text-center py-6">
            <div className="text-4xl mb-4">&#127881;</div>
            <h2 className="text-xl font-semibold text-text-primary mb-2">
              You&apos;re all set!
            </h2>
            <p className="text-text-muted">
              Your profile is ready. Let&apos;s start swapping skills!
            </p>
          </div>
        )}
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-error/10 px-3 py-2 text-sm text-error">
          {error}
        </p>
      )}

      {/* Navigation */}
      <div className="flex justify-between">
        <Button
          variant="ghost"
          onClick={() => setStep((s) => s - 1)}
          disabled={step === 0}
        >
          Back
        </Button>
        {step < steps.length - 1 ? (
          <Button onClick={() => setStep((s) => s + 1)}>Next</Button>
        ) : (
          <Button onClick={handleFinish} loading={saving}>
            Go to Dashboard
          </Button>
        )}
      </div>
    </div>
  );
}
