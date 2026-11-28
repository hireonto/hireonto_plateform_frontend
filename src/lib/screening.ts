import { useQuery } from '@tanstack/react-query'
import { api } from './api'

// ---------- types ----------

export type ScreeningCampaignStatus = 'DRAFT' | 'RUNNING' | 'PAUSED' | 'COMPLETED' | 'CANCELLED'
export type ScreeningCallStatus = 'QUEUED' | 'DIALING' | 'IN_PROGRESS' | 'COMPLETED' | 'NO_ANSWER' | 'BUSY' | 'FAILED' | 'CANCELLED'
export type ScreeningLanguage = 'en-IN' | 'hi-IN' | 'en-US'
export type Recommendation = 'proceed' | 'maybe' | 'not_suitable' | 'incomplete'

export interface ScreeningQuestion {
  key: string
  label: string
  prompt: string
}

export interface CampaignStats {
  total: number
  queued: number
  active: number
  completed: number
  unreached: number
  failed: number
  cancelled: number
}

export interface Extraction {
  fields: Array<{ key: string; label: string; value: string; confidence: 'high' | 'medium' | 'low' }>
  skills: string[]
  current_ctc_lpa: number | null
  expected_ctc_lpa: number | null
  notice_period_days: number | null
  total_experience_years: number | null
  summary: string
  interest_level: 'high' | 'medium' | 'low' | 'unknown'
  recommendation: Recommendation
  red_flags: string[]
}

export interface ScreeningCallRow {
  id: string
  candidateJobId: string | null
  candidateName: string | null
  phone: string
  email: string | null
  status: ScreeningCallStatus
  attempts: number
  extracted: Extraction | null
  summary: string | null
  recommendation: Recommendation | null
  recordingSid: string | null
  durationSec: number | null
  error: string | null
  startedAt: string | null
  answeredAt: string | null
  endedAt: string | null
  createdAt: string
}

export interface TranscriptEntry {
  role: 'agent' | 'candidate'
  text: string
  at: string
  questionKey?: string
  confidence?: number
}

export interface ScreeningCallDetail extends ScreeningCallRow {
  transcript: TranscriptEntry[]
  hasRecording: boolean
  campaign: { id: string; name: string; questions: ScreeningQuestion[]; language: ScreeningLanguage; job: { id: string; title: string } | null }
  candidateJob: { id: string; candidateId: string; status: string } | null
}

export interface ScreeningCampaign {
  id: string
  name: string
  status: ScreeningCampaignStatus
  language: ScreeningLanguage
  greeting: string
  closing: string
  questions: ScreeningQuestion[]
  autoOnShortlist: boolean
  maxConcurrent: number
  defaultCountryCode: string
  startedAt: string | null
  completedAt: string | null
  createdAt: string
  job: { id: string; title: string } | null
  stats: CampaignStats
}

export interface ScreeningCampaignDetail extends ScreeningCampaign {
  calls: ScreeningCallRow[]
  twilioReady: boolean
}

export interface ContactRow {
  name?: string
  phone: string
  email?: string
}

// ---------- queries ----------

export const sk = {
  campaigns: ['screening', 'campaigns'] as const,
  campaign: (id: string) => ['screening', 'campaigns', id] as const,
  call: (id: string) => ['screening', 'calls', id] as const,
}

export const useCampaigns = () =>
  useQuery({
    queryKey: sk.campaigns,
    queryFn: () => api<ScreeningCampaign[]>('/screening/campaigns'),
    refetchInterval: (q) => (q.state.data?.some((c) => c.status === 'RUNNING') ? 8000 : false),
  })

export const useCampaign = (id: string) =>
  useQuery({
    queryKey: sk.campaign(id),
    queryFn: () => api<ScreeningCampaignDetail>(`/screening/campaigns/${id}`),
    // Live while calls are being placed, or while finished calls still await AI analysis.
    refetchInterval: (q) => {
      const d = q.state.data
      if (!d) return false
      const pendingAnalysis = d.calls.some((c) => c.status === 'COMPLETED' && !c.extracted)
      return d.status === 'RUNNING' || pendingAnalysis ? 4000 : false
    },
  })

export const useScreeningCall = (id: string | null) =>
  useQuery({
    queryKey: sk.call(id ?? ''),
    queryFn: () => api<ScreeningCallDetail>(`/screening/calls/${id}`),
    enabled: !!id,
    refetchInterval: (q) => {
      const d = q.state.data
      if (!d) return false
      const live = d.status === 'DIALING' || d.status === 'IN_PROGRESS'
      const waiting = d.status === 'COMPLETED' && (!d.extracted || !d.hasRecording)
      return live ? 2500 : waiting ? 5000 : false
    },
  })

// ---------- presets ----------

export const PRESET_QUESTIONS: Array<ScreeningQuestion & { default: boolean }> = [
  { key: 'total_experience', label: 'Total experience', prompt: 'How many years of total work experience do you have?', default: true },
  {
    key: 'current_role',
    label: 'Current role & responsibilities',
    prompt: 'Could you briefly tell me about your current role and your main responsibilities?',
    default: true,
  },
  { key: 'key_skills', label: 'Key skills', prompt: 'Which skills and technologies do you work with the most?', default: true },
  { key: 'current_ctc', label: 'Current CTC', prompt: 'What is your current annual CTC, including fixed and variable pay?', default: true },
  { key: 'expected_ctc', label: 'Expected CTC', prompt: 'What is your expected annual CTC for this role?', default: true },
  { key: 'notice_period', label: 'Notice period', prompt: 'What is your notice period, and is it negotiable?', default: true },
  { key: 'reason_for_change', label: 'Reason for change', prompt: 'What is the main reason you are looking for a change?', default: false },
  {
    key: 'location',
    label: 'Location / relocation',
    prompt: 'Where are you currently based, and are you open to relocating or working from our office?',
    default: false,
  },
  { key: 'interview_availability', label: 'Interview availability', prompt: 'When would you be available for the next interview round?', default: false },
]

