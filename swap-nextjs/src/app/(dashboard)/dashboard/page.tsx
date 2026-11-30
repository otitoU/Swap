"use client";

import Link from "next/link";
import { ArrowRight, Lightbulb, ArrowLeftRight, Wallet } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ProfileCard } from "@/components/features/profile-card";
import { SwapRequestCard } from "@/components/features/swap-request-card";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { EmptyState } from "@/components/ui/empty-state";
import { useProfile } from "@/hooks/use-profile";
import { useSwapRequests, useSwapRequestActions } from "@/hooks/use-swap-requests";
import { useMatchSearch } from "@/hooks/use-search";
import { usePoints } from "@/hooks/use-points";
import { useAuth } from "@/components/providers/auth-provider";
import { useEffect, useState } from "react";

export default function DashboardPage() {
  const { uid } = useAuth();
  const { profile, isLoading: profileLoading } = useProfile();
  const { balance } = usePoints();
  const { requests: pendingIncoming, mutate: mutatePending } = useSwapRequests("incoming", "pending");
  const { requests: activeSwaps } = useSwapRequests("incoming", "accepted");
  const { respondToRequest } = useSwapRequestActions();
  const { results: matches, isSearching, findMatches } = useMatchSearch();
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    if (profile?.skills_to_offer && profile?.services_needed && uid) {
      findMatches(profile.skills_to_offer, profile.services_needed, uid);
    }
  }, [profile?.skills_to_offer, profile?.services_needed, uid, findMatches]);

  const handleRespond = async (requestId: string, action: "accept" | "decline") => {
    setActionLoading(requestId);
    try {
      await respondToRequest(requestId, action);
      mutatePending();
    } finally {
      setActionLoading(null);
    }
  };

  if (profileLoading) return <LoadingSpinner fullPage />;

  return (
    <div className="space-y-8 max-w-4xl">
      <PageHeader
        title={`Welcome back, ${profile?.display_name?.split(" ")[0] || "there"}!`}
        description="Here's what's happening with your swaps."
      />

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-accent-muted flex items-center justify-center">
            <Wallet className="h-5 w-5 text-accent-ink" />
          </div>
          <div>
            <p className="text-xs text-text-muted">Credits</p>
            <p className="text-lg font-bold text-text-primary">{balance?.credits ?? 0}</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-success/10 flex items-center justify-center">
            <ArrowLeftRight className="h-5 w-5 text-success" />
          </div>
          <div>
            <p className="text-xs text-text-muted">Completed Swaps</p>
            <p className="text-lg font-bold text-text-primary">{balance?.total_swaps_completed ?? 0}</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-warning/10 flex items-center justify-center">
            <Lightbulb className="h-5 w-5 text-warning" />
          </div>
          <div>
            <p className="text-xs text-text-muted">Points</p>
            <p className="text-lg font-bold text-text-primary">{balance?.points ?? 0}</p>
          </div>
        </Card>
      </div>

      {/* Pending requests */}
      {pendingIncoming.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold text-text-primary">Pending Requests</h2>
            <Link href="/requests" className="text-sm text-accent-ink hover:underline flex items-center gap-1">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="space-y-3">
            {pendingIncoming.slice(0, 3).map((req) => (
              <SwapRequestCard
                key={req.id}
                request={req}
                direction="incoming"
                onAccept={() => handleRespond(req.id, "accept")}
                onDecline={() => handleRespond(req.id, "decline")}
                loading={actionLoading === req.id}
              />
            ))}
          </div>
        </section>
      )}

      {/* Matches */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-text-primary">Recommended Matches</h2>
          <Link href="/marketplace" className="text-sm text-accent-ink hover:underline flex items-center gap-1">
            Browse all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        {isSearching ? (
          <LoadingSpinner fullPage />
        ) : matches.length > 0 ? (
          <div className="grid md:grid-cols-2 gap-4">
            {matches.slice(0, 4).map((match) => (
              <ProfileCard key={match.uid} profile={match} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="No matches yet"
            description="Update your skills to get matched with others."
            action={
              <Link href="/edit-profile">
                <Button variant="secondary" size="sm">Edit Skills</Button>
              </Link>
            }
          />
        )}
      </section>
    </div>
  );
}
