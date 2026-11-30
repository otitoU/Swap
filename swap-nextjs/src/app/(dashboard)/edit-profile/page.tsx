"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Camera } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { useProfile } from "@/hooks/use-profile";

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

export default function EditProfilePage() {
  const router = useRouter();
  const { profile, isLoading, updateProfile, uploadPhoto } = useProfile();
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({
    display_name: "",
    full_name: "",
    username: "",
    bio: "",
    city: "",
    timezone: "",
    skills_to_offer: "",
    services_needed: "",
    account_type: "person",
    website: "",
    dm_open: true,
    email_updates: true,
    show_city: true,
  });

  useEffect(() => {
    if (profile) {
      setForm({
        display_name: profile.display_name || "",
        full_name: profile.full_name || "",
        username: profile.username || "",
        bio: profile.bio || "",
        city: profile.city || "",
        timezone: profile.timezone || "",
        skills_to_offer: profile.skills_to_offer || "",
        services_needed: profile.services_needed || "",
        account_type: profile.account_type || "person",
        website: profile.website || "",
        dm_open: profile.dm_open,
        email_updates: profile.email_updates,
        show_city: profile.show_city,
      });
    }
  }, [profile]);

  const update = (field: string, value: unknown) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      await uploadPhoto(file);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile(form);
      router.push(`/profile?uid=${profile?.uid}`);
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) return <LoadingSpinner fullPage />;

  return (
    <div className="max-w-2xl">
      <PageHeader title="Edit Profile" />

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Photo */}
        <div className="flex items-center gap-4">
          <div className="relative">
            <Avatar src={profile?.photo_url} name={profile?.display_name} size="xl" />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="absolute bottom-0 right-0 rounded-full bg-accent p-1.5 text-white hover:bg-accent-hover"
            >
              <Camera className="h-4 w-4" />
            </button>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
          </div>
          {uploading && <span className="text-sm text-text-muted">Uploading...</span>}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input label="Display Name" value={form.display_name} onChange={(e) => update("display_name", e.target.value)} />
          <Input label="Full Name" value={form.full_name} onChange={(e) => update("full_name", e.target.value)} />
        </div>
        <Input label="Username" value={form.username} onChange={(e) => update("username", e.target.value)} />
        <Textarea label="Bio" value={form.bio} onChange={(e) => update("bio", e.target.value)} />

        <div className="grid grid-cols-2 gap-4">
          <Input label="City" value={form.city} onChange={(e) => update("city", e.target.value)} />
          <Select label="Timezone" value={form.timezone} onChange={(e) => update("timezone", e.target.value)} options={timezones} placeholder="Select timezone" />
        </div>

        <Textarea label="Skills You Offer" value={form.skills_to_offer} onChange={(e) => update("skills_to_offer", e.target.value)} />
        <Textarea label="Skills You Need" value={form.services_needed} onChange={(e) => update("services_needed", e.target.value)} />

        <div className="grid grid-cols-2 gap-4">
          <Select
            label="Account Type"
            value={form.account_type}
            onChange={(e) => update("account_type", e.target.value)}
            options={[
              { value: "person", label: "Personal" },
              { value: "business", label: "Business" },
            ]}
          />
          <Input label="Website" value={form.website} onChange={(e) => update("website", e.target.value)} placeholder="https://..." />
        </div>

        {/* Toggles */}
        <div className="space-y-3">
          <label className="flex items-center gap-3 cursor-pointer">
            <input type="checkbox" checked={form.dm_open} onChange={(e) => update("dm_open", e.target.checked)} className="accent-accent h-4 w-4" />
            <span className="text-sm text-text-secondary">Allow direct messages</span>
          </label>
          <label className="flex items-center gap-3 cursor-pointer">
            <input type="checkbox" checked={form.email_updates} onChange={(e) => update("email_updates", e.target.checked)} className="accent-accent h-4 w-4" />
            <span className="text-sm text-text-secondary">Email notifications</span>
          </label>
          <label className="flex items-center gap-3 cursor-pointer">
            <input type="checkbox" checked={form.show_city} onChange={(e) => update("show_city", e.target.checked)} className="accent-accent h-4 w-4" />
            <span className="text-sm text-text-secondary">Show city on profile</span>
          </label>
        </div>

        <div className="flex gap-3 pt-4">
          <Button type="button" variant="secondary" onClick={() => router.back()}>Cancel</Button>
          <Button type="submit" loading={saving} className="flex-1">Save Profile</Button>
        </div>
      </form>
    </div>
  );
}
