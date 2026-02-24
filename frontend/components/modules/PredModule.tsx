"use client";

import { useEffect, useState } from "react";
import { Panel } from "@/components/terminal/Panel";
import { predAPI } from "@/lib/api";
import { formatPct, numColor } from "@/lib/utils";

export function PredModule() {
  const [calibration, setCalibration] = useState<any[]>([]);
  const [brier, setBrier] = useState<any[]>([]);
  const [longshot, setLongshot] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      predAPI.calibration({ bucket_size: 5 }),
      predAPI.brierScores(),
      predAPI.longshotBias(),
    ])
      .then(([cal, br, ls]) => {
        setCalibration(cal.data || []);
        setBrier(br.data || []);
        setLongshot(ls.data || []);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-3">
      <div className="font-mono text-xs text-terminal-dim">
        PRED — Accuracy & Predictive Power Analysis
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* Calibration Curve */}
        <Panel
          title="CALIBRATION CURVE"
          subtitle="Implied vs Actual Probability"
          loading={loading}
          error={error}
        >
          <table className="data-table w-full">
            <thead>
              <tr>
                <th>Price Bucket</th>
                <th>Implied Prob</th>
                <th>Actual Win %</th>
                <th>Mispricing</th>
                <th>Trades</th>
              </tr>
            </thead>
            <tbody>
              {calibration.map((row: any) => (
                <tr key={row.price_midpoint}>
                  <td>
                    {row.bucket_low}–{row.bucket_high}¢
                  </td>
                  <td>{row.avg_implied_probability?.toFixed(1)}%</td>
                  <td>{row.actual_win_rate?.toFixed(1)}%</td>
                  <td className={numColor(row.mispricing_pp)}>
                    {formatPct(row.mispricing_pp, 1)}
                  </td>
                  <td className="text-terminal-muted">
                    {(row.n_trades / 1e6).toFixed(1)}M
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-2 font-mono text-xxs text-terminal-dim">
            Perfect calibration: mispricing = 0 at all levels. Negative =
            overpriced (longshot bias). Positive = underpriced (favorite bias).
          </div>
        </Panel>

        {/* Brier Scores */}
        <Panel
          title="BRIER SCORES"
          subtitle="Market Accuracy by Category (lower = better)"
          loading={loading}
        >
          <table className="data-table w-full">
            <thead>
              <tr>
                <th>Category</th>
                <th>Brier Score</th>
                <th>Accuracy</th>
                <th>Markets</th>
                <th>Trades</th>
              </tr>
            </thead>
            <tbody>
              {brier.map((row: any) => (
                <tr key={row.category}>
                  <td className="font-semibold">{row.category}</td>
                  <td
                    className={
                      row.brier_score < 0.15
                        ? "text-terminal-green"
                        : row.brier_score < 0.25
                        ? "text-terminal-orange"
                        : "text-terminal-red"
                    }
                  >
                    {row.brier_score?.toFixed(4)}
                  </td>
                  <td className="text-terminal-muted">
                    {row.brier_score < 0.15
                      ? "Excellent"
                      : row.brier_score < 0.25
                      ? "Good"
                      : "Fair"}
                  </td>
                  <td>{row.n_markets?.toLocaleString()}</td>
                  <td className="text-terminal-muted">
                    {(row.n_trades / 1e6).toFixed(1)}M
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-2 font-mono text-xxs text-terminal-dim">
            Brier Score: 0 = perfect prediction, 0.25 = random guessing. Lower
            is better. Finance typically scores best.
          </div>
        </Panel>
      </div>

      {/* Longshot Bias Detail */}
      <Panel
        title="LONGSHOT BIAS"
        subtitle="Mispricing at Every Price Level (1-99¢)"
        loading={loading}
      >
        <div className="overflow-x-auto max-h-[400px]">
          <table className="data-table w-full">
            <thead>
              <tr>
                <th>Price</th>
                <th>Implied Prob</th>
                <th>Actual Win %</th>
                <th>Mispricing (pp)</th>
                <th>Mispricing (%)</th>
                <th>Trades</th>
              </tr>
            </thead>
            <tbody>
              {longshot
                .filter((_: any, i: number) => i % 5 === 0 || i < 10 || i > longshot.length - 11)
                .map((row: any) => (
                  <tr key={row.price}>
                    <td>{row.price}¢</td>
                    <td>{(row.implied_probability * 100)?.toFixed(0)}%</td>
                    <td>{row.actual_win_rate?.toFixed(2)}%</td>
                    <td className={numColor(row.mispricing_pp)}>
                      {formatPct(row.mispricing_pp, 2)}
                    </td>
                    <td className={numColor(row.mispricing_pct)}>
                      {formatPct(row.mispricing_pct, 1)}
                    </td>
                    <td className="text-terminal-muted">
                      {(row.n_trades / 1e6).toFixed(2)}M
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
