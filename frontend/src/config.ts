/**
 * Runtime configuration and tuning knobs, in one place.
 * Values from the environment are read at build time (Vite `import.meta.env`).
 */
export const config = {
  /**
   * Origin of the API. Empty = same origin (dev proxy / nginx). Set `VITE_API_BASE_URL`
   * to host the frontend apart from the API, e.g. `https://api.example.com`.
   */
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, ''),

  http: {
    /** 429s are retried after `Retry-After`, if the wait is at most this long. */
    maxRetryAfterSeconds: 10,
    rateLimitRetries: 2,
  },

  catalog: {
    /** Items per request. The grid lays rows out over all loaded items, so it need not match the column count. */
    pageSize: 60,
    searchDebounceMs: 300,
  },

  jobs: {
    storageKey: 'phiro.jobs.v1',
    maxStoredJobs: 200,
    /**
     * Live SSE streams at once. Browsers allow ~6 HTTP/1.1 connections per origin;
     * leave room for API calls and the 360° frame downloads.
     */
    maxStreams: 2,
    /** Gap between round-robin polls of the jobs without a stream: keeps us under 120 req/min. */
    pollGapMs: 1500,
    reconnectMs: 3000,
  },

  viewer: {
    minZoom: 1,
    maxZoom: 4,
    doubleTapZoom: 2.5,
    autoplayFrameMs: 90,
    preloadConcurrency: 3,
  },
} as const
