import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Ban, ExternalLink, FileText, History, MapPin, PauseCircle, Phone, PhoneCall, Search, Send, Sparkles, Star, Upload, Users } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { CANDIDATE_STATUS_ORDER, CandidateStatusBadge, candidateStatusLabel } from '../../components/status'
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardHeader,
  Checkbox,
  Drawer,
  Empty,
  Field,
  FitBar,
  Input,
  Modal,
  Range,
  ScoreRing,
  Skeleton,
  Table,
  Tabs,
  Td,
  Textarea,
  Th,
  Toggle,
  cn,
} from '../../components/ui'
import { api, errMsg } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { dateTime, fullName, humanize, initials, relTime } from '../../lib/format'
import { usePlanFeatures } from '../../lib/plan-features'
import { qk, useInterviews, useJob, useJobCandidates } from '../../lib/queries'
import type { CandidateJob, CandidateJobStatus, HistoryEntry, Job, RecruitmentDecisionOutcome } from '../../lib/types'
import { InterviewsTable } from '../interviews/parts'
import { DEFAULT_DESIGN, DocumentUpload, InterviewDesigner, ResumeUploader, type InterviewDesign } from './parts'
import { CallScheduleModal, RecruitmentTab } from './RecruitmentTab'

type TabId = 'pipeline' | 'interviews' | 'recruitment' | 'interview' | 'knowledge' | 'settings'
type BulkAction = 'shortlist' | 'reject' | 'hold'

export default function JobDetail() {
  const { jobId = '' } = useParams()
  const { canEdit } = useAuth()
  const [params, setParams] = useSearchParams()
  const tab = (params.get('tab') as TabId) ?? 'pipeline'
  const setTab = (t: TabId) => setParams(t === 'pipeline' ? {} : { tab: t }, { replace: true })

  const job = useJob(jobId)
  const candidates = useJobCandidates(jobId)
  const interviews = useInterviews(jobId)

  if (job.isPending)
    return (
      <div className="space-y-4">
        <Skeleton className="h-20" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    )
  if (job.isError || !job.data)
    return (
      <Card>
        <Empty
          title="Job not found"
          description={job.error ? errMsg(job.error) : undefined}
          action={
            <Link to="/jobs">
              <Button>Back to jobs</Button>
            </Link>
          }
        />
      </Card>
    )

  const j = job.data
  const tabs: Array<{ id: TabId; label: string; count?: number }> = [
    { id: 'pipeline', label: 'Pipeline', count: candidates.data?.length },
    { id: 'interviews', label: 'Interviews', count: interviews.data?.length },
    ...(canEdit
      ? [
          { id: 'recruitment' as const, label: 'Recruitment' },
          { id: 'interview' as const, label: 'Interview design' },
          { id: 'knowledge' as const, label: 'Knowledge' },
          { id: 'settings' as const, label: 'Settings' },
        ]
      : []),
  ]

  return (
    <>
      <Link to="/jobs" className="mb-4 inline-flex items-center gap-1.5 text-sm text-white/50 hover:text-white">
        <ArrowLeft className="size-4" /> Jobs
      </Link>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-[28px]">{j.title}</h1>
            <Badge tone={j.isActive ? 'green' : 'neutral'} dot>
              {j.isActive ? 'Active' : 'Archived'}
            </Badge>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-white/50">
            {j.location && (
              <span className="flex items-center gap-1.5">
                <MapPin className="size-3.5" /> {j.location}
              </span>
            )}
            <span>Auto-shortlist ≥ {Math.round((j.autoShortlistThreshold ?? 0.7) * 100)}%</span>
            <span>Created {relTime(j.createdAt)}</span>
          </div>
        </div>
      </div>

      <Tabs tabs={tabs} value={tab} onChange={setTab} className="mb-5" />

      {tab === 'pipeline' && <Pipeline job={j} rows={candidates.data} loading={candidates.isPending} />}
      {tab === 'interviews' && (
        <Card>{interviews.isPending ? <Skeleton className="m-5 h-40" /> : <InterviewsTable interviews={interviews.data ?? []} showJob={false} />}</Card>
      )}
      {tab === 'recruitment' && <RecruitmentTab job={j} />}
      {tab === 'interview' && <InterviewDesignTab job={j} />}
      {tab === 'knowledge' && <KnowledgeTab job={j} />}
      {tab === 'settings' && <SettingsTab job={j} />}
    </>
  )
}

