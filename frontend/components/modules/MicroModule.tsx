"use client";

import { useEffect, useState } from "react";
import { Panel } from "@/components/terminal/Panel";
import { microAPI } from "@/lib/api";
import { formatPct, numColor } from "@/lib/utils";

export function MicroModule() {
  const [gapData, setGapData] = useState<any[]>([]);
  const [toxicityData, setToxicityData] = useState<any[]>([]);
  const [asymmetryData, setAsymmetryData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      microAPI.makerTakerGap(),
      microAPI.orderFlowToxicity(),
      microAPI.yesNoAsymmetry(),
    ])
      .then(([gap, tox, asym]) => {
        setGapData(gap.data || []);
        setToxicityData(tox.data || []);
        setAsymmetryData(asym.data || []);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-3">
      <div className="font-mono text-xs text-terminal-dim">
        MICRO — Market Microstructure & Efficiency Analysis
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* Maker-Taker Gap by Category */}
        <Panel
          title="MAKER-TAKER GAP"
          subtitle="By Category"
          loading={loading}
          error={error}
        >
          <table className="data-table w-full">
            <thead>
              <tr>
                <th>Category</th>
                <th>Taker Return</th>
                <th>Maker Return</th>
                <th>Gap (pp)</th>
                <th>Trades</th>
              </tr>
            </thead>
            <tbody>
              {gapData.map((row: any) => (
                <tr key={row.category}>
                  <td className="font-semibold">{row.category}</td>
                  <td className={numColor(row.taker_return_pct)}>
                    {formatPct(row.taker_return_pct)}
                  </td>
                  <td className={numColor(row.maker_return_pct)}>
                    {formatPct(row.maker_return_pct)}
                  </td>
                  <td className="text-terminal-orange font-semibold">
                    {row.gap_pp?.toFixed(2)}
                  </td>
                  <td className="text-terminal-muted">
                    {(row.n_trades / 1e6).toFixed(1)}M
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>

        {/* Order Flow Toxicity */}
        <Panel
          title="ORDER FLOW TOXICITY"
          subtitle="Taker Mispricing by Price"
          loading={loading}
        >
          <table className="data-table w-full">
            <thead>
              <tr>
                <th>Price Bucket</th>
                <th>Taker Win %</th>
                <th>Maker Win %</th>
                <th>Mispricing</th>
                <th>YES %</th>
              </tr>
            </thead>
            <tbody>
              {toxicityData.map((row: any) => (
                <tr key={row.price_bucket}>
                  <td>{row.price_bucket}¢</td>
                  <td className={numColor(row.taker_win_rate - 50)}>
                    {row.taker_win_rate?.toFixed(1)}%
                  </td>
                  <td className={numColor(row.maker_win_rate - 50)}>
                    {row.maker_win_rate?.toFixed(1)}%
                  </td>
                  <td className={numColor(row.taker_mispricing_pp)}>
                    {formatPct(row.taker_mispricing_pp, 1)}
                  </td>
                  <td className="text-terminal-muted">
                    {row.yes_pct?.toFixed(0)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      </div>

      {/* YES/NO Asymmetry */}
      <Panel
        title="YES/NO ASYMMETRY"
        subtitle="The Optimism Tax — NO outperforms YES at 69/99 price levels"
        loading={loading}
      >
        <div className="overflow-x-auto">
          <table className="data-table w-full">
            <thead>
              <tr>
                <th>Price</th>
                <th>YES Win %</th>
                <th>YES Return</th>
                <th>NO Win %</th>
                <th>NO Return</th>
                <th>NO Premium</th>
              </tr>
            </thead>
            <tbody>
              {/* Group YES/NO pairs by price */}
              {Array.from(
                new Set(asymmetryData.map((r: any) => r.price))
              )
                .filter((p: any) => p % 5 === 0) // Show every 5th price
                .sort((a: any, b: any) => a - b)
                .map((price: any) => {
                  const yes = asymmetryData.find(
                    (r: any) => r.price === price && r.side === "yes"
                  );
                  const no = asymmetryData.find(
                    (r: any) => r.price === price && r.side === "no"
                  );
                  const premium =
                    no && yes
                      ? no.excess_return_pct - yes.excess_return_pct
                      : 0;

                  return (
                    <tr key={price}>
                      <td>{price}¢</td>
                      <td>{yes?.win_rate?.toFixed(1) ?? "—"}%</td>
                      <td className={numColor(yes?.excess_return_pct ?? 0)}>
                        {yes ? formatPct(yes.excess_return_pct) : "—"}
                      </td>
                      <td>{no?.win_rate?.toFixed(1) ?? "—"}%</td>
                      <td className={numColor(no?.excess_return_pct ?? 0)}>
                        {no ? formatPct(no.excess_return_pct) : "—"}
                      </td>
                      <td
                        className={`font-semibold ${numColor(premium)}`}
                      >
                        {formatPct(premium)}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
