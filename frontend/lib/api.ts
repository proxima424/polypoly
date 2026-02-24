/**
 * API client for PredictTerm backend.
 * All endpoints are proxied through Next.js rewrites to localhost:8000.
 */

const BASE = "/api/v1";

async function fetchAPI<T>(
  endpoint: string,
  params?: Record<string, string | number | boolean | undefined>
): Promise<T> {
  const url = new URL(`${BASE}${endpoint}`, window.location.origin);
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        url.searchParams.set(key, String(value));
      }
    });
  }

  const res = await fetch(url.toString());
  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`);
  }
  return res.json();
}

// ---- TRADER ----
export const traderAPI = {
  leaderboard: (params?: {
    platform?: string;
    limit?: number;
    sort_by?: string;
    category?: string;
  }) => fetchAPI<any>("/trader/leaderboard", params),

  makerTakerSplit: (params?: {
    category?: string;
    price_min?: number;
    price_max?: number;
  }) => fetchAPI<any>("/trader/maker-taker-split", params),

  wealthConcentration: (platform?: string) =>
    fetchAPI<any>("/trader/wealth-concentration", { platform }),
};

// ---- MICRO ----
export const microAPI = {
  makerTakerGap: () => fetchAPI<any>("/micro/maker-taker-gap"),

  priceImpact: (params?: { platform?: string; min_notional?: number }) =>
    fetchAPI<any>("/micro/price-impact", params),

  orderFlowToxicity: (params?: {
    category?: string;
    price_bucket_size?: number;
  }) => fetchAPI<any>("/micro/order-flow-toxicity", params),

  yesNoAsymmetry: () => fetchAPI<any>("/micro/yes-no-asymmetry"),
};

// ---- PRED ----
export const predAPI = {
  calibration: (params?: { platform?: string; bucket_size?: number }) =>
    fetchAPI<any>("/pred/calibration", params),

  brierScores: () => fetchAPI<any>("/pred/brier-scores"),

  longshotBias: () => fetchAPI<any>("/pred/longshot-bias"),

  winRateByPrice: (bucket_size?: number) =>
    fetchAPI<any>("/pred/win-rate-by-price", { bucket_size }),
};

// ---- COMP ----
export const compAPI = {
  volumeComparison: (granularity?: string) =>
    fetchAPI<any>("/comp/volume-comparison", { granularity }),

  tradeSizeDistribution: () => fetchAPI<any>("/comp/trade-size-distribution"),

  activityByHour: () => fetchAPI<any>("/comp/activity-by-hour"),

  categoryBreakdown: () => fetchAPI<any>("/comp/category-breakdown"),
};

// ---- MACRO ----
export const macroAPI = {
  volumeTimeline: (params?: { granularity?: string; platform?: string }) =>
    fetchAPI<any>("/macro/volume-timeline", params),

  categoryEvolution: (granularity?: string) =>
    fetchAPI<any>("/macro/category-evolution", { granularity }),

  marketCreationRate: (granularity?: string) =>
    fetchAPI<any>("/macro/market-creation-rate", { granularity }),

  eventStudy: (params: {
    event_date: string;
    window_days?: number;
    category?: string;
  }) => fetchAPI<any>("/macro/event-study", params),

  summaryStats: () => fetchAPI<any>("/macro/summary-stats"),
};

// ---- BEHAV ----
export const behavAPI = {
  convergence: (params?: { hours_before?: number; bucket_hours?: number }) =>
    fetchAPI<any>("/behav/convergence", params),

  favoriteLongshot: (category?: string) =>
    fetchAPI<any>("/behav/favorite-longshot", { category }),

  yesPreference: () => fetchAPI<any>("/behav/yes-preference"),

  temporalPatterns: () => fetchAPI<any>("/behav/temporal-patterns"),

  recencyBias: () => fetchAPI<any>("/behav/recency-bias"),
};

// ---- SEARCH ----
export const searchAPI = {
  markets: (params: {
    q: string;
    platform?: string;
    status?: string;
    category?: string;
    sort_by?: string;
    limit?: number;
    offset?: number;
  }) => fetchAPI<any>("/search/markets", params),

  market: (ticker: string) => fetchAPI<any>(`/search/markets/${ticker}`),

  marketTrades: (ticker: string, limit?: number) =>
    fetchAPI<any>(`/search/markets/${ticker}/trades`, { limit }),

  categories: () => fetchAPI<any>("/search/categories"),

  stats: () => fetchAPI<any>("/search/stats"),
};
