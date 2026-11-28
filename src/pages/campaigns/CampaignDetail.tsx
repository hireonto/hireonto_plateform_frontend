import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  AlertTriangle,
  ArrowLeft,
  Bot,
  Download,
  ExternalLink,
  Pause,
  Play,
  PhoneOff,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Upload,
  User,
  Zap,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import {
  Badge,
  Button,
  Card,
  Confirm,
  Drawer,
  Empty,
  Input,
  PageHeader,
  Skeleton,
  Spinner,
  Stat,
  StatGrid,
  Table,
  Tabs,
  Td,
  Th,
  Toggle,
  cn,
} from '../../components/ui'
import { api, apiBlob, errMsg } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { dateTime, relTime } from '../../lib/format'
import {
  CALL_STATUS_LABEL,
  LANGUAGES,
  csvToContacts,
  duration,
  exportCampaignCsv,
  sk,
  useCampaign,
  useScreeningCall,
  type ScreeningCallRow,
  type ScreeningCallStatus,
  type ScreeningCampaignDetail,
} from '../../lib/screening'
import { CallStatusBadge, CampaignStatusBadge, RecommendationBadge } from './parts'

type Filter = 'all' | 'completed' | 'live' | 'unreached' | 'queued'

const GROUP: Record<Exclude<Filter, 'all'>, ScreeningCallStatus[]> = {
  completed: ['COMPLETED'],
  live: ['DIALING', 'IN_PROGRESS'],
  unreached: ['NO_ANSWER', 'BUSY', 'FAILED', 'CANCELLED'],
  queued: ['QUEUED'],
}

/** Key columns shown in the table when the campaign asks these questions. */
const KEY_COLUMNS = ['current_ctc', 'expected_ctc', 'notice_period', 'total_experience']

