import { cn } from "@/lib/utils";

export type StatusBadgeVariant =
  | "terjadwal"
  | "selesai"
  | "dibatalkan"
  | "aktif"
  | "nonaktif"
  | "hadir"
  | "izin"
  | "sakit"
  | "alpa";

const STATUS_CONFIG: Record<
  StatusBadgeVariant,
  { label: string; badgeClass: string; dotClass: string }
> = {
  terjadwal: {
    label: "Terjadwal",
    badgeClass: "bg-primary-soft text-primary-soft-foreground border-primary/20",
    dotClass: "bg-primary",
  },
  selesai: {
    label: "Selesai",
    badgeClass: "bg-brand-teal-soft text-brand-teal-soft-foreground border-brand-teal/20",
    dotClass: "bg-brand-teal",
  },
  dibatalkan: {
    label: "Dibatalkan",
    badgeClass: "bg-destructive-soft text-destructive-soft-foreground border-destructive/20",
    dotClass: "bg-destructive",
  },
  aktif: {
    label: "Aktif",
    badgeClass: "bg-brand-teal-soft text-brand-teal-soft-foreground border-brand-teal/20",
    dotClass: "bg-brand-teal",
  },
  nonaktif: {
    label: "Nonaktif",
    badgeClass: "bg-muted text-muted-foreground border-border",
    dotClass: "bg-muted-foreground",
  },
  hadir: {
    label: "Hadir",
    badgeClass: "bg-brand-teal-soft text-brand-teal-soft-foreground border-brand-teal/20",
    dotClass: "bg-brand-teal",
  },
  izin: {
    label: "Izin",
    badgeClass: "bg-primary-soft text-primary-soft-foreground border-primary/20",
    dotClass: "bg-primary",
  },
  sakit: {
    label: "Sakit",
    badgeClass: "bg-brand-orange-soft text-brand-orange-soft-foreground border-brand-orange/25",
    dotClass: "bg-brand-orange",
  },
  alpa: {
    label: "Alpa",
    badgeClass: "bg-destructive-soft text-destructive-soft-foreground border-destructive/20",
    dotClass: "bg-destructive",
  },
};

interface StatusBadgeProps {
  status: StatusBadgeVariant;
  label?: string;
  showDot?: boolean;
  className?: string;
}

export function StatusBadge({
  status,
  label,
  showDot = true,
  className,
}: StatusBadgeProps) {
  const config = STATUS_CONFIG[status];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        config.badgeClass,
        className
      )}
    >
      {showDot && (
        <span
          className={cn("size-1.5 shrink-0 rounded-full", config.dotClass)}
          aria-hidden="true"
        />
      )}
      <span>{label ?? config.label}</span>
    </span>
  );
}
