import { useQuery } from '@tanstack/react-query'
import { api } from './api'
import type {
  CandidateJob,
  Company,
  EvaluationReport,
  FunnelRow,
  IntegrityAnalytics,
  Interview,
  Job,
  JobAnalytics,
  ProctoringEvent,
  Review,
  StaffUser,
} from './types'

export const qk = {
  jobs: ['jobs'] as const,
  job: (id: string) => ['jobs', id] as const,
  jobCandidates: (id: string) => ['jobs', id, 'candidates'] as const,
  candidate: (id: string) => ['candidate', id] as const,
  interviews: (jobId?: string) => ['interviews', jobId ?? 'all'] as const,
  evaluation: (id: string) => ['evaluation', id] as const,
  reviews: (id: string) => ['reviews', id] as const,
  timeline: (id: string) => ['timeline', id] as const,
  funnel: (jobId?: string) => ['analytics', 'funnel', jobId ?? 'all'] as const,
  jobAnalytics: ['analytics', 'jobs'] as const,
  integrity: ['analytics', 'integrity'] as const,
  users: ['users'] as const,
  tenant: ['tenant'] as const,
}

export const useJobs = () => useQuery({ queryKey: qk.jobs, queryFn: () => api<Job[]>('/jobs') })

export const useJob = (id: string) => useQuery({ queryKey: qk.job(id), queryFn: () => api<Job>(`/jobs/${id}`) })

export const useJobCandidates = (id: string, opts?: { poll?: boolean }) =>
  useQuery({
    queryKey: qk.jobCandidates(id),
    queryFn: () => api<CandidateJob[]>(`/jobs/${id}/candidates`),
    // Resume parsing is async; poll while anything is still in the queue.
    refetchInterval: (q) => (opts?.poll !== false && q.state.data?.some((c) => c.status === 'PARSING' || c.status === 'APPLIED') ? 4000 : false),
  })

export const useInterviews = (jobId?: string) =>
  useQuery({
    queryKey: qk.interviews(jobId),
    queryFn: () => api<Interview[]>('/interviews', { query: { jobId } }),
  })

export const useFunnel = (jobId?: string, enabled = true) =>
  useQuery({
    queryKey: qk.funnel(jobId),
    queryFn: () => api<{ funnel: FunnelRow[] }>('/analytics/funnel', { query: { jobId } }),
    enabled,
  })

export const useJobAnalytics = (enabled = true) => useQuery({ queryKey: qk.jobAnalytics, queryFn: () => api<JobAnalytics[]>('/analytics/jobs'), enabled })

export const useIntegrity = (enabled = true) => useQuery({ queryKey: qk.integrity, queryFn: () => api<IntegrityAnalytics>('/analytics/integrity'), enabled })

export const useUsers = (enabled = true) => useQuery({ queryKey: qk.users, queryFn: () => api<StaffUser[]>('/users'), enabled })

export const useTenant = () => useQuery({ queryKey: qk.tenant, queryFn: () => api<Company>('/tenants/current') })

export const useEvaluation = (id: string) =>
  useQuery({ queryKey: qk.evaluation(id), queryFn: () => api<EvaluationReport | null>(`/interviews/${id}/evaluation`) })

export const useReviews = (id: string) => useQuery({ queryKey: qk.reviews(id), queryFn: () => api<Review[]>(`/interviews/${id}/reviews`) })

export const useTimeline = (id: string) =>
  useQuery({ queryKey: qk.timeline(id), queryFn: () => api<ProctoringEvent[]>(`/interviews/${id}/proctoring/timeline`) })
