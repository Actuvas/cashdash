"use client";

import { cn } from "@/lib/utils";

interface ProgressBarProps {
  value: number;
  max: number;
  color?: string;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
  className?: string;
}

export function ProgressBar({
  value,
  max,
  color = "#7C3AED",
  size = "md",
  showLabel = false,
  className,
}: ProgressBarProps) {
  const percentage = Math.min((value / max) * 100, 100);
  const isOver = value > max;

  const heights = { sm: "h-1.5", md: "h-2.5", lg: "h-4" };

  return (
    <div className={cn("w-full", className)}>
      {showLabel && (
        <div className="mb-1 flex items-center justify-between text-xs">
          <span className="text-muted-foreground">
            {percentage.toFixed(0)}%
          </span>
          {isOver && (
            <span className="font-medium text-accent-red">Over budget</span>
          )}
        </div>
      )}
      <div
        className={cn(
          "w-full overflow-hidden rounded-full bg-surface",
          heights[size]
        )}
      >
        <div
          className={cn("h-full rounded-full transition-all duration-500")}
          style={{
            width: `${Math.min(percentage, 100)}%`,
            backgroundColor: isOver ? "#F43F5E" : color,
          }}
        />
      </div>
    </div>
  );
}