// ---------- Pipeline ----------

function Pipeline({ job, rows, loading }: { job: Job; rows: CandidateJob[] | undefined; loading: boolean }) {
  const { canEdit } = useAuth()
  const plan = usePlanFeatures()
  const qc = useQueryClient()
  const pstnOn = plan.data?.pstn_outbound !== false
  const [status, setStatusRaw] = useState<CandidateJobStatus | 'ALL'>('ALL')
  const [q, setQ] = useState('')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [uploadOpen, setUploadOpen] = useState(false)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [callOpen, setCallOpen] = useState(false)
  const [open, setOpen] = useState<CandidateJob | null>(null)
  const setStatus = (s: CandidateJobStatus | 'ALL') => {
    setStatusRaw(s)
    setSelected(new Set())
  }

  const all = useMemo(() => rows ?? [], [rows])
  const counts = useMemo(() => {
    const m = new Map<CandidateJobStatus, number>()
    all.forEach((r) => m.set(r.status, (m.get(r.status) ?? 0) + 1))
    return m
  }, [all])

  const shown = all
    .filter((r) => status === 'ALL' || r.status === status)
    .filter((r) => !q || `${fullName(r.candidate)} ${r.candidate.email ?? ''} ${r.candidate.tags.join(' ')}`.toLowerCase().includes(q.toLowerCase()))

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: qk.jobCandidates(job.id) })
    qc.invalidateQueries({ queryKey: ['analytics'] })
    qc.invalidateQueries({ queryKey: ['interviews'] })
  }

  const auto = useMutation({
    mutationFn: () => api<{ updated: number; threshold?: number }>(`/jobs/${job.id}/shortlist/auto`, { method: 'POST' }),
    onSuccess: (r) => {
      toast.success(r.updated ? `${r.updated} candidate${r.updated === 1 ? '' : 's'} shortlisted` : 'No new candidates above threshold')
      invalidate()
    },
    onError: (e) => toast.error(errMsg(e)),
  })

  const bulk = useMutation({
    mutationFn: ({ ids, action }: { ids: string[]; action: BulkAction }) =>
      api<{ count: number }>(`/jobs/${job.id}/shortlist/bulk`, { body: { candidateJobIds: ids, action } }),
    onSuccess: (r, v) => {
      toast.success(
        `${r.count} candidate${r.count === 1 ? '' : 's'} ${v.action === 'shortlist' ? 'shortlisted' : v.action === 'reject' ? 'rejected' : 'put on hold'}`,
      )
      setSelected(new Set())
      invalidate()
    },
    onError: (e) => toast.error(errMsg(e)),
  })

  const invite = useMutation({
    mutationFn: (emails: Record<string, string>) =>
      api<InviteResult>(`/interviews/jobs/${job.id}/from-shortlist`, { body: { candidateJobIds: Object.keys(emails), emails } }),
    onSuccess: (r) => {
      const unsent = r.created.filter((c) => !c.emailSent)
      if (r.created.length) {
        toast.success(`${r.created.length} interview invite${r.created.length === 1 ? '' : 's'} created`, {
          description: unsent.length
            ? `Email could not be sent to ${unsent.map((c) => c.email).join(', ')} — check the SMTP settings, then use Resend.`
            : `Emailed to ${r.created.map((c) => c.email).join(', ')}`,
        })
      }
      r.skipped.forEach((sk) => toast.error(`Skipped ${nameOf(sk.candidateJobId)}`, { description: sk.reason }))
      setSelected(new Set())
      setInviteOpen(false)
      invalidate()
    },
    onError: (e) => toast.error(errMsg(e)),
  })
  const nameOf = (candidateJobId: string) => {
    const row = all.find((r) => r.id === candidateJobId)
    return row ? fullName(row.candidate) : 'candidate'
  }

  const selectedRows = all.filter((r) => selected.has(r.id))
  // Shortlisted candidates can be invited even without an email on file; the invite dialog asks for one.
  const invitable = selectedRows.filter((r) => r.status === 'SHORTLISTED')
  const navigate = useNavigate()
  const allShownSelected = shown.length > 0 && shown.every((r) => selected.has(r.id))
  const toggle = (id: string) =>
    setSelected((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })

  const parsing = (counts.get('PARSING') ?? 0) + (counts.get('APPLIED') ?? 0)
  const threshold = job.autoShortlistThreshold ?? 0.7
  const eligibleAuto = all.filter((r) => r.status === 'PARSED' && (r.fitScore ?? 0) >= threshold).length

  return (
    <>
      <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          <StatusChip active={status === 'ALL'} onClick={() => setStatus('ALL')} label="All" count={all.length} />
          {CANDIDATE_STATUS_ORDER.filter((s) => counts.get(s)).map((s) => (
            <StatusChip key={s} active={status === s} onClick={() => setStatus(s)} label={candidateStatusLabel(s)} count={counts.get(s) ?? 0} />
          ))}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative sm:w-60">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-white/35" />
            <Input placeholder="Search name, email, tag…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-10" />
          </div>
          {canEdit && (
            <>
              <Button
                icon={<Sparkles className="size-4" />}
                loading={auto.isPending}
                onClick={() => auto.mutate()}
                title={`Shortlist parsed candidates with fit ≥ ${Math.round(threshold * 100)}%`}
              >
                Auto-shortlist{eligibleAuto ? ` (${eligibleAuto})` : ''}
              </Button>
              <Button variant="primary" icon={<Upload className="size-4" />} onClick={() => setUploadOpen(true)}>
                Upload resumes
              </Button>
            </>
          )}
        </div>
      </div>

      {parsing > 0 && (
        <div className="mb-4 flex items-center gap-3 rounded-2xl border border-sky-400/20 bg-sky-400/[0.07] px-4 py-3 text-sm text-sky-200">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-sky-400 opacity-75" />
            <span className="relative inline-flex size-2 rounded-full bg-sky-400" />
          </span>
          AI is parsing {parsing} resume{parsing === 1 ? '' : 's'} — this view refreshes automatically.
        </div>
      )}

      <Card>
        {loading ? (
          <div className="space-y-2 p-5">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        ) : !shown.length ? (
          <Empty
            icon={<Users className="size-6" />}
            title={all.length ? 'No candidates in this view' : 'No candidates yet'}
            description={all.length ? 'Try another stage or search.' : 'Upload resumes and AI will parse and score each one against this job.'}
            action={
              canEdit &&
              !all.length && (
                <Button variant="primary" icon={<Upload className="size-4" />} onClick={() => setUploadOpen(true)}>
                  Upload resumes
                </Button>
              )
            }
          />
        ) : (
          <Table>
            <thead>
              <tr>
                {canEdit && (
                  <Th className="w-10">
                    <Checkbox
                      checked={allShownSelected}
                      indeterminate={!allShownSelected && shown.some((r) => selected.has(r.id))}
                      onChange={(v) => setSelected(v ? new Set(shown.map((r) => r.id)) : new Set())}
                    />
                  </Th>
                )}
                <Th>Candidate</Th>
                <Th>Fit</Th>
                <Th>Stage</Th>
                <Th>Tags</Th>
                <Th>Updated</Th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr
                  key={r.id}
                  onClick={() => setOpen(r)}
                  className={cn('cursor-pointer transition-colors hover:bg-white/[0.03]', selected.has(r.id) && 'bg-brand/[0.06]')}
                >
                  {canEdit && (
                    <Td>
                      <Checkbox checked={selected.has(r.id)} onChange={() => toggle(r.id)} />
                    </Td>
                  )}
                  <Td>
                    <div className="flex items-center gap-3">
                      <Avatar text={initials(r.candidate)} className="size-8" />
                      <div className="min-w-0">
                        <div className="truncate font-medium text-white">{fullName(r.candidate)}</div>
                        <div className="truncate text-xs text-white/45">{r.candidate.email ?? <span className="text-amber-300/80">no email</span>}</div>
                      </div>
                    </div>
                  </Td>
                  <Td>
                    <FitBar value={r.fitScore} />
                  </Td>
                  <Td>
                    <CandidateStatusBadge status={r.status} />
                  </Td>
                  <Td>
                    <div className="flex max-w-[220px] flex-wrap gap-1">
                      {r.candidate.tags.slice(0, 3).map((t) => (
                        <Badge key={t}>{t}</Badge>
                      ))}
                      {r.candidate.tags.length > 3 && <Badge>+{r.candidate.tags.length - 3}</Badge>}
                    </div>
                  </Td>
                  <Td className="text-xs text-white/50">{relTime(r.updatedAt)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      {selected.size > 0 && (
        <div className="fixed inset-x-0 bottom-5 z-40 flex justify-center px-4 lg:pl-[260px]">
          <div className="glass-strong animate-in flex max-w-full items-center gap-2 overflow-x-auto rounded-2xl p-2 pl-4">
            <span className="mr-2 text-sm whitespace-nowrap text-white">
              <b>{selected.size}</b> selected
            </span>
            <Button
              size="sm"
              variant="success"
              icon={<Star className="size-3.5" />}
              loading={bulk.isPending && bulk.variables?.action === 'shortlist'}
              onClick={() => bulk.mutate({ ids: [...selected], action: 'shortlist' })}
            >
              Shortlist
            </Button>
            <Button
              size="sm"
              icon={<PauseCircle className="size-3.5" />}
              loading={bulk.isPending && bulk.variables?.action === 'hold'}
              onClick={() => bulk.mutate({ ids: [...selected], action: 'hold' })}
            >
              Hold
            </Button>
            <Button
              size="sm"
              variant="danger"
              icon={<Ban className="size-3.5" />}
              loading={bulk.isPending && bulk.variables?.action === 'reject'}
              onClick={() => bulk.mutate({ ids: [...selected], action: 'reject' })}
            >
              Reject
            </Button>
            <div className="mx-1 h-6 w-px bg-white/10" />
            <Button
              size="sm"
              variant="primary"
              icon={<Send className="size-3.5" />}
              disabled={!invitable.length}
              onClick={() => setInviteOpen(true)}
              title="Only shortlisted candidates can be invited"
            >
              Send AI interview{invitable.length ? ` (${invitable.length})` : ''}
            </Button>
            <Button
              size="sm"
              icon={<PhoneCall className="size-3.5" />}
              disabled={!selectedRows.length || !pstnOn}
              onClick={() => navigate(`/campaigns/new?jobId=${job.id}&cj=${selectedRows.map((r) => r.id).join(',')}`)}
              title={pstnOn ? 'AI phone screening: CTC, notice period, experience, skills' : 'Upgrade plan for PSTN outbound'}
            >
              AI screening call ({selectedRows.length})
            </Button>
            <Button
              size="sm"
              icon={<Phone className="size-3.5" />}
              disabled={!invitable.length || !pstnOn}
              onClick={() => setCallOpen(true)}
              title={pstnOn ? 'PSTN call-to-schedule (shortlisted)' : 'Upgrade plan for PSTN outbound'}
            >
              Call to schedule{invitable.length ? ` (${invitable.length})` : ''}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
              Clear
            </Button>
          </div>
        </div>
      )}

      <Modal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Upload resumes"
        description={`Candidates are added to ${job.title} and scored automatically.`}
        size="lg"
      >
        <ResumeUploader jobId={job.id} onDone={() => setUploadOpen(false)} />
      </Modal>

      <InviteModal
        open={inviteOpen}
        rows={invitable}
        windowHours={job.interviewConfig?.windowHours ?? 72}
        sending={invite.isPending}
        onClose={() => setInviteOpen(false)}
        onSend={(emails) => invite.mutate(emails)}
      />

      <CallScheduleModal
        open={callOpen}
        jobId={job.id}
        candidateJobIds={invitable.map((r) => r.id)}
        onClose={() => setCallOpen(false)}
        onDone={invalidate}
      />

      <CandidateDrawer
        row={open}
        job={job}
        onClose={() => setOpen(null)}
        onAction={(action) => open && bulk.mutate({ ids: [open.id], action }, { onSuccess: () => setOpen(null) })}
        busy={bulk.isPending}
      />
    </>
  )
}

function StatusChip({ active, onClick, label, count }: { active: boolean; onClick: () => void; label: string; count: number }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex h-8 shrink-0 items-center gap-2 rounded-full border px-3 text-xs font-medium transition-colors',
        active ? 'border-brand/40 bg-brand/15 text-white' : 'border-white/10 bg-white/[0.03] text-white/60 hover:text-white',
      )}
    >
      {label}
      <span className="tabular-nums opacity-70">{count}</span>
    </button>
  )
}

