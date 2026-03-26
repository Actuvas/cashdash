"use client";

import { Bell, Search, Plus } from "lucide-react";
import { useCashDashStore } from "@/lib/store";
import { getGreeting } from "@/lib/utils";
import { useState } from "react";

export function Header() {
  const settings = useCashDashStore((s) => s.settings);
  const [showSearch, setShowSearch] = useState(false);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/80 backdrop-blur-xl px-6">
      <div>
        <h2 className="text-lg font-semibold text-foreground">
          {getGreeting()}, {settings.firstName}
        </h2>
        <p className="text-xs text-muted-foreground">
          {new Date().toLocaleDateString("en-US", {
            weekday: "long",
            month: "long",
            day: "numeric",
            year: "numeric",
          })}
        </p>
      </div>

      <div className="flex items-center gap-2">
        {showSearch && (
          <div className="animate-fade-in">
            <input
              type="text"
              placeholder="Search transactions..."
              className="h-9 w-64 rounded-lg border border-border bg-surface px-3 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              autoFocus
              onBlur={() => setShowSearch(false)}
            />
          </div>
        )}

        <button
          onClick={() => setShowSearch(!showSearch)}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface-hover hover:text-foreground transition-colors"
        >
          <Search className="h-4 w-4" />
        </button>

        <button className="relative flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface-hover hover:text-foreground transition-colors">
          <Bell className="h-4 w-4" />
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-accent-red" />
        </button>

        <button className="flex h-9 items-center gap-2 rounded-lg bg-primary px-3 text-sm font-medium text-white hover:bg-primary-hover transition-colors">
          <Plus className="h-4 w-4" />
          <span>Add</span>
        </button>
      </div>
    </header>
  );
}
