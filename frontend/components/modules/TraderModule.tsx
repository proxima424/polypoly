"use client";

import { useEffect, useState } from "react";
import { Panel } from "@/components/terminal/Panel";
import { traderAPI } from "@/lib/api";
import { formatPct, numColor } from "@/lib/utils";

export function TraderModule() {
  const [makerTaker, setMakerTaker] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      traderAPI.makerTakerSplit(),
    ])
      .then(([mt]) => {
        setMakerTaker(mt.data);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="font-mono text-xs text-terminal-dim">
        TRADER — Trader Behavior & Profitability Analysis
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* Maker vs Taker Split */}
        <Panel title="MAKER vs TAKER" subtitle="Excess Returns" loading={loading} error={error}>
          {makerTaker && (
            <table className="data-table w-full">
              <thead>
                <tr>
                  <th>Role</th>
                  <th>Excess Return</th>
                  <th>Win Rate</th>
                  <th>Trades</th>
                </tr>
              </thead>
              <tbody>
                {makerTaker.map((row: any) => (
                  <tr key={row.role}>
                    <td className="font-semibold uppercase">{row.role}</td>
                    <td className={numColor(row.avg_excess_return_pct)}>
                      {formatPct(row.avg_excess_return_pct)}
                    </td>
                    <td>{row.win_rate?.toFixed(2)}%</td>
                    <td className="text-terminal-muted">
                      {row.n_trades?.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>

        {/* Wealth Transfer Explanation */}
        <Panel title="WEALTH TRANSFER" subtitle="How money flows">
          <div className="space-y-3 font-mono text-xs">
            <div className="p-3 bg-terminal-red/10 border border-terminal-red/20 rounded">
              <div className="text-terminal-red font-semibold mb-1">TAKERS (Losers)</div>
              <div className="text-terminal-text">
                Market order buyers who spam the buy button. They systematically
                overpay for low-probability YES outcomes. Average excess return: -1.12%
              </div>
            </div>
            <div className="text-center text-terminal-dim text-lg">↓ $ ↓</div>
            <div className="p-3 bg-terminal-green/10 border border-terminal-green/20 rounded">
              <div className="text-terminal-green font-semibold mb-1">MAKERS (Winners)</div>
              <div className="text-terminal-text">
                Limit order providers who rest on the book. They don&apos;t need to
                predict outcomes — they profit by selling into optimistic taker flow.
                Average excess return: +1.12%
              </div>
            </div>
            <div className="text-terminal-dim text-xxs mt-2">
              Source: Becker (2026), 72.1M trades analyzed. The gap is widest in
              Entertainment (4.79pp) and narrowest in Finance (0.17pp).
            </div>
          </div>
        </Panel>
      </div>

      {/* Trading Pattern Insights */}
      <Panel title="TRADING PATTERNS" subtitle="Key Behavioral Insights">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono text-xs">
          <div className="p-3 bg-terminal-surface border border-terminal-border rounded">
            <div className="text-terminal-orange font-semibold mb-1">FREQUENCY</div>
            <div className="text-terminal-text">
              High-frequency traders (makers) dominate volume. Recreational
              traders make 1-10 trades then leave.
            </div>
          </div>
          <div className="p-3 bg-terminal-surface border border-terminal-border rounded">
            <div className="text-terminal-blue font-semibold mb-1">POSITION SIZING</div>
            <div className="text-terminal-text">
              Median trade size on Kalshi: ~$5-10. Whale trades ($10K+)
              represent &lt;0.1% of trades but significant volume share.
            </div>
          </div>
          <div className="p-3 bg-terminal-surface border border-terminal-border rounded">
            <div className="text-terminal-purple font-semibold mb-1">SERIAL CORRELATION</div>
            <div className="text-terminal-text">
              Past maker wins predict future wins (persistence). Taker losses
              also persist — losing traders keep losing.
            </div>
          </div>
        </div>
      </Panel>
    </div>
  );
}
