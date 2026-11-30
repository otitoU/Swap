"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Tag } from "@/components/ui/tag";
import { useMySkills } from "@/hooks/use-skills";

const categories = [
  "Technology", "Design", "Music", "Language", "Business",
  "Fitness", "Cooking", "Writing", "Photography", "Other",
].map((c) => ({ value: c, label: c }));

const difficulties = [
  { value: "Beginner", label: "Beginner" },
  { value: "Intermediate", label: "Intermediate" },
  { value: "Advanced", label: "Advanced" },
];

const deliveryOptions = [
  { value: "Remote Only", label: "Remote Only" },
  { value: "In Person", label: "In Person" },
  { value: "Both", label: "Both" },
];

export default function PostSkillPage() {
  const router = useRouter();
  const { createSkill } = useMySkills();
  const [saving, setSaving] = useState(false);
  const [tagInput, setTagInput] = useState("");
  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "",
    difficulty: "",
    estimated_hours: 1,
    delivery: "Remote Only",
    tags: [] as string[],
    deliverables: [] as string[],
    swap_for: "",
  });

  const update = (field: string, value: unknown) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const addTag = () => {
    const tag = tagInput.trim();
    if (tag && !form.tags.includes(tag)) {
      update("tags", [...form.tags, tag]);
      setTagInput("");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await createSkill(form);
      router.push("/my-skills");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl">
      <PageHeader title="Post a Skill" description="Share a skill you can offer for swapping." />

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Title"
          value={form.title}
          onChange={(e) => update("title", e.target.value)}
          placeholder="e.g., Web Development with React"
          required
        />
        <Textarea
          label="Description"
          value={form.description}
          onChange={(e) => update("description", e.target.value)}
          placeholder="Describe what you'll teach or deliver..."
          required
        />
        <div className="grid grid-cols-2 gap-4">
          <Select
            label="Category"
            value={form.category}
            onChange={(e) => update("category", e.target.value)}
            options={categories}
            placeholder="Select category"
            required
          />
          <Select
            label="Difficulty"
            value={form.difficulty}
            onChange={(e) => update("difficulty", e.target.value)}
            options={difficulties}
            placeholder="Select level"
            required
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Estimated Hours"
            type="number"
            min={0.5}
            max={100}
            step={0.5}
            value={form.estimated_hours}
            onChange={(e) => update("estimated_hours", parseFloat(e.target.value))}
          />
          <Select
            label="Delivery"
            value={form.delivery}
            onChange={(e) => update("delivery", e.target.value)}
            options={deliveryOptions}
          />
        </div>

        {/* Tags */}
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-text-secondary">Tags</label>
          <div className="flex gap-2">
            <Input
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addTag(); } }}
              placeholder="Add a tag and press Enter"
            />
            <Button type="button" variant="secondary" onClick={addTag}>Add</Button>
          </div>
          {form.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {form.tags.map((tag) => (
                <Tag key={tag} onRemove={() => update("tags", form.tags.filter((t) => t !== tag))}>
                  {tag}
                </Tag>
              ))}
            </div>
          )}
        </div>

        <Input
          label="What do you want in return?"
          value={form.swap_for}
          onChange={(e) => update("swap_for", e.target.value)}
          placeholder="e.g., Guitar lessons, Spanish tutoring"
        />

        <div className="pt-4">
          <Button type="submit" loading={saving} className="w-full">
            Post Skill
          </Button>
        </div>
      </form>
    </div>
  );
}