export const DEFAULT_GREETING =
  'Hi {name}, this is the hiring assistant from {company}, calling about the {job} role you applied for. This call is recorded for our hiring team and takes about three minutes.'

export const DEFAULT_CLOSING = 'Thank you for your time. Our team will review your details and get back to you soon. Have a great day!'

export const LANGUAGES: Array<{ id: ScreeningLanguage; label: string }> = [
  { id: 'en-IN', label: 'English (India)' },
  { id: 'hi-IN', label: 'Hindi / Hinglish' },
  { id: 'en-US', label: 'English (US)' },
]

export const CALL_STATUS_LABEL: Record<ScreeningCallStatus, string> = {
  QUEUED: 'Queued',
  DIALING: 'Ringing',
  IN_PROGRESS: 'On call',
  COMPLETED: 'Completed',
  NO_ANSWER: 'No answer',
  BUSY: 'Busy',
  FAILED: 'Failed',
  CANCELLED: 'Cancelled',
}

export const RECOMMENDATION_LABEL: Record<Recommendation, string> = {
  proceed: 'Proceed',
  maybe: 'Maybe',
  not_suitable: 'Not suitable',
  incomplete: 'Incomplete',
}

// ---------- CSV ----------

/** Minimal RFC-4180 CSV parser (quoted fields, escaped quotes, CRLF). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  const src = text.replace(/^﻿/, '')
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        field += '"'
        i++
      } else if (ch === '"') quoted = false
      else field += ch
    } else if (ch === '"') quoted = true
    else if (ch === ',' || ch === ';' || ch === '\t') {
      row.push(field)
      field = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++
      row.push(field)
      if (row.some((c) => c.trim())) rows.push(row)
      row = []
      field = ''
    } else field += ch
  }
  row.push(field)
  if (row.some((c) => c.trim())) rows.push(row)
  return rows.map((r) => r.map((c) => c.trim()))
}

const PHONE_COLS = ['phone', 'mobile', 'number', 'contact', 'phone number', 'mobile number', 'contact number', 'phone_number', 'mobile_no', 'mobileno']
const NAME_COLS = ['name', 'full name', 'candidate', 'candidate name', 'full_name', 'first name', 'firstname']
const EMAIL_COLS = ['email', 'e-mail', 'email id', 'email address', 'mail']

/** Maps CSV rows to contacts. Works with a header row (name/phone/email in any order) or without one. */
export function csvToContacts(text: string): { contacts: ContactRow[]; invalid: number } {
  const rows = parseCsv(text)
  if (!rows.length) return { contacts: [], invalid: 0 }
  const header = rows[0].map((h) => h.toLowerCase())
  const find = (names: string[]) => header.findIndex((h) => names.includes(h))
  let phoneI = find(PHONE_COLS)
  let nameI = find(NAME_COLS)
  let emailI = find(EMAIL_COLS)
  const hasHeader = phoneI >= 0
  const body = hasHeader ? rows.slice(1) : rows
  if (!hasHeader) {
    // Guess: the column that looks most like phone numbers.
    const sample = body.slice(0, 20)
    const width = Math.max(...sample.map((r) => r.length))
    const score = (i: number) => sample.filter((r) => /^\+?[\d\s\-()]{8,}$/.test(r[i] ?? '')).length
    phoneI = [...Array(width).keys()].sort((a, b) => score(b) - score(a))[0] ?? 0
    emailI = [...Array(width).keys()].find((i) => sample.some((r) => /@/.test(r[i] ?? ''))) ?? -1
    nameI = [...Array(width).keys()].find((i) => i !== phoneI && i !== emailI) ?? -1
  }
  let invalid = 0
  const contacts: ContactRow[] = []
  for (const r of body) {
    const phone = (r[phoneI] ?? '').trim()
    if (!/\d{6,}/.test(phone.replace(/[^\d]/g, ''))) {
      invalid++
      continue
    }
    contacts.push({
      phone,
      name: nameI >= 0 ? r[nameI] || undefined : undefined,
      email: emailI >= 0 ? r[emailI] || undefined : undefined,
    })
  }
  return { contacts, invalid }
}

/** Downloads campaign results as CSV (one column per screening question). */
export function exportCampaignCsv(c: ScreeningCampaignDetail) {
  const esc = (v: unknown) => {
    const s = v == null ? '' : String(v)
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const head = ['Name', 'Phone', 'Email', 'Status', 'Duration (s)', ...c.questions.map((q) => q.label), 'Skills', 'Recommendation', 'Summary', 'Red flags']
  const lines = c.calls.map((call) => {
    const fields = new Map(call.extracted?.fields.map((f) => [f.key, f.value]) ?? [])
    return [
      call.candidateName,
      call.phone,
      call.email,
      CALL_STATUS_LABEL[call.status],
      call.durationSec,
      ...c.questions.map((q) => fields.get(q.key) ?? ''),
      call.extracted?.skills.join('; '),
      call.recommendation ? RECOMMENDATION_LABEL[call.recommendation] : '',
      call.summary,
      call.extracted?.red_flags.join('; '),
    ]
      .map(esc)
      .join(',')
  })
  const blob = new Blob([[head.map(esc).join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `${c.name.replace(/[^\w-]+/g, '_')}_results.csv`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

export function duration(sec: number | null | undefined) {
  if (sec == null) return '—'
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${m}:${String(s).padStart(2, '0')}`
}
