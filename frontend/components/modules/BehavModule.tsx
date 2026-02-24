"use client";

import { useEffect, useState } from "react";
import { Panel } from "@/components/terminal/Panel";
import { behavAPI } from "@/lib/api";
import { formatPct, numColor, formatNumber } from "@/lib/utils";

export function BehavModule() {
  const [convergence, setConvergence] = useState<any[]>([]);
  const [longshot, setLongshot] = useState<any[]>([]);
  const [temporal, setTemporal] = useState<any[]>([]);
  const [recency, setRecency] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      behavAPI.convergence({ hours_before: 168, bucket_hours: 6 }),
      behavAPI.favoriteLongshot(),
      behavAPI.temporalPatterns(),
      behavAPI.recencyBias(),
    ])
      .then(([conv, ls, tmp, rec]) => {
        setConvergence(conv.data || []);
        setLongshot(ls.data || []);
        setTemporal(tmp.data || []);
        setRecency(rec.data || []);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const DOW_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  return (
    <div className="space-y-3">
      <div className="font-mono text-xs text-terminal-dim">
        BEHAV — Behavioral & Economic Insights
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* Price Convergence */}
        <Panel
          title="PRICE CONVERGENCE"
          subtitle="Error decay toward resolution"
          loading={loading}
          error={error}
        >
          <table className="data-table w-full">
            <thead>
              <tr>
                <th>Hours Before Close</th>
                <th>Avg Error</th>
                <th>Error StdDev</th>
                <th>Trades</th>
              </tr>
            </thead>
            <tbody>
              {convergence.map((row: any) => (
                <tr key={row.hours_bucket}>
                  <td>
                    {row.hours_bucket}–{row.hours_bucket + 6}h
                  </td>
                  <td className={row.avg_absolute_error < 0.2 ? "text-terminal-green" : "text-terminal-orange"}>
                    {(row.avg_absolute_error * 100)?.toFixed(2)}%
                  </td>
                  <td className="text-terminal-muted">
                    {(row.error_stddev * 100)?.toFixed(2)}%
                  </td>
                  <td className="text-terminal-muted">
                    {formatNumber(row.n_trades)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-2 font-mono text-xxs text-terminal-dim">
            Prices converge to the true outcome as resolution approaches.
            Error drops sharply in the last 24 hours.
          </div>
        </Panel>

        {/* Recency Bias */}
        <Panel
          title="RECENCY BIAS"
          subtitle="Price accuracy by time to close"
          loading={loading}
        >
          <table className="data-table w-full">
            <thead>
              <tr>
                <th>Time Bucket</th>
                <th>Avg Error</th>
                <th>Avg Price</th>
                <th>Trades</th>
              </tr>
            </thead>
            <tbody>
              {recency.map((row: any) => (
                <tr key={row.time_bucket}>
                  <td className="font-semibold capitalize">
                    {row.time_bucket.replace("_", " ")}
                  </td>
                  <td className={row.avg_error < 0.2 ? "text-terminal-green" : "text-terminal-orange"}>
                    {(row.avg_error * 100)?.toFixed(2)}%
                  </td>
                  <td>{row.avg_price?.toFixed(1)}¢</td>
                  <td className="text-terminal-muted">
                    {formatNumber(row.n_trades)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      </div>

      {/* Favorite-Longshot Bias */}
      <Panel
        title="FAVORITE-LONGSHOT BIAS"
        subtitle="Excess returns by price range"
        loading={loading}
      >
        <table className="data-table w-full">
          <thead>
            <tr>
              <th>Price Range</th>
              <th>Implied Prob</th>
              <th>Actual Win %</th>
              <th>Mispricing (pp)</th>
              <th>Excess Return</th>
              <th>Trades</th>
            </tr>
          </thead>
          <tbody>
            {longshot.map((row: any) => (
              <tr key={row.price_range}>
                <td className="font-semibold">{row.price_range}</td>
                <td>{row.avg_implied_prob?.toFixed(1)}%</td>
                <td>{row.actual_win_rate?.toFixed(2)}%</td>
                <td className={numColor(row.mispricing_pp)}>
                  {formatPct(row.mispricing_pp, 2)}
                </td>
                <td className={numColor(row.avg_excess_return_pct)}>
                  {formatPct(row.avg_excess_return_pct, 2)}
                </td>
                <td className="text-terminal-muted">
                  {formatNumber(row.n_trades)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-2 font-mono text-xxs text-terminal-dim">
          Longshots (1-10¢) are systematically overpriced — actual win rates are
          lower than implied. Favorites (91-99¢) are slightly underpriced.
        </div>
      </Panel>

      {/* Temporal Trading Heatmap */}
      <Panel
        title="TEMPORAL PATTERNS"
        subtitle="Trading activity heatmap (Day x Hour)"
        loading={loading}
      >
        <div className="overflow-x-auto">
          <div className="grid gap-0.5" style={{ gridTemplateColumns: `60px repeat(24, 1fr)` }}>
            {/* Header row - hours */}
            <div className="font-mono text-xxs text-terminal-dim" />
            {Array.from({ length: 24 }, (_, h) => (
              <div
                key={h}
                className="font-mono text-xxs text-terminal-dim text-center"
              >
                {h}
              </div>
            ))}

            {/* Data rows */}
            {Array.from({ length: 7 }, (_, dow) => {
              const dayData = temporal.filter(
                (r: any) => r.day_of_week === dow
              );
              const maxTrades = Math.max(
                ...temporal.map((r: any) => r.trade_count || 1)
              );

              return (
                <>
                  <div
                    key={`label-${dow}`}
                    className="font-mono text-xxs text-terminal-dim flex items-center"
                  >
                    {DOW_NAMES[dow]}
                  </div>
                  {Array.from({ length: 24 }, (_, h) => {
                    const cell = dayData.find((r: any) => r.hour_utc === h);
                    const intensity = cell
                      ? (cell.trade_count / maxTrades) * 100
                      : 0;
                    return (
                      <div
                        key={`${dow}-${h}`}
                        className="h-5 rounded-sm"
                        style={{
                          backgroundColor: `rgba(34, 197, 94, ${intensity / 100})`,
                        }}
                        title={`${DOW_NAMES[dow]} ${h}:00 UTC — ${cell?.trade_count?.toLocaleString() || 0} trades`}
                      />
                    );
                  })}
                </>
              );
            })}
          </div>
        </div>
        <div className="mt-2 font-mono text-xxs text-terminal-dim">
          Brightness = trade volume. Peak during US market hours (14:00-21:00
          UTC). Taker win rates vary by time — worse during high-volume periods.
        </div>
      </Panel>
    </div>
  );
}
