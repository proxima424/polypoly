import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format a number as currency with appropriate scale suffix.
 */
export function formatCurrency(value: number, decimals = 2): string {
  if (Math.abs(value) >= 1e9) return `$${(value / 1e9).toFixed(decimals)}B`;
  if (Math.abs(value) >= 1e6) return `$${(value / 1e6).toFixed(decimals)}M`;
  if (Math.abs(value) >= 1e3) return `$${(value / 1e3).toFixed(decimals)}K`;
  return `$${value.toFixed(decimals)}`;
}

/**
 * Format a number with commas.
 */
export function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

/**
 * Format a percentage.
 */
export function formatPct(value: number, decimals = 2): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(decimals)}%`;
}

/**
 * Format a date string.
 */
export function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/**
 * Determine the CSS class for a numeric value (green for positive, red for negative).
 */
export function numColor(value: number): string {
  if (value > 0) return "text-terminal-green";
  if (value < 0) return "text-terminal-red";
  return "text-terminal-muted";
}
