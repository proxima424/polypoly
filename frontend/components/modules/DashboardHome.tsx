"use client";

import { useEffect, useState } from "react";
import { Panel } from "@/components/terminal/Panel";
import { macroAPI, searchAPI } from "@/lib/api";
import { formatCurrency, formatNumber } from "@/lib/utils";

interface DashboardHomeProps {
  onNavigate: (module: string) => void;
}

const QUICK_LINKS = [
  {
    code: "TRADER",
    title: "Trader Analytics",
    desc: "PnL, leaderboards, wealth transfer",
    color: "text-terminal-green",
    bg: "bg-terminal-green/10",
  },
  {
    code: "MICRO",
    title: "Microstructure",
    desc: "Price impact, order flow, liquidity",
    color: "text-terminal-blue",
    bg: "bg-terminal-blue/10",
  },
  {
    code: "PRED",
    title: "Predictive Power",
    desc: "Calibration, Brier scores, bias",
    color: "text-terminal-cyan",
    bg: "bg-terminal-cyan/10",
  },
  {
    code: "COMP",
    title: "Platform Compare",
    desc: "Kalshi vs Polymarket arbitrage",
    color: "text-terminal-purple",
    bg: "bg-terminal-purple/10",
  },
  {
    code: "MACRO",
    title: "Macro Trends",
    desc: "Volume, events, category shifts",
    color: "text-terminal-orange",
    bg: "bg-terminal-orange/10",
  },
  {
    code: "BEHAV",
    title: "Behavioral",
    desc: "Longshot bias, optimism tax, convergence",
    color: "text-terminal-red",
    bg: "bg-terminal-red/10",
  },
];

export function DashboardHome({ onNavigate }: DashboardHomeProps) {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    macroAPI
      .summaryStats()
      .then((res) => setStats(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-3">
      {/* Hero Stats */}
      <Panel title="PREDICTTERM" subtitle="Prediction Market Intelligence" loading={loading}>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
          <StatCard
            label="Total Trades"
            value={stats?.total_trades ? formatNumber(stats.total_trades) : "—"}
            color="text-terminal-green"
          />
          <StatCard
            label="Total Volume"
            value={
              stats?.total_volume_dollars
                ? formatCurrency(stats.total_volume_dollars)
                : "—"
            }
            color="text-terminal-blue"
          />
          <StatCard
            label="Markets"
            value={
              stats?.total_markets ? formatNumber(stats.total_markets) : "—"
            }
            color="text-terminal-orange"
          />
          <StatCard
            label="Avg Trade"
            value={
              stats?.avg_trade_size_dollars
                ? formatCurrency(stats.avg_trade_size_dollars)
                : "—"
            }
            color="text-terminal-purple"
          />
        </div>

        {stats?.earliest_trade && (
          <div className="font-mono text-xxs text-terminal-dim text-center">
            Data range: {new Date(stats.earliest_trade).toLocaleDateString()} —{" "}
            {new Date(stats.latest_trade).toLocaleDateString()} | Source:
            Jon-Becker/prediction-market-analysis (72.1M trades, $18.26B volume)
          </div>
        )}
      </Panel>

      {/* Module Quick Links */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {QUICK_LINKS.map((link) => (
          <button
            key={link.code}
            onClick={() => onNavigate(link.code)}
            className={`
              ${link.bg} border border-terminal-border rounded-sm p-4
              text-left transition-all duration-150
              hover:border-terminal-border-bright hover:scale-[1.01]
              active:scale-[0.99]
            `}
          >
            <div className="flex items-center gap-2 mb-1">
              <span className={`font-mono text-sm font-bold ${link.color}`}>
                {link.code}
              </span>
              <span className="font-mono text-xxs text-terminal-dim">
                {"<GO>"}
              </span>
            </div>
            <div className="font-mono text-xs text-terminal-text mb-0.5">
              {link.title}
            </div>
            <div className="font-mono text-xxs text-terminal-dim">
              {link.desc}
            </div>
          </button>
        ))}
      </div>

      {/* Key findings from Becker's research */}
      <Panel title="KEY FINDINGS" subtitle="Becker (2026)">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono text-xs">
          <div className="space-y-1">
            <div className="text-terminal-red font-semibold">LONGSHOT BIAS</div>
            <div className="text-terminal-text">
              5¢ contracts win only 4.18% of the time (implied: 5%)
            </div>
            <div className="text-terminal-dim">Mispricing: -16.36%</div>
          </div>
          <div className="space-y-1">
            <div className="text-terminal-green font-semibold">
              MAKER-TAKER GAP
            </div>
            <div className="text-terminal-text">
              Takers: -1.12% | Makers: +1.12%
            </div>
            <div className="text-terminal-dim">
              Wealth flows from impulsive to calculated
            </div>
          </div>
          <div className="space-y-1">
            <div className="text-terminal-orange font-semibold">
              OPTIMISM TAX
            </div>
            <div className="text-terminal-text">
              YES contracts underperform NO at 69/99 price levels
            </div>
            <div className="text-terminal-dim">
              Takers buy hope, makers sell into it
            </div>
          </div>
        </div>
      </Panel>
    </div>
  );
}

function StatCard({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div className="text-center">
      <div className="font-mono text-xxs text-terminal-dim uppercase tracking-wider mb-1">
        {label}
      </div>
      <div className={`font-mono text-lg font-bold ${color}`}>{value}</div>
    </div>
  );
}