function DecisionActions({ row, busy }: { row: CandidateJob; busy: boolean }) {
  const qc = useQueryClient()
  const eligible = ['SHORTLISTED', 'INTERVIEW_COMPLETED', 'INTERVIEW_SCHEDULED'].includes(row.status)
  const decide = useMutation({
    mutationFn: (outcome: RecruitmentDecisionOutcome) =>
      api<{ decisionUrl: string }>(`/candidate-jobs/${row.id}/decision`, { method: 'POST', body: { outcome } }),
    onSuccess: (r) => {
      toast.success('Decision emailed to candidate', { description: r.decisionUrl })
      qc.invalidateQueries({ queryKey: qk.jobCandidates(row.jobId) })
    },
    onError: (e) => toast.error(errMsg(e)),
  })
  const invite = useMutation({
    mutationFn: () => api<{ inviteUrl: string }>(`/candidate-jobs/${row.id}/decision-invite`, { method: 'POST' }),
    onSuccess: async (r) => {
      await navigator.clipboard.writeText(r.inviteUrl)
      toast.success('Reviewer link copied', { description: r.inviteUrl })
    },
    onError: (e) => toast.error(errMsg(e)),
  })
  if (!eligible) return null
  return (
    <div className="mt-3 space-y-2">
      <Button size="sm" className="w-full" loading={invite.isPending} disabled={busy} onClick={() => invite.mutate()}>
        Copy magic link for hiring manager
      </Button>
      <div className="grid grid-cols-3 gap-2">
        <Button size="sm" variant="success" disabled={busy || decide.isPending} onClick={() => decide.mutate('SELECT')}>
          Select
        </Button>
        <Button size="sm" disabled={busy || decide.isPending} onClick={() => decide.mutate('HOLD')}>
          Hold email
        </Button>
        <Button size="sm" variant="danger" disabled={busy || decide.isPending} onClick={() => decide.mutate('REJECT')}>
          Reject email
        </Button>
      </div>
    </div>
  )
}

