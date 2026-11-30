"use client";

import { Wallet, ArrowUpRight, ArrowDownLeft } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { EmptyState } from "@/components/ui/empty-state";
import { usePoints } from "@/hooks/use-points";
import { formatRelativeTime } from "@/lib/utils";

export default function WalletPage() {
  const { balance, history, isLoading } = usePoints();

  if (isLoading) return <LoadingSpinner fullPage />;

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader title="Wallet" description="Your points and transaction history." />

      {/* Balance cards */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="text-center">
          <p className="text-sm text-text-muted mb-1">Credits</p>
          <p className="text-3xl font-bold text-accent-ink">{balance?.credits ?? 0}</p>
        </Card>
        <Card className="text-center">
          <p className="text-sm text-text-muted mb-1">Points Earned</p>
          <p className="text-3xl font-bold text-success">{balance?.points ?? 0}</p>
        </Card>
        <Card className="text-center">
          <p className="text-sm text-text-muted mb-1">Swaps Completed</p>
          <p className="text-3xl font-bold text-text-primary">{balance?.total_swaps_completed ?? 0}</p>
        </Card>
      </div>

      {/* History */}
      <section>
        <h2 className="text-lg font-semibold text-text-primary mb-3">Transaction History</h2>
        {history.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title="No transactions yet"
            description="Complete swaps to earn points and credits."
          />
        ) : (
          <div className="space-y-2">
            {history.map((tx) => (
              <Card key={tx.id} className="flex items-center gap-3">
                <div className={`h-9 w-9 rounded-full flex items-center justify-center shrink-0 ${
                  tx.type === "earned" ? "bg-success/10" : "bg-error/10"
                }`}>
                  {tx.type === "earned" ? (
                    <ArrowDownLeft className="h-4 w-4 text-success" />
                  ) : (
                    <ArrowUpRight className="h-4 w-4 text-error" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-text-primary">{tx.description}</p>
                  <p className="text-xs text-text-muted">{formatRelativeTime(tx.created_at)}</p>
                </div>
                <div className="text-right shrink-0">
                  {tx.points !== 0 && (
                    <p className={`text-sm font-semibold ${tx.type === "earned" ? "text-success" : "text-error"}`}>
                      {tx.type === "earned" ? "+" : "-"}{Math.abs(tx.points)} pts
                    </p>
                  )}
                  {tx.credits !== 0 && (
                    <p className={`text-xs ${tx.type === "earned" ? "text-success" : "text-error"}`}>
                      {tx.type === "earned" ? "+" : "-"}{Math.abs(tx.credits)} credits
                    </p>
                  )}
                </div>
                <Badge variant={tx.type === "earned" ? "success" : "error"}>
                  {tx.reason.replace(/_/g, " ")}
                </Badge>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
