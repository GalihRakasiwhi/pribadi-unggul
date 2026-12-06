import { cn } from "@/lib/utils";
import type { EducationLevel } from "@/generated/prisma/enums";

const LEVEL_STYLES: Record<EducationLevel, string> = {
  SD: "bg-brand-teal-soft text-brand-teal-soft-foreground border-brand-teal/20",
  SMP: "bg-primary-soft text-primary-soft-foreground border-primary/20",
  SMA: "bg-brand-orange-soft text-brand-orange-soft-foreground border-brand-orange/25",
};

/** Kelas warna garis aksen kiri untuk kartu sesi berdasarkan jenjang */
export const LEVEL_ACCENT_BORDER: Record<EducationLevel, string> = {
  SD: "border-l-brand-teal",
  SMP: "border-l-primary",
  SMA: "border-l-brand-orange",
};

interface LevelBadgeProps {
  level: EducationLevel;
  className?: string;
}

export function LevelBadge({ level, className }: LevelBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold tracking-wide",
        LEVEL_STYLES[level],
        className
      )}
    >
      {level}
    </span>
  );
}