function CandidateDrawer({
  row,
  job,
  onClose,
  onAction,
  busy,
}: {
  row: CandidateJob | null
  job: Job
  onClose: () => void
  onAction: (a: BulkAction) => void
  busy: boolean
}) {
  const { canEdit } = useAuth()
  const history = useQuery({
    queryKey: ['history', row?.id],
    queryFn: () => api<{ history: HistoryEntry[] }>(`/jobs/${job.id}/shortlist/${row!.id}/history`),
    enabled: !!row,
  })
  if (!row) return null
  const events = [...(history.data?.history ?? row.history ?? [])].reverse()
  return (
    <Drawer open={!!row} onClose={onClose} title="Candidate">
      <div className="flex items-center gap-4">
        <Avatar text={initials(row.candidate)} className="size-14 rounded-2xl text-base" />
        <div className="min-w-0">
          <div className="truncate text-lg font-semibold text-white">{fullName(row.candidate)}</div>
          <div className="truncate text-sm text-white/50">{row.candidate.email ?? 'No email'}</div>
          {row.candidate.phone && <div className="text-sm text-white/50">{row.candidate.phone}</div>}
        </div>
      </div>

      <Card className="mt-5 flex items-center gap-5 p-5">
        <ScoreRing value={row.fitScore} label="fit" />
        <div className="min-w-0">
          <CandidateStatusBadge status={row.status} />
          <p className="mt-2 text-sm leading-relaxed text-white/65">
            {row.fitExplanation ?? (row.fitScore == null ? 'Fit score will appear once the resume is parsed.' : 'No explanation provided.')}
          </p>
        </div>
      </Card>

      {canEdit && (
        <>
          <div className="mt-4 grid grid-cols-3 gap-2">
            <Button
              variant="success"
              size="sm"
              disabled={busy || row.status === 'SHORTLISTED'}
              onClick={() => onAction('shortlist')}
              icon={<Star className="size-3.5" />}
            >
              Shortlist
            </Button>
            <Button size="sm" disabled={busy || row.status === 'ON_HOLD'} onClick={() => onAction('hold')} icon={<PauseCircle className="size-3.5" />}>
              Hold
            </Button>
            <Button
              variant="danger"
              size="sm"
              disabled={busy || row.status === 'REJECTED'}
              onClick={() => onAction('reject')}
              icon={<Ban className="size-3.5" />}
            >
              Reject
            </Button>
          </div>
          <DecisionActions row={row} busy={busy} />
        </>
      )}

      <div className="mt-6">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
          <History className="size-4 text-white/50" /> Activity
        </div>
        {events.length ? (
          <ol className="relative space-y-4 border-l border-white/10 pl-5">
            {events.map((h, i) => (
              <li key={i} className="relative">
                <span className="absolute top-1.5 -left-[25px] size-2.5 rounded-full border-2 border-[#0a0a0a] bg-brand" />
                <div className="text-sm text-white">{humanize(h.event)}</div>
                <div className="text-xs text-white/40">{dateTime(h.at)}</div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-white/45">No activity yet.</p>
        )}
      </div>

      <Link to={`/candidates/${row.candidateId}`} className="mt-6 block">
        <Button className="w-full" icon={<ExternalLink className="size-4" />}>
          Open full profile
        </Button>
      </Link>
    </Drawer>
  )
}

// ---------- Interview design ----------

function InterviewDesignTab({ job }: { job: Job }) {
  const qc = useQueryClient()
  const cfg = job.interviewConfig
  const [design, setDesign] = useState<InterviewDesign>(
    cfg
      ? {
          durationMinutes: cfg.durationMinutes,
          windowHours: cfg.windowHours,
          questionCount: cfg.questionCount,
          codingEnabled: cfg.codingEnabled,
          proctoringEnabled: cfg.proctoringEnabled,
        }
      : DEFAULT_DESIGN,
  )
  const save = useMutation({
    mutationFn: () => api(`/jobs/${job.id}/interview-config`, { method: 'PATCH', body: design }),
    onSuccess: () => {
      toast.success('Interview design saved')
      qc.invalidateQueries({ queryKey: qk.job(job.id) })
      qc.invalidateQueries({ queryKey: qk.jobs })
    },
    onError: (e) => toast.error(errMsg(e)),
  })
  return (
    <Card className="p-5 sm:p-6">
      <InterviewDesigner value={design} onChange={setDesign} />
      <div className="mt-6 flex justify-end border-t border-white/10 pt-5">
        <Button variant="primary" loading={save.isPending} onClick={() => save.mutate()}>
          Save changes
        </Button>
      </div>
    </Card>
  )
}

// ---------- Knowledge ----------

function KnowledgeTab({ job }: { job: Job }) {
  const qc = useQueryClient()
  const refresh = () => qc.invalidateQueries({ queryKey: qk.job(job.id) })
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader title="Job description document" subtitle="A detailed JD sharpens fit scoring." icon={<FileText className="size-4" />} />
        <div className="px-5 pb-5">
          <DocumentUpload
            endpoint={`/jobs/${job.id}/jd/presign`}
            title="Upload JD"
            hint="PDF or DOCX · replaces the current file"
            current={job.jdStorageKey}
            onUploaded={refresh}
          />
        </div>
      </Card>
      <Card>
        <CardHeader
          title="Interview knowledge base"
          subtitle="PDFs Tovia plans and asks questions from: question banks, role guides, tech docs. Never shown to candidates."
          icon={<Sparkles className="size-4" />}
        />
        <div className="space-y-3 px-5 pb-5">
          {job.questionBanks?.map((d) => (
            <div key={d.id} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5">
              <FileText className="size-4 text-brand" />
              <span className="min-w-0 flex-1 truncate text-sm text-white">{d.fileName}</span>
              {/* Documents are read and indexed when each interview starts, so an upload applies to the next interview. */}
              <Badge tone="green">Used in interviews</Badge>
            </div>
          ))}
          <DocumentUpload endpoint={`/jobs/${job.id}/question-banks/presign`} title="Add document" hint="PDF, DOCX or TXT" onUploaded={refresh} />
        </div>
      </Card>
    </div>
  )
}

// ---------- Settings ----------

function SettingsTab({ job }: { job: Job }) {
  const qc = useQueryClient()
  const [form, setForm] = useState({
    title: job.title,
    location: job.location ?? '',
    description: job.description ?? '',
    autoShortlistThreshold: job.autoShortlistThreshold ?? 0.7,
    isActive: job.isActive,
  })
  const save = useMutation({
    mutationFn: () => api<Job>(`/jobs/${job.id}`, { method: 'PATCH', body: form }),
    onSuccess: () => {
      toast.success('Job updated')
      qc.invalidateQueries({ queryKey: qk.jobs })
    },
    onError: (e) => toast.error(errMsg(e)),
  })
  return (
    <Card className="max-w-3xl p-5 sm:p-6">
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Title">
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </Field>
          <Field label="Location">
            <Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
          </Field>
        </div>
        <Field label="Description">
          <Textarea rows={8} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </Field>
        <Range
          label="Auto-shortlist threshold"
          min={0}
          max={1}
          step={0.05}
          value={form.autoShortlistThreshold}
          onChange={(v) => setForm({ ...form, autoShortlistThreshold: v })}
          format={(v) => `${Math.round(v * 100)}%`}
        />
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <Toggle
            checked={form.isActive}
            onChange={(v) => setForm({ ...form, isActive: v })}
            label="Accepting candidates"
            description="Archived jobs are hidden from the default jobs view."
          />
        </div>
      </div>
      <div className="mt-6 flex justify-end border-t border-white/10 pt-5">
        <Button variant="primary" loading={save.isPending} disabled={form.title.trim().length < 2} onClick={() => save.mutate()}>
          Save changes
        </Button>
      </div>
    </Card>
  )
}

interface InviteResult {
  created: Array<{ interviewId: string; candidateJobId: string; email: string; emailSent: boolean }>
  skipped: Array<{ candidateJobId: string; reason: string }>
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Confirms the invite and lets the recruiter type or correct each candidate's email first. */
function InviteModal({
  open,
  rows,
  windowHours,
  sending,
  onClose,
  onSend,
}: {
  open: boolean
  rows: CandidateJob[]
  windowHours: number
  sending: boolean
  onClose: () => void
  onSend: (emails: Record<string, string>) => void
}) {
  const [edits, setEdits] = useState<Record<string, string>>({})
  const emailOf = (r: CandidateJob) => edits[r.id] ?? r.candidate.email ?? ''
  const invalid = rows.filter((r) => !EMAIL_RE.test(emailOf(r).trim()))
  const close = () => {
    setEdits({})
    onClose()
  }
  return (
    <Modal
      open={open}
      onClose={close}
      title={`Send ${rows.length} AI interview invite${rows.length === 1 ? '' : 's'}`}
      description={`Each candidate gets an email with a private link and temporary password, and has ${windowHours} hours to finish. Check or enter their email below.`}
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={close}>
            Cancel
          </Button>
          <Button
            variant="primary"
            icon={<Send className="size-4" />}
            loading={sending}
            disabled={!rows.length || invalid.length > 0}
            onClick={() => onSend(Object.fromEntries(rows.map((r) => [r.id, emailOf(r).trim()])))}
          >
            Send invites
          </Button>
        </>
      }
    >
      <div className="space-y-2.5">
        {rows.map((r) => {
          const value = emailOf(r)
          const bad = !EMAIL_RE.test(value.trim())
          return (
            <div key={r.id} className="flex flex-col gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] p-3 sm:flex-row sm:items-center">
              <div className="flex min-w-0 items-center gap-2.5 sm:w-52">
                <Avatar text={initials(r.candidate)} className="size-8 shrink-0 rounded-full text-[10px]" />
                <span className="truncate text-sm text-white">{fullName(r.candidate)}</span>
              </div>
              <div className="min-w-0 flex-1">
                <Input
                  type="email"
                  value={value}
                  placeholder="candidate@email.com"
                  aria-label={`Email for ${fullName(r.candidate)}`}
                  aria-invalid={bad}
                  className={cn(bad && value && 'ring-1 ring-rose-400/60')}
                  onChange={(e) => setEdits((m) => ({ ...m, [r.id]: e.target.value }))}
                />
                {!r.candidate.email && !value && <p className="mt-1 text-xs text-amber-300/90">No email in the resume — enter one to invite.</p>}
                {r.candidate.email && value.trim().toLowerCase() !== r.candidate.email && !bad && (
                  <p className="mt-1 text-xs text-white/45">Will replace {r.candidate.email} on the candidate.</p>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </Modal>
  )
}
