"use client";

import { useEffect, useState } from "react";
import { Panel } from "@/components/terminal/Panel";
import { searchAPI } from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/utils";

interface SearchResultsProps {
  query: string;
}

export function SearchResults({ query }: SearchResultsProps) {
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    if (!query) return;
    setLoading(true);
    searchAPI
      .markets({ q: query, limit: 100 })
      .then((res) => {
        setResults(res.data || []);
        setTotal(res.count || 0);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [query]);

  return (
    <div className="space-y-3">
      <div className="font-mono text-xs text-terminal-dim">
        SEARCH — Results for &quot;{query}&quot; ({total} markets found)
      </div>

      <Panel
        title="MARKET SEARCH"
        subtitle={`"${query}" — ${total} results`}
        loading={loading}
        error={error}
      >
        <div className="overflow-x-auto">
          <table className="data-table w-full">
            <thead>
              <tr>
                <th>Ticker</th>
                <th>Title</th>
                <th>Category</th>
                <th>Status</th>
                <th>Result</th>
                <th>Volume</th>
                <th>Close Date</th>
              </tr>
            </thead>
            <tbody>
              {results.map((row: any) => (
                <tr key={row.ticker}>
                  <td className="text-terminal-blue font-semibold">
                    {row.ticker}
                  </td>
                  <td className="max-w-[300px] truncate" title={row.title}>
                    {row.title}
                  </td>
                  <td className="text-terminal-muted">{row.category}</td>
                  <td>
                    <span
                      className={`px-1.5 py-0.5 rounded text-xxs font-mono ${
                        row.status === "finalized"
                          ? "bg-terminal-green/20 text-terminal-green"
                          : row.status === "open"
                          ? "bg-terminal-blue/20 text-terminal-blue"
                          : "bg-terminal-dim/20 text-terminal-dim"
                      }`}
                    >
                      {row.status}
                    </span>
                  </td>
                  <td>
                    {row.result ? (
                      <span
                        className={
                          row.result === "yes"
                            ? "text-terminal-green"
                            : "text-terminal-red"
                        }
                      >
                        {row.result.toUpperCase()}
                      </span>
                    ) : (
                      <span className="text-terminal-dim">—</span>
                    )}
                  </td>
                  <td className="text-terminal-green">
                    {row.volume ? formatCurrency(row.volume / 100) : "—"}
                  </td>
                  <td className="text-terminal-dim">
                    {row.close_time ? formatDate(row.close_time) : "—"}
                  </td>
                </tr>
              ))}
              {results.length === 0 && !loading && (
                <tr>
                  <td colSpan={7} className="text-center text-terminal-dim py-8">
                    No markets found for &quot;{query}&quot;
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
