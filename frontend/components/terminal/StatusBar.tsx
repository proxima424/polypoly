"use client";

import { useEffect, useState } from "react";
import { searchAPI } from "@/lib/api";
import { formatNumber, formatCurrency } from "@/lib/utils";

interface StatusBarProps {
  activeModule: string;
}

interface GlobalStats {
  kalshi_trades?: number;
  kalshi_markets?: number;
  kalshi_volume_dollars?: number;
  earliest?: string;
  latest?: string;
}

export function StatusBar({ activeModule }: StatusBarProps) {
  const [stats, setStats] = useState<GlobalStats>({});
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    searchAPI
      .stats()
      .then((res) => setStats(res.data || {}))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const interval = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="bg-terminal-command border-t border-terminal-border px-4 py-1 flex items-center justify-between text-xxs font-mono">
      {/* Left: Dataset stats */}
      <div className="flex items-center gap-4 text-terminal-dim">
        <span>
          TRADES:{" "}
          <span className="text-terminal-text">
            {stats.kalshi_trades
              ? formatNumber(stats.kalshi_trades)
              : "Loading..."}
          </span>
        </span>
        <span>
          MARKETS:{" "}
          <span className="text-terminal-text">
            {stats.kalshi_markets
              ? formatNumber(stats.kalshi_markets)
              : "—"}
          </span>
        </span>
        <span>
          VOLUME:{" "}
          <span className="text-terminal-green">
            {stats.kalshi_volume_dollars
              ? formatCurrency(stats.kalshi_volume_dollars)
              : "—"}
          </span>
        </span>
      </div>

      {/* Center: Data source */}
      <div className="text-terminal-dim">
        DATA: Becker Dataset (Kalshi + Polymarket) | Jon-Becker/prediction-market-analysis
      </div>

      {/* Right: Time + Module */}
      <div className="flex items-center gap-4 text-terminal-dim">
        <span>
          MODULE:{" "}
          <span className="text-terminal-orange">{activeModule}</span>
        </span>
        <span className="text-terminal-muted">
          {time.toLocaleTimeString("en-US", { hour12: false })}
        </span>
        <div className="w-1.5 h-1.5 rounded-full bg-terminal-green animate-pulse" />
      </div>
    </div>
  );
}
