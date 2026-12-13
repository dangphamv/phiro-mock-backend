import { apiUrl, request } from '@/shared/api/http'
import type { JobSnapshot } from './types'

const jobPath = (id: string) => `/api/jobs/${encodeURIComponent(id)}`

export const createJob = (label: string) =>
  request<{ job_id: string }>('/api/jobs', { method: 'POST', body: { label: label.slice(0, 100) } })

/** No 429 retry: the sync engine has its own back-off and must not stall its round-robin. */
export const fetchJob = (id: string, signal?: AbortSignal) =>
  request<JobSnapshot>(jobPath(id), { signal, rateLimitRetries: 0 })

export const cancelJob = (id: string) => request<JobSnapshot>(`${jobPath(id)}/cancel`, { method: 'POST' })

export const jobEventsUrl = (id: string) => apiUrl(`${jobPath(id)}/events`)
