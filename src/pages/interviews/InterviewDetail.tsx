import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  Ban,
  Brain,
  CalendarPlus,
  Check,
  Copy,
  Link2,
  MessageSquare,
  MessagesSquare,
  Radio,
  Send,
  ShieldAlert,
  Sparkles,
  Star,
  UserCheck,
} from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { InterviewStatusBadge, decisionTone, severityTone } from '../../components/status'
import { Avatar, Badge, Button, Card, CardHeader, Confirm, Empty, Field, Modal, Range, ScoreRing, Select, Skeleton, Textarea, cn } from '../../components/ui'
import { api, errMsg } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { dateTime, fullName, humanize, initials, pct, relTime } from '../../lib/format'
import { qk, useEvaluation, useInterviews, useReviews, useTimeline } from '../../lib/queries'
import { useRecruiterSocket } from '../../lib/socket'
import type { EvaluationReport, GuestLink, Interview } from '../../lib/types'
import { ExtendModal, ResendModal, Strikes, useInterviewActions } from './parts'

export default function InterviewDetail() {
  const { interviewId = '' } = useParams()
  const { canEdit } = useAuth()
  const interviews = useInterviews()
  const iv = interviews.data?.find((i) => i.id === interviewId)
  const { cancel } = useInterviewActions()
  const [extendOpen, setExtendOpen] = useState(false)
  const [resendOpen, setResendOpen] = useState(false)
  const [cancelOpen, setCancelOpen] = useState(false)
  const live = useLiveWatch(interviewId)

  if (interviews.isPending)
    return (
      <div className="space-y-4">
        <Skeleton className="h-24" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    )
  if (!iv)
    return (
      <Card>
        <Empty
          title="Interview not found"
          action={
            <Link to="/interviews">
              <Button>Back to interviews</Button>
            </Link>
          }
        />
      </Card>
    )

  const open = ['PENDING', 'INVITED', 'IN_PROGRESS', 'EXPIRED'].includes(iv.status)

  return (
    <>
      <Link to="/interviews" className="mb-4 inline-flex items-center gap-1.5 text-sm text-white/50 hover:text-white">
        <ArrowLeft className="size-4" /> Interviews
      </Link>

      <Card className="mb-4 p-5 sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4">
            <Avatar text={initials(iv.candidate)} className="size-14 rounded-2xl text-base" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <Link to={`/candidates/${iv.candidate.id}`} className="text-xl font-semibold text-white hover:underline">
                  {fullName(iv.candidate)}
                </Link>
                <InterviewStatusBadge status={iv.status} />
                {live.connected && iv.status === 'IN_PROGRESS' && (
                  <Badge tone="red" className="animate-pulse">
                    <Radio className="size-3" /> Watching live
                  </Badge>
                )}
              </div>
              <div className="mt-1 text-sm text-white/50">
                <Link to={`/jobs/${iv.job.id}`} className="hover:text-white">
                  {iv.job.title}
                </Link>{' '}
                · {iv.candidate.email}
              </div>
            </div>
          </div>
          {canEdit && (
            <div className="flex flex-wrap gap-2">
              <Button size="sm" icon={<Send className="size-3.5" />} disabled={!open} onClick={() => setResendOpen(true)}>
                Resend invite
              </Button>
              <Button size="sm" icon={<CalendarPlus className="size-3.5" />} disabled={iv.status === 'COMPLETED'} onClick={() => setExtendOpen(true)}>
                Extend
              </Button>
              <Button size="sm" variant="danger" icon={<Ban className="size-3.5" />} disabled={!open} onClick={() => setCancelOpen(true)}>
                Cancel
              </Button>
            </div>
          )}
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 border-t border-white/[0.07] pt-5 sm:grid-cols-4">
          <Meta label="Invited" value={dateTime(iv.windowStart)} />
          <Meta label="Deadline" value={dateTime(iv.windowEnd)} sub={relTime(iv.windowEnd)} />
          <Meta label="Started" value={dateTime(iv.startedAt)} sub={iv.finishedAt ? `Finished ${relTime(iv.finishedAt)}` : undefined} />
          <Meta label="Strikes" value={<Strikes n={iv.strikeCount} />} sub={`${iv.strikeCount} of 3`} />
        </div>
      </Card>

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-4">
          <EvaluationCard interview={iv} />
          {live.transcript.length > 0 && (
            <Card>
              <CardHeader title="Live transcript" icon={<Radio className="size-4" />} />
              <div className="max-h-72 space-y-2 overflow-y-auto px-5 pb-5">
                {live.transcript.map((t, i) => (
                  <p key={i} className="rounded-xl bg-white/[0.04] px-3 py-2 text-sm text-white/80">
                    {t}
                  </p>
                ))}
              </div>
            </Card>
          )}
          <PlanCard interviewId={iv.id} />
          <TranscriptCard interviewId={iv.id} />
          <ReviewsCard interview={iv} />
        </div>
        <ProctoringCard interviewId={iv.id} />
      </div>

      <ExtendModal interview={extendOpen ? iv : null} onClose={() => setExtendOpen(false)} />
      <ResendModal interview={resendOpen ? iv : null} onClose={() => setResendOpen(false)} />
      <Confirm
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        danger
        title="Cancel this interview?"
        description="The candidate's link will stop working."
        confirmLabel="Cancel interview"
        loading={cancel.isPending}
        onConfirm={() => cancel.mutate(iv.id, { onSuccess: () => setCancelOpen(false) })}
      />
    </>
  )
}

