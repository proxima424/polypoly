"use client";

import { useEffect, useState } from "react";
import { Panel } from "@/components/terminal/Panel";
import { macroAPI } from "@/lib/api";
import { formatCurrency, formatNumber, formatDate } from "@/lib/utils";

export function MacroModule() {
  const [timeline, setTimeline] = useState<any[]>([]);
  const [catEvolution, setCatEvolution] = useState<any[]>([]);
  const [creation, setCreation] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      macroAPI.volumeTimeline({ granularity: "month" }),
      macroAPI.categoryEvolution("quarter"),
      macroAPI.marketCreationRate("month"),
    ])
      .then(([tl, ce, cr]) => {
        setTimeline(tl.data || []);
        setCatEvolution(ce.data || []);
        setCreation(cr.data || []);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-3">
      <div className="font-mono text-xs text-terminal-dim">
        MACRO — Macro Trends & Event Studies
      </div>

      {/* Volume Timeline */}
      <Panel
        title="VOLUME TIMELINE"
        subtitle="Monthly Trading Volume"
        loading={loading}
        error={error}
      >
        <div className="space-y-1 max-h-[400px] overflow-y-auto">
          {timeline.map((row: any, i: number) => {
            const maxVol = Math.max(
              ...timeline.map((r: any) => r.volume_dollars || 0)
            );
            const pct = maxVol ? (row.volume_dollars / maxVol) * 100 : 0;
            return (
              <div
                key={i}
                className="flex items-center gap-3 font-mono text-xs"
              >
                <span className="text-terminal-dim w-20 shrink-0">
                  {formatDate(row.period)}
                </span>
                <div className="flex-1 h-4 bg-terminal-border/30 rounded-sm overflow-hidden">
                  <div
                    className="h-full bg-terminal-green/60 rounded-sm transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="text-terminal-green w-20 text-right shrink-0">
                  {formatCurrency(row.volume_dollars)}
                </span>
                <span className="text-terminal-muted w-16 text-right text-xxs shrink-0">
                  {formatNumber(row.trade_count)} tx
                </span>
              </div>
            );
          })}
        </div>
      </Panel>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* Category Evolution */}
        <Panel
          title="CATEGORY EVOLUTION"
          subtitle="Quarterly Volume by Category"
          loading={loading}
        >
          <div className="overflow-x-auto max-h-[400px]">
            <table className="data-table w-full">
              <thead>
                <tr>
                  <th>Quarter</th>
                  <th>Category</th>
                  <th>Volume</th>
                  <th>Markets</th>
                  <th>Trades</th>
                </tr>
              </thead>
              <tbody>
                {catEvolution.map((row: any, i: number) => (
                  <tr key={i}>
                    <td className="text-terminal-dim">
                      {formatDate(row.period)}
                    </td>
                    <td className="font-semibold">{row.category}</td>
                    <td className="text-terminal-green">
                      {formatCurrency(row.volume_dollars)}
                    </td>
                    <td>{formatNumber(row.n_markets)}</td>
                    <td className="text-terminal-muted">
                      {formatNumber(row.trade_count)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        {/* Market Creation Rate */}
        <Panel
          title="MARKET CREATION RATE"
          subtitle="New Markets per Month"
          loading={loading}
        >
          <div className="overflow-x-auto max-h-[400px]">
            <table className="data-table w-full">
              <thead>
                <tr>
                  <th>Month</th>
                  <th>Category</th>
                  <th>New Markets</th>
                </tr>
              </thead>
              <tbody>
                {creation.map((row: any, i: number) => (
                  <tr key={i}>
                    <td className="text-terminal-dim">
                      {formatDate(row.period)}
                    </td>
                    <td className="font-semibold">{row.category}</td>
                    <td className="text-terminal-blue">
                      {formatNumber(row.new_markets)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>

      {/* Key Events */}
      <Panel title="KEY EVENTS" subtitle="Market-moving dates for event studies">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 font-mono text-xs">
          {[
            {
              date: "2024-10-07",
              event: "Kalshi wins CFTC appeal",
              impact: "Political contracts enabled",
            },
            {
              date: "2024-11-05",
              event: "2024 US Election",
              impact: "Volume explosion: $30M → $820M/quarter",
            },
            {
              date: "2025-01-15",
              event: "Sports markets launch",
              impact: "Sports becomes 72% of volume",
            },
            {
              date: "2025-11-25",
              event: "Becker data cutoff",
              impact: "Dataset ends here (Q4 2025 partial)",
            },
          ].map((evt) => (
            <div
              key={evt.date}
              className="p-2 bg-terminal-surface border border-terminal-border rounded"
            >
              <div className="text-terminal-orange font-semibold">
                {evt.date}
              </div>
              <div className="text-terminal-text mt-0.5">{evt.event}</div>
              <div className="text-terminal-dim mt-0.5">{evt.impact}</div>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}