export default function CampaignDetail() {
  const { campaignId = '' } = useParams()
  const { canEdit } = useAuth()
  const qc = useQueryClient()
  const campaign = useCampaign(campaignId)
  const [filter, setFilter] = useState<Filter>('all')
  const [q, setQ] = useState('')
  const [openCall, setOpenCall] = useState<string | null>(null)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const refresh = (data?: ScreeningCampaignDetail) => {
    if (data) qc.setQueryData(sk.campaign(campaignId), data)
    else qc.invalidateQueries({ queryKey: sk.campaign(campaignId) })
    qc.invalidateQueries({ queryKey: sk.campaigns })
  }

  const action = useMutation({
    mutationFn: (a: 'start' | 'pause' | 'cancel') => api<ScreeningCampaignDetail>(`/screening/campaigns/${campaignId}/${a}`, { method: 'POST' }),
    onSuccess: (d, a) => {
      refresh(d)
      setConfirmCancel(false)
      toast.success(a === 'start' ? 'Calling…' : a === 'pause' ? 'Campaign paused' : 'Campaign cancelled')
    },
    onError: (e) => toast.error(errMsg(e)),
  })

  const retry = useMutation({
    mutationFn: () => api<{ requeued: number }>(`/screening/campaigns/${campaignId}/retry`, { body: {} }),
    onSuccess: (r) => {
      refresh()
      toast.success(r.requeued ? `Re-dialing ${r.requeued} candidate(s)` : 'Nothing to retry')
    },
    onError: (e) => toast.error(errMsg(e)),
  })

  const patch = useMutation({
    mutationFn: (body: { autoOnShortlist: boolean }) => api<ScreeningCampaignDetail>(`/screening/campaigns/${campaignId}`, { method: 'PATCH', body }),
    onSuccess: (d) => refresh(d),
    onError: (e) => toast.error(errMsg(e)),
  })

  const addCsv = useMutation({
    mutationFn: async (file: File) => {
      const { contacts } = csvToContacts(await file.text())
      if (!contacts.length) throw new Error('No phone numbers found in this file')
      return api<{ added: number; skipped: unknown[] }>(`/screening/campaigns/${campaignId}/contacts`, { body: { contacts } })
    },
    onSuccess: (r) => {
      refresh()
      toast.success(`${r.added} contact(s) added${r.skipped.length ? `, ${r.skipped.length} skipped` : ''}`)
    },
    onError: (e) => toast.error(errMsg(e)),
  })

  const c = campaign.data
  const keyCols = useMemo(() => (c ? c.questions.filter((qq) => KEY_COLUMNS.includes(qq.key)) : []), [c])

  if (campaign.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24" />
        <Skeleton className="h-28" />
        <Skeleton className="h-96" />
      </div>
    )
  }
  if (!c) return <Empty title="Campaign not found" action={<Link to="/campaigns">Back to campaigns</Link>} />

  const calls = c.calls
  const count = (f: Exclude<Filter, 'all'>) => calls.filter((x) => GROUP[f].includes(x.status)).length
  const shown = calls
    .filter((x) => filter === 'all' || GROUP[filter].includes(x.status))
    .filter((x) => !q || `${x.candidateName ?? ''} ${x.phone} ${x.email ?? ''}`.toLowerCase().includes(q.toLowerCase()))
  const retryable = calls.filter((x) => ['NO_ANSWER', 'BUSY', 'FAILED'].includes(x.status)).length
  const canStart = c.status === 'DRAFT' || c.status === 'PAUSED'

  return (
    <>
      <Link to="/campaigns" className="mb-4 inline-flex items-center gap-1.5 text-sm text-white/50 hover:text-white">
        <ArrowLeft className="size-4" /> Call campaigns
      </Link>
      <PageHeader
        eyebrow={
          <span className="flex items-center gap-2">
            {c.job ? <Link to={`/jobs/${c.job.id}`}>{c.job.title}</Link> : 'No job'} · {LANGUAGES.find((l) => l.id === c.language)?.label}
          </span>
        }
        title={
          <span className="flex flex-wrap items-center gap-3">
            {c.name} <CampaignStatusBadge status={c.status} />
          </span>
        }
        subtitle={`${c.questions.length} questions · created ${relTime(c.createdAt)}${c.startedAt ? ` · started ${dateTime(c.startedAt)}` : ''}`}
        actions={
          <>
            <Button icon={<Download className="size-4" />} onClick={() => exportCampaignCsv(c)} disabled={!calls.length}>
              Export CSV
            </Button>
            {canEdit && c.status !== 'CANCELLED' && (
              <>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".csv,text/csv,.txt"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) addCsv.mutate(f)
                    e.target.value = ''
                  }}
                />
                <Button icon={<Upload className="size-4" />} loading={addCsv.isPending} onClick={() => fileRef.current?.click()}>
                  Add CSV
                </Button>
                {retryable > 0 && (
                  <Button icon={<RotateCcw className="size-4" />} loading={retry.isPending} onClick={() => retry.mutate()}>
                    Retry {retryable}
                  </Button>
                )}
                {c.status === 'RUNNING' && (
                  <Button icon={<Pause className="size-4" />} loading={action.isPending && action.variables === 'pause'} onClick={() => action.mutate('pause')}>
                    Pause
                  </Button>
                )}
                {canStart && (
                  <Button
                    variant="primary"
                    icon={<Play className="size-4" />}
                    loading={action.isPending && action.variables === 'start'}
                    onClick={() => action.mutate('start')}
                  >
                    {c.status === 'DRAFT' ? 'Launch calls' : 'Resume'}
                  </Button>
                )}
                {(c.status === 'RUNNING' || c.status === 'PAUSED' || c.status === 'DRAFT') && (
                  <Button variant="danger" icon={<PhoneOff className="size-4" />} onClick={() => setConfirmCancel(true)}>
                    Cancel
                  </Button>
                )}
              </>
            )}
          </>
        }
      />

      {!c.twilioReady && (
        <Card className="mb-6 flex items-start gap-3 p-4 text-sm text-white/75">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          Twilio isn't configured on the backend (TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER, BACKEND_PUBLIC_URL), so calls can't be placed yet.
        </Card>
      )}

      <StatGrid className="mb-6">
        <Stat label="Contacts" value={c.stats.total} hint={c.stats.queued ? `${c.stats.queued} in queue` : undefined} />
        <Stat label="Live now" value={c.stats.active} hint={c.status === 'RUNNING' ? `up to ${c.maxConcurrent} at a time` : undefined} />
        <Stat
          label="Completed"
          value={c.stats.completed}
          hint={c.stats.completed ? `${calls.filter((x) => x.recommendation === 'proceed').length} recommended to proceed` : undefined}
        />
        <Stat label="Not reached" value={c.stats.unreached + c.stats.failed} hint={c.stats.failed ? `${c.stats.failed} failed` : undefined} />
      </StatGrid>

      {c.job && canEdit && c.status !== 'CANCELLED' && (
        <Card className="mb-6 px-5 py-4">
          <Toggle
            checked={c.autoOnShortlist}
            disabled={patch.isPending}
            onChange={(v) => patch.mutate({ autoOnShortlist: v })}
            label={
              <span className="flex items-center gap-2">
                <Zap className="size-4" /> Auto-call new shortlists for {c.job.title}
              </span>
            }
            description="When a candidate is shortlisted for this job, they get this screening call automatically (only once per candidate)."
          />
        </Card>
      )}

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs
          value={filter}
          onChange={setFilter}
          tabs={[
            { id: 'all', label: 'All', count: calls.length },
            { id: 'completed', label: 'Completed', count: count('completed') },
            { id: 'live', label: 'Live', count: count('live') },
            { id: 'queued', label: 'Queued', count: count('queued') },
            { id: 'unreached', label: 'Not reached', count: count('unreached') },
          ]}
        />
        <div className="relative sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-white/35" />
          <Input placeholder="Search name or number…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-10" />
        </div>
      </div>

      <Card>
        {!shown.length ? (
          <Empty title="No calls here" description={calls.length ? 'Try another filter.' : 'Add contacts to start calling.'} />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Candidate</Th>
                <Th>Status</Th>
                {keyCols.map((k) => (
                  <Th key={k.key}>{k.label}</Th>
                ))}
                <Th>Verdict</Th>
                <Th>Duration</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {shown.map((call) => (
                <CallRow key={call.id} call={call} keyCols={keyCols.map((k) => k.key)} onOpen={() => setOpenCall(call.id)} />
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      <CallDrawer callId={openCall} onClose={() => setOpenCall(null)} canEdit={canEdit} />

      <Confirm
        open={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        onConfirm={() => action.mutate('cancel')}
        loading={action.isPending && action.variables === 'cancel'}
        danger
        title="Cancel this campaign?"
        description="Queued calls are dropped and live calls are hung up. Completed calls and recordings stay."
        confirmLabel="Cancel campaign"
      />
    </>
  )
}

function CallRow({ call, keyCols, onOpen }: { call: ScreeningCallRow; keyCols: string[]; onOpen: () => void }) {
  const fields = new Map(call.extracted?.fields.map((f) => [f.key, f.value]) ?? [])
  const analyzing = call.status === 'COMPLETED' && !call.extracted
  return (
    <tr className="cursor-pointer transition-colors hover:bg-white/[0.03]" onClick={onOpen}>
      <Td>
        <div className="font-medium text-white">{call.candidateName || 'Unknown'}</div>
        <div className="font-mono text-xs text-white/45">{call.phone}</div>
      </Td>
      <Td>
        <CallStatusBadge status={call.status} />
        {call.attempts > 1 && <div className="mt-1 text-[11px] text-white/35">attempt {call.attempts}</div>}
        {call.error && call.status !== 'COMPLETED' && (
          <div className="mt-1 max-w-48 truncate text-[11px] text-white/40" title={call.error}>
            {call.error}
          </div>
        )}
      </Td>
      {keyCols.map((k) => (
        <Td key={k} className="max-w-40 truncate text-white/80">
          {analyzing ? <Spinner className="size-3.5" /> : (fields.get(k) ?? <span className="text-white/25">—</span>)}
        </Td>
      ))}
      <Td>{analyzing ? <span className="text-xs text-white/40">Analyzing…</span> : <RecommendationBadge value={call.recommendation} />}</Td>
      <Td className="font-mono text-xs text-white/60 tabular-nums">{duration(call.durationSec)}</Td>
      <Td className="text-right">
        <span className="text-xs text-white/50 underline-offset-2 hover:underline">View</span>
      </Td>
    </tr>
  )
}

// ---------- call drawer: recording, answers, transcript ----------

function CallDrawer({ callId, onClose, canEdit }: { callId: string | null; onClose: () => void; canEdit: boolean }) {
  const qc = useQueryClient()
  const call = useScreeningCall(callId)
  const d = call.data
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const [audioErr, setAudioErr] = useState<string | null>(null)

  // Recording is streamed from the backend (Twilio media needs auth), so fetch it as a blob.
  useEffect(() => {
    setAudioUrl(null)
    setAudioErr(null)
    if (!callId || !d?.hasRecording) return
    let url: string | null = null
    let cancelled = false
    apiBlob(`/screening/calls/${callId}/recording`)
      .then((b) => {
        if (cancelled) return
        url = URL.createObjectURL(b)
        setAudioUrl(url)
      })
      .catch((e) => !cancelled && setAudioErr(errMsg(e)))
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [callId, d?.hasRecording])

  const reanalyze = useMutation({
    mutationFn: () => api(`/screening/calls/${callId}/analyze`, { method: 'POST' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: sk.call(callId!) })
      qc.invalidateQueries({ queryKey: ['screening', 'campaigns'] })
      toast.success('Re-analyzed')
    },
    onError: (e) => toast.error(errMsg(e)),
  })

  const x = d?.extracted
  return (
    <Drawer
      open={!!callId}
      onClose={onClose}
      width="max-w-2xl"
      title={
        d ? (
          <span className="flex items-center gap-3">
            {d.candidateName || d.phone} <CallStatusBadge status={d.status} />
          </span>
        ) : (
          'Call'
        )
      }
    >
      {!d ? (
        <div className="space-y-3">
          <Skeleton className="h-16" />
          <Skeleton className="h-40" />
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-white/55">
            <span className="font-mono">{d.phone}</span>
            {d.email && <span>{d.email}</span>}
            <span>Duration {duration(d.durationSec)}</span>
            {d.startedAt && <span>{dateTime(d.startedAt)}</span>}
            {d.candidateJob && (
              <Link to={`/candidates/${d.candidateJob.candidateId}`} className="inline-flex items-center gap-1 text-white/70 hover:text-white">
                Candidate profile <ExternalLink className="size-3.5" />
              </Link>
            )}
          </div>

          {d.error && d.status !== 'COMPLETED' && (
            <div className="rounded-lg border border-dashed border-white/25 p-3 text-sm text-white/70">{d.error}</div>
          )}

          {/* recording */}
          <section>
            <h4 className="mb-2 font-mono text-[11px] tracking-[0.14em] text-white/45 uppercase">Recording</h4>
            {audioUrl ? (
              <audio controls src={audioUrl} className="w-full" />
            ) : d.hasRecording ? (
              audioErr ? <p className="text-sm text-white/50">{audioErr}</p> : <Skeleton className="h-12" />
            ) : (
              <p className="text-sm text-white/45">
                {d.status === 'COMPLETED' ? 'Processing — the recording appears a few seconds after the call ends.' : 'No recording.'}
              </p>
            )}
          </section>

          {/* AI analysis */}
          <section>
            <div className="mb-2 flex items-center justify-between">
              <h4 className="font-mono text-[11px] tracking-[0.14em] text-white/45 uppercase">AI summary</h4>
              {canEdit && d.transcript.length > 0 && (
                <Button size="sm" variant="ghost" icon={<RefreshCw className="size-3.5" />} loading={reanalyze.isPending} onClick={() => reanalyze.mutate()}>
                  Re-analyze
                </Button>
              )}
            </div>
            {x ? (
              <Card className="space-y-4 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <RecommendationBadge value={x.recommendation} />
                  <Badge>Interest: {x.interest_level}</Badge>
                </div>
                <p className="text-sm leading-relaxed text-white/80">{x.summary}</p>
                <dl className="grid gap-px overflow-hidden rounded-lg border border-white/10 bg-white/10 sm:grid-cols-2">
                  {x.fields.map((f) => (
                    <div key={f.key} className="bg-black/60 p-3">
                      <dt className="text-[11px] text-white/45">{f.label}</dt>
                      <dd className={cn('mt-0.5 text-sm', f.confidence === 'low' ? 'text-white/55' : 'text-white')}>
                        {f.value}
                        {f.confidence === 'low' && <span className="ml-1.5 text-[10px] text-white/35">(unsure)</span>}
                      </dd>
                    </div>
                  ))}
                </dl>
                {x.skills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {x.skills.map((s) => (
                      <Badge key={s} tone="blue">
                        {s}
                      </Badge>
                    ))}
                  </div>
                )}
                {x.red_flags.length > 0 && (
                  <ul className="space-y-1 text-sm text-white/70">
                    {x.red_flags.map((r) => (
                      <li key={r} className="flex gap-2">
                        <AlertTriangle className="mt-0.5 size-3.5 shrink-0" /> {r}
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            ) : d.status === 'COMPLETED' ? (
              <div className="flex items-center gap-2 text-sm text-white/50">
                <Sparkles className="size-4" /> Analyzing the conversation…
              </div>
            ) : (
              <p className="text-sm text-white/45">Available after the call completes.</p>
            )}
          </section>

          {/* transcript */}
          <section>
            <h4 className="mb-3 font-mono text-[11px] tracking-[0.14em] text-white/45 uppercase">
              Transcript {d.status === 'IN_PROGRESS' && <span className="ml-2 normal-case">· live</span>}
            </h4>
            {!d.transcript.length ? (
              <p className="text-sm text-white/45">{CALL_STATUS_LABEL[d.status]} — no conversation yet.</p>
            ) : (
              <div className="space-y-3">
                {d.transcript.map((t, i) => (
                  <div key={i} className={cn('flex gap-2.5', t.role === 'candidate' && 'flex-row-reverse')}>
                    <div className="grid size-7 shrink-0 place-items-center rounded-full border border-white/15 bg-white/[0.04]">
                      {t.role === 'agent' ? <Bot className="size-3.5" /> : <User className="size-3.5" />}
                    </div>
                    <div
                      className={cn(
                        'max-w-[80%] rounded-xl px-3.5 py-2 text-sm leading-relaxed',
                        t.role === 'agent' ? 'bg-white/[0.05] text-white/80' : 'bg-white text-black',
                        t.text === '(no answer)' && 'italic opacity-60',
                      )}
                    >
                      {t.text}
                      <div className={cn('mt-1 text-[10px]', t.role === 'agent' ? 'text-white/30' : 'text-black/40')}>
                        {new Date(t.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                        {t.confidence != null && ` · ${Math.round(t.confidence * 100)}% heard`}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <div className="text-xs text-white/35">
            Campaign: <Link to={`/campaigns/${d.campaign.id}`}>{d.campaign.name}</Link>
            {d.endedAt && ` · ended ${relTime(d.endedAt)}`}
          </div>
        </div>
      )}
    </Drawer>
  )
}

