import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  highlight,
  tone = "default",
  icon: Icon,
  delay,
}: {
  label: string;
  value: number | string;
  highlight?: boolean;
  tone?: "default" | "gold" | "warning" | "danger";
  icon?: LucideIcon;
  delay?: string;
}) {
  return (
    <div
      style={delay ? ({ "--delay": delay } as React.CSSProperties) : undefined}
      className={cn(
        "card-interactive relative overflow-hidden rounded-xl border p-3.5",
        delay && "animate-stagger-item",
        highlight
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-card",
        !highlight && tone === "gold" && "border-gold/30 bg-gold/5",
        !highlight && tone === "warning" && "border-amber-400/25 bg-amber-400/5",
        !highlight && tone === "danger" && "border-destructive/30 bg-destructive/5",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p
          className={cn(
            "font-display text-3xl font-extrabold leading-none tabular-nums",
            !highlight && tone === "gold" && "text-gold",
            !highlight && tone === "warning" && "text-amber-400",
            !highlight && tone === "danger" && "text-destructive",
          )}
        >
          {value}
        </p>

        {Icon && (
          <Icon
            className={cn(
              "h-4 w-4 shrink-0",
              highlight
                ? "text-primary-foreground/80"
                : tone === "gold"
                  ? "text-gold"
                  : tone === "warning"
                    ? "text-amber-400"
                    : tone === "danger"
                      ? "text-destructive"
                      : "text-primary",
            )}
          />
        )}
      </div>

      <p
        className={cn(
          "mt-2 text-[11px] font-bold uppercase tracking-wider",
          highlight ? "text-primary-foreground/85" : "text-muted-foreground",
        )}
      >
        {label}
      </p>
    </div>
  );
}
