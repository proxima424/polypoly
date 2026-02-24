"use client";

import { ReactNode } from "react";

interface PanelProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  className?: string;
  loading?: boolean;
  error?: string | null;
  headerRight?: ReactNode;
}

export function Panel({
  title,
  subtitle,
  children,
  className = "",
  loading = false,
  error = null,
  headerRight,
}: PanelProps) {
  return (
    <div
      className={`
      bg-terminal-surface border border-terminal-border rounded-sm
      panel-glow flex flex-col overflow-hidden ${className}
    `}
    >
      {/* Panel Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-terminal-border bg-terminal-command/50">
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-terminal-green" />
          <h3 className="font-mono text-xs font-semibold text-terminal-text tracking-wider uppercase">
            {title}
          </h3>
          {subtitle && (
            <span className="font-mono text-xxs text-terminal-dim">
              {subtitle}
            </span>
          )}
        </div>
        {headerRight && <div className="flex items-center gap-2">{headerRight}</div>}
      </div>

      {/* Panel Content */}
      <div className="flex-1 overflow-auto p-3">
        {loading ? (
          <div className="flex items-center justify-center h-full min-h-[100px]">
            <div className="flex items-center gap-2 text-terminal-dim font-mono text-sm">
              <div className="w-2 h-2 bg-terminal-green rounded-full animate-pulse" />
              Loading...
            </div>
          </div>
        ) : error ? (
          <div className="flex items-center justify-center h-full min-h-[100px]">
            <div className="text-terminal-red font-mono text-sm">{error}</div>
          </div>
        ) : (
          children
        )}
      </div>
    </div>
  );
}
