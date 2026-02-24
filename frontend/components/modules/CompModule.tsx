"use client";

import { useEffect, useState } from "react";
import { Panel } from "@/components/terminal/Panel";
import { compAPI } from "@/lib/api";
import { formatCurrency, formatNumber } from "@/lib/utils";

export function CompModule() {
  const [volume, setVolume] = useState<any[]>([]);
  const [tradeSize, setTradeSize] = useState<any[]>([]);
  const [hourly, setHourly] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      compAPI.volumeComparison("month"),
      compAPI.tradeSizeDistribution(),
      compAPI.activityByHour(),
      compAPI.categoryBreakdown(),
    ])
      .then(([vol, ts, hr, cat]) => {
        setVolume(vol.data || []);
        setTradeSize(ts.data || []);
        setHourly(hr.data || []);
        setCategories(cat.data || []);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-3">
      <div className="font-mono text-xs text-terminal-dim">
        COMP — Platform Comparisons: Polymarket vs Kalshi
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* Trade Size Distribution */}
        <Panel
          title="TRADE SIZE DISTRIBUTION"
          subtitle="Kalshi"
          loading={loading}
          error={error}
        >
          <table className="data-table w-full">
            <thead>
              <tr>
                <th>Size Bucket</th>
                <th>Trade Count</th>
                <th>Volume ($)</th>
                <th>Share</th>
              </tr>
            </thead>
            <tbody>
              {tradeSize.map((row: any, i: number) => {
                const totalVol = tradeSize.reduce(
                  (sum: number, r: any) => sum + (r.total_volume_dollars || 0),
                  0
                );
                const share = totalVol
                  ? ((row.total_volume_dollars / totalVol) * 100).toFixed(1)
                  : "—";
                return (
                  <tr key={i}>
                    <td className="font-semibold">{row.size_bucket}</td>
                    <td>{formatNumber(row.trade_count)}</td>
                    <td>{formatCurrency(row.total_volume_dollars)}</td>
                    <td className="text-terminal-muted">{share}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Panel>

        {/* Activity by Hour */}
        <Panel
          title="ACTIVITY BY HOUR (UTC)"
          subtitle="Reveals user geography"
          loading={loading}
        >
          <div className="space-y-1">
            {hourly.map((row: any) => {
              const maxTrades = Math.max(
                ...hourly.map((r: any) => r.trade_count || 0)
              );
              const pct = maxTrades ? (row.trade_count / maxTrades) * 100 : 0;
              return (
                <div key={row.hour_utc} className="flex items-center gap-2 font-mono text-xs">
                  <span className="text-terminal-dim w-8 text-right">
                    {String(row.hour_utc).padStart(2, "0")}h
                  </span>
                  <div className="flex-1 h-3 bg-terminal-border/30 rounded-sm overflow-hidden">
                    <div
                      className="h-full bg-terminal-blue rounded-sm transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-terminal-muted w-16 text-right text-xxs">
                    {formatNumber(row.trade_count)}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="mt-2 font-mono text-xxs text-terminal-dim">
            Peak activity during US market hours (13:00-22:00 UTC / 9AM-6PM ET)
            confirms predominantly US user base for Kalshi.
          </div>
        </Panel>
      </div>

      {/* Category Breakdown */}
      <Panel
        title="CATEGORY BREAKDOWN"
        subtitle="Volume by Market Category"
        loading={loading}
      >
        <table className="data-table w-full">
          <thead>
            <tr>
              <th>Category</th>
              <th>Platform</th>
              <th>Trades</th>
              <th>Volume ($)</th>
              <th>Markets</th>
              <th>Volume Share</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((row: any, i: number) => {
              const totalVol = categories.reduce(
                (sum: number, r: any) => sum + (r.volume_dollars || 0),
                0
              );
              const share = totalVol
                ? ((row.volume_dollars / totalVol) * 100).toFixed(1)
                : "—";
              return (
                <tr key={i}>
                  <td className="font-semibold">{row.category}</td>
                  <td className="text-terminal-muted">{row.platform}</td>
                  <td>{formatNumber(row.trade_count)}</td>
                  <td className="text-terminal-green">
                    {formatCurrency(row.volume_dollars)}
                  </td>
                  <td>{formatNumber(row.n_markets)}</td>
                  <td>
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-2 bg-terminal-border/30 rounded-sm overflow-hidden">
                        <div
                          className="h-full bg-terminal-purple rounded-sm"
                          style={{ width: `${share}%` }}
                        />
                      </div>
                      <span className="text-terminal-muted text-xxs">
                        {share}%
                      </span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Panel>

      {/* Platform Comparison Notes */}
      <Panel title="PLATFORM DIFFERENCES" subtitle="Kalshi vs Polymarket">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-mono text-xs">
          <div className="p-3 bg-terminal-blue/10 border border-terminal-blue/20 rounded">
            <div className="text-terminal-blue font-semibold mb-2">KALSHI</div>
            <ul className="space-y-1 text-terminal-text">
              <li>CFTC-regulated (US)</li>
              <li>Order book (limit orders)</li>
              <li>Sports dominant (72% volume)</li>
              <li>$1 binary contracts</li>
              <li>No wallet addresses (centralized)</li>
            </ul>
          </div>
          <div className="p-3 bg-terminal-purple/10 border border-terminal-purple/20 rounded">
            <div className="text-terminal-purple font-semibold mb-2">POLYMARKET</div>
            <ul className="space-y-1 text-terminal-text">
              <li>Decentralized (Polygon blockchain)</li>
              <li>AMM + CLOB hybrid</li>
              <li>Politics dominant</li>
              <li>On-chain settlement</li>
              <li>Wallet-level tracking possible</li>
            </ul>
          </div>
        </div>
      </Panel>
    </div>
  );
}
