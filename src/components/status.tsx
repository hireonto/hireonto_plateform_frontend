import { humanize } from '../lib/format'
import type { CandidateJobStatus, InterviewStatus, UserRole } from '../lib/types'
import { Badge, type Tone } from './ui'

export const CANDIDATE_STATUS_ORDER: CandidateJobStatus[] = [
  'APPLIED',
  'PARSING',
  'PARSED',
  'SHORTLISTED',
  'ON_HOLD',
  'INTERVIEW_SCHEDULED',
  'INTERVIEW_IN_PROGRESS',
  'INTERVIEW_COMPLETED',
  'HIRED',
  'REJECTED',
]

const candidateTone: Record<CandidateJobStatus, Tone> = {
  APPLIED: 'neutral',
  PARSING: 'blue',
  PARSED: 'cyan',
  SHORTLISTED: 'violet',
  REJECTED: 'red',
  ON_HOLD: 'amber',
  INTERVIEW_SCHEDULED: 'brand',
  INTERVIEW_IN_PROGRESS: 'blue',
  INTERVIEW_COMPLETED: 'green',
  HIRED: 'green',
}

const candidateLabel: Partial<Record<CandidateJobStatus, string>> = {
  INTERVIEW_SCHEDULED: 'Invited',
  INTERVIEW_IN_PROGRESS: 'Interviewing',
  INTERVIEW_COMPLETED: 'Interviewed',
  ON_HOLD: 'On hold',
}

export const candidateStatusLabel = (s: CandidateJobStatus) => candidateLabel[s] ?? humanize(s)

export function CandidateStatusBadge({ status }: { status: CandidateJobStatus }) {
  return (
    <Badge tone={candidateTone[status]} dot>
      {candidateStatusLabel(status)}
    </Badge>
  )
}

const interviewTone: Record<InterviewStatus, Tone> = {
  PENDING: 'neutral',
  INVITED: 'brand',
  IN_PROGRESS: 'blue',
  COMPLETED: 'green',
  EXPIRED: 'amber',
  CANCELLED: 'neutral',
  TERMINATED: 'red',
}

export function InterviewStatusBadge({ status }: { status: InterviewStatus }) {
  return (
    <Badge tone={interviewTone[status]} dot>
      {status === 'IN_PROGRESS' ? 'Live' : humanize(status)}
    </Badge>
  )
}

export function RoleBadge({ role }: { role: UserRole }) {
  const tone: Record<UserRole, Tone> = { ADMIN: 'violet', RECRUITER: 'cyan', INTERVIEWER: 'neutral' }
  return <Badge tone={tone[role]}>{humanize(role)}</Badge>
}

export function severityTone(sev: string): Tone {
  if (sev === 'strike' || sev === 'critical') return 'red'
  if (sev === 'warning') return 'amber'
  return 'neutral'
}

export function decisionTone(d: string | null | undefined): Tone {
  const v = (d ?? '').toLowerCase()
  if (v.includes('no') || v.includes('reject')) return 'red'
  if (v.includes('hire') || v.includes('advance')) return 'green'
  if (v) return 'amber'
  return 'neutral'
}
