"use client";

import { cn, formatCurrency, formatPercent } from "@/lib/utils";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";

interface StatCardProps {
  title: string;
  value: number;
  change?: number;
  icon: React.ReactNode;
  format?: "currency" | "percent" | "number";
  color?: string;
  className?: string;
}

export function StatCard({
  title,
  value,
  change,
  icon,
  format = "currency",
  color,
  className,
}: StatCardProps) {
  const formattedValue =
    format === "currency"
      ? formatCurrency(value)
      : format === "percent"
        ? `${value}%`
        : value.toLocaleString();

  const TrendIcon =
    change && change > 0
      ? TrendingUp
      : change && change < 0
        ? TrendingDown
        : Minus;

  const trendColor =
    change && change > 0
      ? "text-accent-green"
      : change && change < 0
        ? "text-accent-red"
        : "text-muted";

  return (
    <div
      className={cn(
        "glass-card rounded-xl p-5 transition-all duration-200 hover:border-primary/30 stat-shimmer",
        className
      )}
    >
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {title}
          </p>
          <p className="text-2xl font-bold text-foreground">{formattedValue}</p>
          {change !== undefined && (
            <div className={cn("flex items-center gap-1 text-xs font-medium", trendColor)}>
              <TrendIcon className="h-3 w-3" />
              <span>{formatPercent(change)}</span>
              <span className="text-muted-foreground">vs last month</span>
            </div>
          )}
        </div>
        <div
          className="flex h-10 w-10 items-center justify-center rounded-lg"
          style={{ backgroundColor: color ? `${color}1A` : "rgba(124, 58, 237, 0.1)" }}
        >
          <div style={{ color: color || "#7C3AED" }}>{icon}</div>
        </div>
      </div>
    </div>
  );
}
