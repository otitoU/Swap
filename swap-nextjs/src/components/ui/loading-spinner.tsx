import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface LoadingSpinnerProps {
  className?: string;
  fullPage?: boolean;
}

export function LoadingSpinner({ className, fullPage }: LoadingSpinnerProps) {
  if (fullPage) {
    return (
      <div className="flex flex-1 items-center justify-center min-h-[50vh]">
        <Loader2 className={cn("h-8 w-8 animate-spin text-accent-ink", className)} />
      </div>
    );
  }
  return <Loader2 className={cn("h-5 w-5 animate-spin text-accent-ink", className)} />;
}