function Meta({ label, value, sub }: { label: string; value: ReactNode; sub?: string }) {
  return (
    <div>
      <div className="text-[11px] tracking-wide text-white/40 uppercase">{label}</div>
      <div className="mt-1 text-sm font-medium text-white">{value}</div>
      {sub && <div className="text-xs text-white/40">{sub}</div>}
    </div>
  )
}

function useLiveWatch(interviewId: string) {
  const qc = useQueryClient()
  const { socket, connected } = useRecruiterSocket()
  const [transcript, setTranscript] = useState<string[]>([])
  useEffect(() => {
    if (!socket || !connected) return
    socket.emit('watch_interview', { interviewId })
    const onFlag = () => {
      qc.invalidateQueries({ queryKey: qk.timeline(interviewId) })
      qc.invalidateQueries({ queryKey: ['interviews'] })
    }
    const onTranscript = (seg: { text: string }) => setTranscript((t) => [...t, seg.text].slice(-50))
    socket.on('proctoring_flag', onFlag)
    socket.on('live_transcript', onTranscript)
    return () => {
      socket.off('proctoring_flag', onFlag)
      socket.off('live_transcript', onTranscript)
    }
  }, [socket, connected, interviewId, qc])
  return { connected, transcript }
}

// ---------- Evaluation ----------

const DECISIONS = [
  { value: 'hire', label: 'Hire' },
  { value: 'advance', label: 'Advance to next round' },
  { value: 'hold', label: 'Hold' },
  { value: 'no_hire', label: 'No hire' },
]

