import Image from "next/image";
import { cn, getInitials } from "@/lib/utils";

type AvatarSize = "sm" | "md" | "lg" | "xl";

const sizeMap: Record<AvatarSize, { container: string; text: string; px: number }> = {
  sm: { container: "h-8 w-8", text: "text-xs", px: 32 },
  md: { container: "h-10 w-10", text: "text-sm", px: 40 },
  lg: { container: "h-14 w-14", text: "text-lg", px: 56 },
  xl: { container: "h-20 w-20", text: "text-2xl", px: 80 },
};

interface AvatarProps {
  src?: string | null;
  name?: string | null;
  size?: AvatarSize;
  className?: string;
}

export function Avatar({ src, name, size = "md", className }: AvatarProps) {
  const s = sizeMap[size];

  if (src) {
    return (
      <div className={cn("relative shrink-0 rounded-full overflow-hidden bg-bg-elevated", s.container, className)}>
        <Image
          src={src}
          alt={name || "avatar"}
          width={s.px}
          height={s.px}
          className="object-cover w-full h-full"
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "shrink-0 rounded-full bg-accent-muted flex items-center justify-center font-semibold text-accent-ink",
        s.container,
        s.text,
        className
      )}
    >
      {getInitials(name)}
    </div>
  );
}
