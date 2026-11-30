import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface TagProps {
  children: React.ReactNode;
  onRemove?: () => void;
  className?: string;
}

export function Tag({ children, onRemove, className }: TagProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md bg-bg-elevated px-2 py-1 text-xs text-text-secondary",
        className
      )}
    >
      {children}
      {onRemove && (
        <button onClick={onRemove} className="hover:text-text-primary transition-colors">
          <X className="h-3 w-3" />
        </button>
      )}
    </span>
  );
}