function EvaluationCard({ interview }: { interview: Interview }) {
  const { canEdit } = useAuth()
  const qc = useQueryClient()
  const report = useEvaluation(interview.id)
  const [overrideOpen, setOverrideOpen] = useState(false)

  const trigger = useMutation({
    mutationFn: () => api(`/interviews/${interview.id}/evaluation/trigger`, { method: 'POST' }),
    onSuccess: () => {
      toast.success('Evaluation complete')
      qc.invalidateQueries({ queryKey: qk.evaluation(interview.id) })
    },
    onError: (e) => toast.error(errMsg(e)),
  })

  const r = report.data
  const dims = Object.entries(r?.details?.dimensions ?? {})
  const finalScore = r?.humanOverride?.overrideScore ?? r?.overallScore
  const strengths = Array.isArray(r?.details?.strengths) ? (r.details.strengths as string[]) : []
  const concerns = Array.isArray(r?.details?.concerns) ? (r.details.concerns as string[]) : []
  const authenticity = r?.details?.authenticity as Authenticity | undefined

  return (
    <Card>
      <CardHeader
        title="AI evaluation"
        subtitle={r ? `Updated ${relTime(r.updatedAt)}` : 'Scores, recommendation and summary'}
        icon={<Brain className="size-4" />}
        action={
          canEdit &&
          r && (
            <div className="flex gap-2">
              <Button size="sm" variant="ghost" loading={trigger.isPending} onClick={() => trigger.mutate()}>
                Re-run
              </Button>
              <Button size="sm" icon={<UserCheck className="size-3.5" />} onClick={() => setOverrideOpen(true)}>
                Decide
              </Button>
            </div>
          )
        }
      />
      {report.isPending ? (
        <Skeleton className="mx-5 mb-5 h-40" />
      ) : !r ? (
        <Empty
          icon={<Sparkles className="size-6" />}
          title="Not evaluated yet"
          description={
            interview.status === 'COMPLETED'
              ? 'Run the AI evaluation to score answers and analyse proctoring signals.'
              : 'You can evaluate once the candidate finishes.'
          }
          action={
            canEdit && (
              <Button variant="primary" icon={<Sparkles className="size-4" />} loading={trigger.isPending} onClick={() => trigger.mutate()}>
                Run AI evaluation
              </Button>
            )
          }
        />
      ) : (
        <div className="px-5 pb-5">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            <ScoreRing value={finalScore} size={120} label={r.humanOverride?.overrideScore != null ? 'override' : 'overall'} />
            <div className="min-w-0 flex-1 space-y-3">
              <div className="flex flex-wrap gap-2">
                {r.recommendation && <Badge tone={decisionTone(r.recommendation)}>AI: {humanize(r.recommendation)}</Badge>}
                {r.finalDecision && (
                  <Badge tone={decisionTone(r.finalDecision)}>
                    <Check className="size-3" /> Final: {humanize(r.finalDecision)}
                  </Badge>
                )}
                {r.humanOverride?.overrideScore != null && <Badge tone="violet">AI score {pct(r.overallScore)}</Badge>}
              </div>
              {r.summary && <p className="text-sm leading-relaxed text-white/70">{r.summary}</p>}
              {typeof r.humanOverride?.notes === 'string' && r.humanOverride.notes && (
                <p className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-white/65 italic">“{r.humanOverride.notes}”</p>
              )}
            </div>
          </div>
          {dims.length > 0 && (
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {dims.map(([k, v]) => (
                <div key={k}>
                  <div className="mb-1.5 flex justify-between text-xs">
                    <span className="text-white/60">{humanize(k)}</span>
                    <span className="font-medium text-white tabular-nums">{pct(v)}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-white/10">
                    <div className="brand-gradient h-full rounded-full" style={{ width: `${Math.max(0, Math.min(1, v)) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
          {(strengths.length > 0 || concerns.length > 0) && (
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <PointList title="Strengths" items={strengths} tone="text-emerald-300" />
              <PointList title="Concerns" items={concerns} tone="text-amber-300" />
            </div>
          )}
          {authenticity && <AuthenticityPanel a={authenticity} />}
        </div>
      )}
      {r && <OverrideModal open={overrideOpen} onClose={() => setOverrideOpen(false)} report={r} interviewId={interview.id} />}
    </Card>
  )
}

function OverrideModal({ open, onClose, report, interviewId }: { open: boolean; onClose: () => void; report: EvaluationReport; interviewId: string }) {
  const qc = useQueryClient()
  const [score, setScore] = useState(report.humanOverride?.overrideScore ?? report.overallScore ?? 0.5)
  const [decision, setDecision] = useState(report.finalDecision ?? report.recommendation ?? 'hire')
  const [notes, setNotes] = useState((report.humanOverride?.notes as string) ?? '')
  const save = useMutation({
    mutationFn: () =>
      api(`/interviews/${interviewId}/evaluation/override`, {
        body: { overrideScore: score, finalDecision: decision, humanOverride: { notes } },
      }),
    onSuccess: () => {
      toast.success('Decision saved')
      qc.invalidateQueries({ queryKey: qk.evaluation(interviewId) })
      onClose()
    },
    onError: (e) => toast.error(errMsg(e)),
  })
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Final decision"
      description="Your call overrides the AI recommendation. It's recorded in the audit log."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" loading={save.isPending} onClick={() => save.mutate()}>
            Save decision
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <Range label="Adjusted score" min={0} max={1} step={0.01} value={score} onChange={setScore} format={(v) => `${Math.round(v * 100)}`} />
        <Field label="Decision">
          <Select value={decision} onChange={(e) => setDecision(e.target.value)}>
            {DECISIONS.map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Notes">
          <Textarea rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Why are you overriding?" />
        </Field>
      </div>
    </Modal>
  )
}

// ---------- Reviews ----------

function Stars({ value, onChange, size = 'md' }: { value: number; onChange?: (v: number) => void; size?: 'sm' | 'md' }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          disabled={!onChange}
          onClick={() => onChange?.(n)}
          className={cn(onChange && 'transition-transform hover:scale-110')}
          aria-label={`${n} stars`}
        >
          <Star className={cn(size === 'sm' ? 'size-3.5' : 'size-6', n <= value ? 'fill-amber-300 text-amber-300' : 'text-white/20')} />
        </button>
      ))}
    </div>
  )
}

function ReviewsCard({ interview }: { interview: Interview }) {
  const { canEdit } = useAuth()
  const qc = useQueryClient()
  const reviews = useReviews(interview.id)
  const [score, setScore] = useState(0)
  const [comments, setComments] = useState('')
  const [guestOpen, setGuestOpen] = useState(false)

  const add = useMutation({
    mutationFn: () => api(`/interviews/${interview.id}/reviews`, { body: { score, comments: comments.trim() || undefined } }),
    onSuccess: () => {
      toast.success('Review added')
      setScore(0)
      setComments('')
      qc.invalidateQueries({ queryKey: qk.reviews(interview.id) })
    },
    onError: (e) => toast.error(errMsg(e)),
  })

  const list = reviews.data ?? []
  const avg = list.length ? list.reduce((a, r) => a + (r.score ?? 0), 0) / list.length : 0

  return (
    <Card>
      <CardHeader
        title="Team reviews"
        subtitle={list.length ? `${list.length} review${list.length === 1 ? '' : 's'} · avg ${avg.toFixed(1)} / 5` : 'Collect scores from your hiring panel'}
        icon={<MessageSquare className="size-4" />}
        action={
          canEdit && (
            <Button size="sm" icon={<Link2 className="size-3.5" />} onClick={() => setGuestOpen(true)}>
              Guest link
            </Button>
          )
        }
      />
      <div className="space-y-3 px-5 pb-5">
        {list.map((r) => (
          <div key={r.id} className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Avatar text={r.reviewer ? initials(r.reviewer) : 'G'} className="size-7 rounded-lg text-[10px]" />
                <span className="text-sm font-medium text-white">{r.reviewer ? fullName(r.reviewer) : 'Guest reviewer'}</span>
                {!r.reviewer && <Badge tone="cyan">Guest</Badge>}
              </div>
              <Stars value={r.score ?? 0} size="sm" />
            </div>
            {r.comments && <p className="mt-2 text-sm text-white/65">{r.comments}</p>}
            <div className="mt-1.5 text-[11px] text-white/35">{relTime(r.createdAt)}</div>
          </div>
        ))}

        <div className="rounded-xl border border-dashed border-white/15 p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-sm font-medium text-white">Your review</span>
            <Stars value={score} onChange={setScore} />
          </div>
          <Textarea rows={3} value={comments} onChange={(e) => setComments(e.target.value)} placeholder="Strengths, concerns, follow-ups…" />
          <div className="mt-3 flex justify-end">
            <Button size="sm" variant="primary" disabled={!score} loading={add.isPending} onClick={() => add.mutate()}>
              Submit review
            </Button>
          </div>
        </div>
      </div>
      <GuestLinkModal open={guestOpen} onClose={() => setGuestOpen(false)} interviewId={interview.id} />
    </Card>
  )
}

function GuestLinkModal({ open, onClose, interviewId }: { open: boolean; onClose: () => void; interviewId: string }) {
  const [ttl, setTtl] = useState(72)
  const [link, setLink] = useState<GuestLink | null>(null)
  const create = useMutation({
    mutationFn: () => api<GuestLink>(`/interviews/${interviewId}/guest-links`, { body: { ttlHours: ttl } }),
    onSuccess: setLink,
    onError: (e) => toast.error(errMsg(e)),
  })
  const url = link ? `${window.location.origin}/guest/review/${link.token}` : ''
  const close = () => {
    setLink(null)
    onClose()
  }
  return (
    <Modal
      open={open}
      onClose={close}
      title="Invite a guest reviewer"
      description="Anyone with the link can submit one score + comment — no account needed."
      size="sm"
    >
      {link ? (
        <div className="space-y-3">
          <div className="flex gap-2">
            <input
              readOnly
              value={url}
              className="glass-input h-10 min-w-0 flex-1 rounded-xl px-3 font-mono text-xs text-white"
              onFocus={(e) => e.target.select()}
            />
            <Button
              icon={<Copy className="size-4" />}
              onClick={() => {
                navigator.clipboard.writeText(url).then(() => toast.success('Link copied'))
              }}
            >
              Copy
            </Button>
          </div>
          <p className="text-xs text-white/45">Expires {dateTime(link.expiresAt)}</p>
        </div>
      ) : (
        <div className="space-y-4">
          <Field label="Link expires after">
            <Select value={ttl} onChange={(e) => setTtl(Number(e.target.value))}>
              {[24, 72, 168].map((h) => (
                <option key={h} value={h}>
                  {h / 24} day{h === 24 ? '' : 's'}
                </option>
              ))}
            </Select>
          </Field>
          <Button variant="primary" className="w-full" loading={create.isPending} onClick={() => create.mutate()}>
            Generate link
          </Button>
        </div>
      )}
    </Modal>
  )
}

// ---------- Authenticity ----------

interface Authenticity {
  human_likelihood: number
  verdict: 'likely_human' | 'uncertain' | 'likely_ai_assisted'
  signals: string[]
  flagged_answers: string[]
}

const VERDICT: Record<Authenticity['verdict'], { text: string; tone: 'green' | 'amber' | 'red' }> = {
  likely_human: { text: 'Own words', tone: 'green' },
  uncertain: { text: 'Unclear', tone: 'amber' },
  likely_ai_assisted: { text: 'Likely read from AI', tone: 'red' },
}

/** Whether the answers sound spontaneous or read out from an AI tool. Signals, not proof. */
function AuthenticityPanel({ a }: { a: Authenticity }) {
  const v = VERDICT[a.verdict] ?? VERDICT.uncertain
  return (
    <div className="mt-6 rounded-xl border border-white/[0.08] bg-white/[0.03] p-3.5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold tracking-wide text-white/80 uppercase">Answer authenticity</span>
        <Badge tone={v.tone} dot>
          {v.text}
        </Badge>
        <span className="ml-auto text-xs text-white/50 tabular-nums">{pct(a.human_likelihood)} likely own words</span>
      </div>
      {a.signals.length > 0 && (
        <ul className="mt-2 space-y-1 text-sm text-white/65">
          {a.signals.map((s) => (
            <li key={s}>• {s}</li>
          ))}
        </ul>
      )}
      {a.flagged_answers.length > 0 && (
        <div className="mt-3 space-y-1.5">
          <div className="text-xs text-white/45">Answers that sounded read out</div>
          {a.flagged_answers.map((q) => (
            <p key={q} className="rounded-lg border-l-2 border-rose-400/60 bg-white/[0.03] px-3 py-1.5 text-xs text-white/60 italic">
              “{q}”
            </p>
          ))}
        </div>
      )}
      <p className="mt-2 text-[11px] text-white/35">Based on phrasing, pauses and speaking pace. Treat as a prompt to review the recording, not proof.</p>
    </div>
  )
}

// ---------- Proctoring ----------

// Friendlier names for events the AI interviewer records; others fall back to humanize().
const EVENT_NAME: Record<string, string> = {
  AI_SUSPECTED_READING: 'Answer sounded read out',
  GUARD_AI_IDENTITY: 'Asked which AI/model it is',
  GUARD_PROMPT_INJECTION: 'Tried to override the interviewer',
  GUARD_EVALUATION_REQUEST: 'Asked for score / result',
  GUARD_ANSWER_SEEKING: 'Asked the interviewer for answers',
  GUARD_OFF_TOPIC: 'Off-topic request',
}

function PointList({ title, items, tone }: { title: string; items: string[]; tone: string }) {
  if (!items.length) return null
  return (
    <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3.5">
      <div className={cn('mb-2 text-xs font-semibold tracking-wide uppercase', tone)}>{title}</div>
      <ul className="space-y-1.5 text-sm text-white/70">
        {items.map((s) => (
          <li key={s}>• {s}</li>
        ))}
      </ul>
    </div>
  )
}

// ---------- Transcript ----------

interface PlannedQuestion {
  id: string
  competency: string
  question: string
  rationale: string
  follow_ups: string[]
  source: string
  evidence: string[]
}

const SOURCE_TONE: Record<string, 'violet' | 'cyan' | 'amber'> = { resume: 'violet', jd: 'cyan', question_bank: 'amber' }
const SOURCE_LABEL: Record<string, string> = { resume: 'Resume', jd: 'Job description', question_bank: 'Question bank' }

function PlanCard({ interviewId }: { interviewId: string }) {
  const plan = useQuery({ queryKey: ['plan', interviewId], queryFn: () => api<PlannedQuestion[]>(`/interviews/${interviewId}/plan`) })
  const [open, setOpen] = useState<string | null>(null)
  const items = plan.data ?? []
  if (plan.isPending || !items.length) return null
  return (
    <Card>
      <CardHeader
        title="AI question plan"
        subtitle="Generated from the job description, resume and question bank (retrieval-augmented)"
        icon={<Sparkles className="size-4" />}
      />
      <ol className="space-y-2 px-5 pb-5">
        {items.map((q, i) => (
          <li key={q.id || i} className="rounded-xl border border-white/[0.08] bg-white/[0.03]">
            <button className="flex w-full items-start gap-3 p-3.5 text-left" onClick={() => setOpen(open === q.id ? null : q.id)}>
              <span className="grid size-6 shrink-0 place-items-center rounded-lg bg-white/10 text-xs text-white">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-white/50">{q.competency}</span>
                  <Badge tone={SOURCE_TONE[q.source] ?? 'neutral'}>{SOURCE_LABEL[q.source] ?? q.source}</Badge>
                </div>
                <p className="mt-1 text-sm text-white">{q.question}</p>
              </div>
            </button>
            {open === q.id && (
              <div className="space-y-2 border-t border-white/[0.07] px-3.5 py-3 pl-12 text-xs text-white/60">
                {q.rationale && <p>Why: {q.rationale}</p>}
                {q.evidence.map((e) => (
                  <p key={e} className="rounded-lg bg-black/20 px-2.5 py-1.5 italic">
                    “{e}”
                  </p>
                ))}
                {q.follow_ups.length > 0 && <p>Follow-ups: {q.follow_ups.join(' · ')}</p>}
              </div>
            )}
          </li>
        ))}
      </ol>
    </Card>
  )
}

function TranscriptCard({ interviewId }: { interviewId: string }) {
  const transcript = useQuery({
    queryKey: ['transcript', interviewId],
    queryFn: () => api<Array<{ role: 'interviewer' | 'candidate'; text: string }>>(`/interviews/${interviewId}/transcript`),
  })
  const [expanded, setExpanded] = useState(false)
  const turns = transcript.data ?? []
  if (transcript.isPending || !turns.length) return null
  const shown = expanded ? turns : turns.slice(0, 6)
  return (
    <Card>
      <CardHeader
        title="Interview conversation"
        subtitle={`${turns.filter((t) => t.role === 'interviewer').length} questions asked by the AI interviewer`}
        icon={<MessagesSquare className="size-4" />}
      />
      <div className="space-y-3 px-5 pb-5">
        {shown.map((t, i) => (
          <div key={i} className={cn('flex gap-3', t.role === 'candidate' && 'pl-6')}>
            <Avatar text={t.role === 'interviewer' ? 'AI' : 'C'} className="size-7 shrink-0 rounded-lg text-[10px]" />
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-white/40">{t.role === 'interviewer' ? 'Interviewer' : 'Candidate'}</div>
              <p className={cn('text-sm leading-relaxed whitespace-pre-wrap', t.role === 'interviewer' ? 'text-white/70' : 'text-white')}>{t.text}</p>
            </div>
          </div>
        ))}
        {turns.length > 6 && (
          <Button size="sm" variant="ghost" onClick={() => setExpanded((e) => !e)}>
            {expanded ? 'Show less' : `Show full conversation (${turns.length} turns)`}
          </Button>
        )}
      </div>
    </Card>
  )
}

function ProctoringCard({ interviewId }: { interviewId: string }) {
  const timeline = useTimeline(interviewId)
  const events = timeline.data ?? []
  const strikes = events.filter((e) => e.severity === 'strike' || e.eventType === 'TAB_SWITCH').length
  const warnings = events.filter((e) => e.severity === 'warning').length
  return (
    <Card className="h-fit">
      <CardHeader title="Integrity timeline" subtitle="Proctoring signals captured during the session" icon={<ShieldAlert className="size-4" />} />
      <div className="grid grid-cols-3 gap-2 px-5 pb-4">
        <MiniStat label="Events" value={events.length} />
        <MiniStat label="Warnings" value={warnings} tone="text-amber-300" />
        <MiniStat label="Strikes" value={strikes} tone="text-rose-300" />
      </div>
      {timeline.isPending ? (
        <Skeleton className="mx-5 mb-5 h-40" />
      ) : !events.length ? (
        <Empty icon={<ShieldAlert className="size-6" />} title="Clean session" description="No proctoring events recorded." />
      ) : (
        <ol className="relative mx-5 mb-5 max-h-[560px] space-y-3 overflow-y-auto border-l border-white/10 pl-5">
          {events.map((e) => (
            <li key={e.id} className="relative">
              <span
                className={cn(
                  'absolute top-1.5 -left-[25px] size-2.5 rounded-full border-2 border-[#0a0a0a]',
                  severityTone(e.severity) === 'red' || e.eventType === 'TAB_SWITCH'
                    ? 'bg-rose-400'
                    : severityTone(e.severity) === 'amber'
                      ? 'bg-amber-400'
                      : 'bg-white/40',
                )}
              />
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium text-white">{EVENT_NAME[e.eventType] ?? humanize(e.eventType)}</span>
                <Badge tone={e.eventType === 'TAB_SWITCH' ? 'red' : severityTone(e.severity)}>{e.eventType === 'TAB_SWITCH' ? 'strike' : e.severity}</Badge>
              </div>
              <div className="text-xs text-white/40">{dateTime(e.clientTimestamp ?? e.receivedAt)}</div>
              {typeof e.payload?.detail === 'string' && <p className="mt-0.5 text-xs leading-relaxed text-white/55">{e.payload.detail}</p>}
            </li>
          ))}
        </ol>
      )}
    </Card>
  )
}

function MiniStat({ label, value, tone }: { label: string; value: number; tone?: string }) {
  return (
    <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3 text-center">
      <div className={cn('text-xl font-semibold text-white tabular-nums', tone)}>{value}</div>
      <div className="text-[10px] tracking-wide text-white/40 uppercase">{label}</div>
    </div>
  )
}
