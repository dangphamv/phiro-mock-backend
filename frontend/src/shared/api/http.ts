import { config } from '@/config'

/** Error from the API, in its `{"error": {"code", "message"}}` envelope, or a transport-level HTTP error. */
export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly retryAfter?: number

  constructor(status: number, code: string, message: string, retryAfter?: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.retryAfter = retryAfter
  }
}

export const isApiError = (err: unknown, status?: number): err is ApiError =>
  err instanceof ApiError && (status === undefined || err.status === status)

/** Absolute or same-origin URL for an API path, or for a URL the API returned (e.g. `/img/...`). */
export function apiUrl(path: string): string {
  return /^https?:\/\//.test(path) ? path : `${config.apiBaseUrl}${path}`
}

export interface RequestOptions {
  method?: 'GET' | 'POST'
  query?: Record<string, string | number | null | undefined>
  body?: unknown
  signal?: AbortSignal
  /** How many times a 429 is retried after waiting `Retry-After`. */
  rateLimitRetries?: number
}

const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms)
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer)
        reject(signal.reason)
      },
      { once: true },
    )
  })

async function toApiError(res: Response): Promise<ApiError> {
  const retryAfter = Number(res.headers.get('Retry-After')) || undefined
  try {
    const data = await res.json()
    if (data?.error) return new ApiError(res.status, data.error.code, data.error.message, retryAfter)
  } catch {
    // non-JSON error body
  }
  return new ApiError(res.status, 'http_error', `Request failed (${res.status})`, retryAfter)
}

function buildUrl(path: string, query?: RequestOptions['query']): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value))
  }
  const qs = params.toString()
  return apiUrl(qs ? `${path}?${qs}` : path)
}

/** JSON request to the API. Waits and retries on 429; throws `ApiError` for any other non-2xx. */
export async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const { method = 'GET', query, body, signal, rateLimitRetries = config.http.rateLimitRetries } = opts
  const url = buildUrl(path, query)
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, {
      method,
      signal,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    if (res.ok) return (await res.json()) as T

    const error = await toApiError(res)
    const wait = error.retryAfter ?? 1
    if (res.status === 429 && attempt < rateLimitRetries && wait <= config.http.maxRetryAfterSeconds) {
      await sleep(wait * 1000, signal)
      continue
    }
    throw error
  }
}
