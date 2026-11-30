"use client";

import { useState } from "react";
import { ArrowLeftRight } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Tabs } from "@/components/ui/tabs";
import { SwapRequestCard } from "@/components/features/swap-request-card";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { useSwapRequests, useSwapRequestActions } from "@/hooks/use-swap-requests";

export default function RequestsPage() {
  const [tab, setTab] = useState("incoming");
  const { requests: incoming, isLoading: inLoading, mutate: mutateIn } = useSwapRequests("incoming");
  const { requests: outgoing, isLoading: outLoading, mutate: mutateOut } = useSwapRequests("outgoing");
  const { respondToRequest, cancelRequest } = useSwapRequestActions();
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const requests = tab === "incoming" ? incoming : outgoing;
  const isLoading = tab === "incoming" ? inLoading : outLoading;

  const pendingIn = incoming.filter((r) => r.status === "pending").length;
  const pendingOut = outgoing.filter((r) => r.status === "pending").length;

  const handleRespond = async (id: string, action: "accept" | "decline") => {
    setActionLoading(id);
    try {
      await respondToRequest(id, action);
      mutateIn();
    } finally {
      setActionLoading(null);
    }
  };

  const handleCancel = async (id: string) => {
    setActionLoading(id);
    try {
      await cancelRequest(id);
      mutateOut();
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader title="Swap Requests" description="Manage your incoming and outgoing swap requests." />

      <Tabs
        tabs={[
          { value: "incoming", label: "Incoming", count: pendingIn },
          { value: "outgoing", label: "Outgoing", count: pendingOut },
        ]}
        activeTab={tab}
        onTabChange={setTab}
      />

      {isLoading ? (
        <LoadingSpinner fullPage />
      ) : requests.length === 0 ? (
        <EmptyState
          icon={ArrowLeftRight}
          title={`No ${tab} requests`}
          description={tab === "incoming" ? "When someone requests a swap, it'll show up here." : "Request a swap from the marketplace."}
        />
      ) : (
        <div className="space-y-3">
          {requests.map((req) => (
            <SwapRequestCard
              key={req.id}
              request={req}
              direction={tab as "incoming" | "outgoing"}
              onAccept={() => handleRespond(req.id, "accept")}
              onDecline={() => handleRespond(req.id, "decline")}
              onCancel={() => handleCancel(req.id)}
              loading={actionLoading === req.id}
            />
          ))}
        </div>
      )}
    </div>
  );
}
