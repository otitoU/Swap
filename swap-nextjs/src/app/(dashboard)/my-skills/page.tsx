"use client";

import Link from "next/link";
import { PlusCircle, Lightbulb, Trash2, Pencil } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tag } from "@/components/ui/tag";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { useMySkills } from "@/hooks/use-skills";
import { useState } from "react";

export default function MySkillsPage() {
  const { skills, isLoading, deleteSkill } = useMySkills();
  const [deleting, setDeleting] = useState<string | null>(null);

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this skill?")) return;
    setDeleting(id);
    try {
      await deleteSkill(id);
    } finally {
      setDeleting(null);
    }
  };

  if (isLoading) return <LoadingSpinner fullPage />;

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader
        title="My Skills"
        description="Skills you've posted for swapping."
        action={
          <Link href="/post-skill">
            <Button><PlusCircle className="h-4 w-4" /> Post New Skill</Button>
          </Link>
        }
      />

      {skills.length === 0 ? (
        <EmptyState
          icon={Lightbulb}
          title="No skills posted yet"
          description="Post a skill you can offer and start receiving swap requests."
          action={
            <Link href="/post-skill">
              <Button><PlusCircle className="h-4 w-4" /> Post Skill</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {skills.map((skill) => (
            <Card key={skill.id} className="space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold text-text-primary">{skill.title}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge>{skill.category}</Badge>
                    <Badge variant="accent">{skill.difficulty}</Badge>
                    <span className="text-xs text-text-muted">{skill.estimated_hours}h</span>
                  </div>
                </div>
                <div className="flex gap-1">
                  <Link href={`/post-skill/edit?id=${skill.id}`}>
                    <Button variant="ghost" size="sm"><Pencil className="h-4 w-4" /></Button>
                  </Link>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(skill.id)}
                    loading={deleting === skill.id}
                  >
                    <Trash2 className="h-4 w-4 text-error" />
                  </Button>
                </div>
              </div>
              <p className="text-sm text-text-secondary">{skill.description}</p>
              {skill.tags.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {skill.tags.map((tag) => (
                    <Tag key={tag}>{tag}</Tag>
                  ))}
                </div>
              )}
              {skill.swap_for && (
                <p className="text-sm text-text-muted">
                  <span className="font-medium">Looking for:</span> {skill.swap_for}
                </p>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
