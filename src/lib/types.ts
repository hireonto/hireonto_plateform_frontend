// Shapes returned by hiremind-backend (see prisma/schema.prisma + services).

export type UserRole = 'ADMIN' | 'RECRUITER' | 'INTERVIEWER'
export type UserStatus = 'ACTIVE' | 'INVITED' | 'DISABLED'

export type CandidateJobStatus =
  'APPLIED' | 'PARSING' | 'PARSED' | 'SHORTLISTED' | 'REJECTED' | 'ON_HOLD' | 'INTERVIEW_SCHEDULED' | 'INTERVIEW_IN_PROGRESS' | 'INTERVIEW_COMPLETED' | 'HIRED'

export type InterviewStatus = 'PENDING' | 'INVITED' | 'IN_PROGRESS' | 'COMPLETED' | 'EXPIRED' | 'CANCELLED' | 'TERMINATED'

export interface AuthTokens {
  accessToken: string
  refreshToken: string
  expiresIn: string
}

export interface CompanyBranding {
  id: string
  name: string
  slug: string
  logoUrl: string | null
  primaryColor: string | null
  secondaryColor: string | null
  timezone: string
}

export interface Me {
  id: string
  companyId: string
  email: string
  firstName: string
  lastName: string
  role: UserRole
  status: UserStatus
  lastLoginAt: string | null
  company: CompanyBranding
}

export interface Plan {
  id: string
  name: string
  interviewsPerMonth: number
  maxActiveJobs: number
  maxUsers: number
}

export type IntegrationsStatus = {
  google: { connected: boolean; email?: string }
  microsoft: { connected: boolean; email?: string }
  twilio: { configured: boolean; fromNumber?: string }
}

export type PlanFeatures = {
  sourcing_agent: boolean
  pstn_outbound: boolean
  calendar_sync: boolean
  multi_round: boolean
}

export type JobRoundType = 'L1_AI' | 'L2_TECH' | 'DIRECTOR' | 'CODING' | 'CUSTOM'
export type RoundConductor = 'AI' | 'HUMAN'
export type MeetProvider = 'GOOGLE_MEET' | 'MICROSOFT_TEAMS' | 'LIVEKIT' | 'PSTN'
export type SourcingSource = 'NAUKRI' | 'LINKEDIN' | 'MANUAL'
export type RecruitmentDecisionOutcome = 'HOLD' | 'SELECT' | 'REJECT'

export interface JobRound {
  id: string
  jobId: string
  orderIndex: number
  label: string
  roundType: JobRoundType
  conductor: RoundConductor
  meetProvider: MeetProvider
  durationMinutes: number
}

export interface SourcingAgentConfig {
  id: string
  jobId: string
  enabled: boolean
  sources: SourcingSource[]
  atsMinScore: number
  nonAtsMaxPercent: number
  searchKeywords: string | null
  lastRunAt: string | null
  lastRunSummary: Record<string, unknown>
}

export interface Usage {
  id: string
  periodStart: string
  periodEnd: string
  interviewsUsed: number
}

export interface Company extends CompanyBranding {
  plan: Plan
  usage: Usage[]
}

export interface StaffUser {
  id: string
  email: string
  firstName: string
  lastName: string
  role: UserRole
  status: UserStatus
  lastLoginAt: string | null
  createdAt: string
}

export interface InterviewConfig {
  id: string
  jobId: string
  durationMinutes: number
  windowHours: number
  maxFollowUps: number
  codingEnabled: boolean
  proctoringEnabled: boolean
  questionCount: number
}

export interface QuestionBankDoc {
  id: string
  fileName: string
  storageKey: string
  parsedAt: string | null
  createdAt: string
}

export interface Job {
  id: string
  title: string
  description: string | null
  location: string | null
  isActive: boolean
  autoShortlistThreshold: number | null
  jdStorageKey: string | null
  createdById: string | null
  createdAt: string
  updatedAt: string
  interviewConfig: InterviewConfig | null
  questionBanks?: QuestionBankDoc[]
}

export interface CandidateSummary {
  id: string
  email: string | null
  phone: string | null
  firstName: string | null
  lastName: string | null
  tags: string[]
}

export interface HistoryEntry {
  at: string
  event: string
  [k: string]: unknown
}

export interface CandidateJob {
  id: string
  candidateId: string
  jobId: string
  status: CandidateJobStatus
  fitScore: number | null
  fitExplanation: string | null
  shortlistedAt: string | null
  rejectedAt: string | null
  holdAt: string | null
  history: HistoryEntry[]
  createdAt: string
  updatedAt: string
  candidate: CandidateSummary
}

export interface Resume {
  id: string
  fileName: string
  mimeType: string | null
  parseStatus: string
  parsedText: string | null
  createdAt: string
}

export interface CandidateProfile extends CandidateSummary {
  notes: string | null
  timezone: string | null
  createdAt: string
  resumes: Resume[]
  candidateJobs: Array<Omit<CandidateJob, 'candidate'> & { job: { id: string; title: string } }>
}

export interface Interview {
  id: string
  jobId: string
  candidateId: string
  status: InterviewStatus
  windowStart: string
  windowEnd: string
  startedAt: string | null
  finishedAt: string | null
  strikeCount: number
  createdAt: string
  candidate: { id: string; email: string | null; firstName: string | null; lastName: string | null }
  job: { id: string; title: string }
}

export interface EvaluationReport {
  id: string
  interviewId: string
  overallScore: number | null
  recommendation: string | null
  summary: string | null
  details: { dimensions?: Record<string, number>; [k: string]: unknown }
  humanOverride: { overrideScore?: number; notes?: string; [k: string]: unknown } | null
  finalDecision: string | null
  createdAt: string
  updatedAt: string
}

export interface Review {
  id: string
  interviewId: string
  reviewerId: string | null
  guestLinkId: string | null
  score: number | null
  comments: string | null
  createdAt: string
  reviewer: { id: string; firstName: string; lastName: string; email: string } | null
}

export interface GuestLink {
  id: string
  token: string
  expiresAt: string
}

export interface ProctoringEvent {
  id: string
  interviewId: string
  eventType: string
  severity: string
  payload: Record<string, unknown>
  clientTimestamp: string | null
  receivedAt: string
}

export interface AuditLog {
  id: string
  actorId: string | null
  action: string
  resourceType: string
  resourceId: string
  metadata: Record<string, unknown>
  ipAddress: string | null
  userAgent: string | null
  createdAt: string
}

export interface FunnelRow {
  status: CandidateJobStatus
  _count: number
}

export interface JobAnalytics {
  jobId: string
  title: string
  candidates: number
  avgFit: number
  interviews: number
  completedInterviews: number
}

export interface RecruiterAnalytics {
  user: { id: string; email: string; firstName: string; lastName: string }
  jobsCreated: number
}

export interface IntegrityAnalytics {
  avgRisk: number
  terminatedCount: number
  sampleSize: number
}

export interface PresignedUpload {
  url: string
  key: string
  bucket: string
  expiresIn: number
}

export interface InterviewPreview {
  status: InterviewStatus
  windowEnd: string
  jobTitle: string
  company: {
    name: string
    logoUrl: string | null
    primaryColor: string | null
    secondaryColor: string | null
  }
}
