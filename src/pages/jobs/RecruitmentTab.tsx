import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { GripVertical, Phone, Plus, Trash2, UserSearch } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button, Card, CardHeader, Checkbox, Field, Input, Textarea, Toggle } from '../../components/ui'
import { api, errMsg } from '../../lib/api'
import { usePlanFeatures } from '../../lib/plan-features'
import { qk } from '../../lib/queries'
import type { Job, JobRound, SourcingAgentConfig, SourcingSource } from '../../lib/types'

const ROUND_TYPES = ['L1_AI', 'L2_TECH', 'DIRECTOR', 'CODING', 'CUSTOM'] as const
const CONDUCTORS = ['AI', 'HUMAN'] as const
const MEET = ['LIVEKIT', 'GOOGLE_MEET', 'MICROSOFT_TEAMS', 'PSTN'] as const
const SOURCES: SourcingSource[] = ['MANUAL', 'NAUKRI', 'LINKEDIN']

type RoundDraft = Omit<JobRound, 'id' | 'jobId'> & { id?: string }

function defaultRound(i: number): RoundDraft {
  return {
    orderIndex: i,
    label: i === 0 ? 'L1 Technical (AI)' : `Round ${i + 1}`,
    roundType: i === 0 ? 'L1_AI' : 'L2_TECH',
    conductor: i === 0 ? 'AI' : 'HUMAN',
    meetProvider: i === 0 ? 'LIVEKIT' : 'GOOGLE_MEET',
    durationMinutes: 45,
  }
}

export function RecruitmentTab({ job }: { job: Job }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <RoundsPanel jobId={job.id} />
      <SourcingPanel job={job} />
    </div>
  )
}

function RoundsPanel({ jobId }: { jobId: string }) {
  const qc = useQueryClient()
  const features = usePlanFeatures()
  const roundsQ = useQuery({ queryKey: ['job-rounds', jobId], queryFn: () => api<JobRound[]>(`/jobs/${jobId}/rounds`) })
  const [draft, setDraft] = useState<RoundDraft[] | null>(null)

  const rows = draft ?? roundsQ.data?.map((r) => ({ ...r })) ?? []

  const save = useMutation({
    mutationFn: () =>
      api(`/jobs/${jobId}/rounds`, {
        method: 'PATCH',
        body: {
          rounds: rows.map((r, orderIndex) => ({
            label: r.label,
            roundType: r.roundType,
            conductor: r.conductor,
            meetProvider: r.meetProvider,
            durationMinutes: r.durationMinutes,
            orderIndex,
          })),
        },
      }),
    onSuccess: () => {
      toast.success('Interview rounds saved')
      setDraft(null)
      qc.invalidateQueries({ queryKey: ['job-rounds', jobId] })
    },
    onError: (e) => toast.error(errMsg(e)),
  })

  const multi = features.data?.multi_round !== false

  return (
    <Card>
      <CardHeader
        title="Multi-round pipeline"
        subtitle="L1 AI, human L2, director, coding — shown in candidate decision emails."
        icon={<GripVertical className="size-4" />}
      />
      <div className="space-y-3 px-5 pb-5">
        {!multi && <p className="text-sm text-amber-200/90">Your plan does not include multi-round jobs. Contact admin to upgrade.</p>}
        {roundsQ.isPending ? (
          <p className="text-sm text-white/45">Loading rounds…</p>
        ) : (
          rows.map((r, i) => (
            <div key={r.id ?? i} className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <Input
                  value={r.label}
                  disabled={!multi}
                  onChange={(e) => {
                    const next = [...rows]
                    next[i] = { ...next[i], label: e.target.value }
                    setDraft(next)
                  }}
                  className="font-medium"
                />
                {rows.length > 1 && multi && (
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={<Trash2 className="size-3.5" />}
                    onClick={() => setDraft(rows.filter((_, j) => j !== i).map((x, j) => ({ ...x, orderIndex: j })))}
                  />
                )}
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                <Field label="Type">
                  <select
                    disabled={!multi}
                    className="w-full rounded-lg border border-white/10 bg-[#0a0a0a] px-2 py-2 text-sm text-white"
                    value={r.roundType}
                    onChange={(e) => {
                      const next = [...rows]
                      next[i] = { ...next[i], roundType: e.target.value as JobRound['roundType'] }
                      setDraft(next)
                    }}
                  >
                    {ROUND_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t.replace(/_/g, ' ')}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Conductor">
                  <select
                    disabled={!multi}
                    className="w-full rounded-lg border border-white/10 bg-[#0a0a0a] px-2 py-2 text-sm text-white"
                    value={r.conductor}
                    onChange={(e) => {
                      const next = [...rows]
                      next[i] = { ...next[i], conductor: e.target.value as JobRound['conductor'] }
                      setDraft(next)
                    }}
                  >
                    {CONDUCTORS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Meet">
                  <select
                    disabled={!multi}
                    className="w-full rounded-lg border border-white/10 bg-[#0a0a0a] px-2 py-2 text-sm text-white"
                    value={r.meetProvider}
                    onChange={(e) => {
                      const next = [...rows]
                      next[i] = { ...next[i], meetProvider: e.target.value as JobRound['meetProvider'] }
                      setDraft(next)
                    }}
                  >
                    {MEET.map((t) => (
                      <option key={t} value={t}>
                        {t.replace(/_/g, ' ')}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
            </div>
          ))
        )}
        {multi && (
          <div className="flex flex-wrap gap-2 pt-1">
            <Button size="sm" icon={<Plus className="size-3.5" />} onClick={() => setDraft([...rows, defaultRound(rows.length)])}>
              Add round
            </Button>
            <Button size="sm" variant="primary" loading={save.isPending} onClick={() => save.mutate()}>
              Save rounds
            </Button>
          </div>
        )}
      </div>
    </Card>
  )
}

function SourcingPanel({ job }: { job: Job }) {
  const qc = useQueryClient()
  const plan = usePlanFeatures()
  const cfgQ = useQuery({ queryKey: ['sourcing', job.id], queryFn: () => api<SourcingAgentConfig>(`/jobs/${job.id}/sourcing`) })
  const [paste, setPaste] = useState('')
  const [fileName, setFileName] = useState('resume.txt')

  const patch = useMutation({
    mutationFn: (body: Partial<SourcingAgentConfig>) => api(`/jobs/${job.id}/sourcing`, { method: 'PATCH', body }),
    onSuccess: () => {
      toast.success('Sourcing settings saved')
      qc.invalidateQueries({ queryKey: ['sourcing', job.id] })
    },
    onError: (e) => toast.error(errMsg(e)),
  })

  const runDemo = useMutation({
    mutationFn: () => api(`/jobs/${job.id}/sourcing/run`, { method: 'POST', body: { resumes: [] } }),
    onSuccess: (summary) => {
      toast.success('Sourcing agent run finished', { description: JSON.stringify(summary) })
      qc.invalidateQueries({ queryKey: qk.jobCandidates(job.id) })
      qc.invalidateQueries({ queryKey: ['sourcing', job.id] })
    },
    onError: (e) => toast.error(errMsg(e)),
  })

  const ingest = useMutation({
    mutationFn: () =>
      api(`/jobs/${job.id}/sourcing/ingest`, {
        method: 'POST',
        body: {
          source: 'MANUAL' as SourcingSource,
          fileName,
          resumeText: paste,
        },
      }),
    onSuccess: (summary) => {
      toast.success('Resume ingested', { description: JSON.stringify(summary) })
      setPaste('')
      qc.invalidateQueries({ queryKey: qk.jobCandidates(job.id) })
    },
    onError: (e) => toast.error(errMsg(e)),
  })

  const cfg = cfgQ.data
  const sourcingOn = plan.data?.sourcing_agent !== false

  return (
    <Card>
      <CardHeader
        title="Sourcing agent"
        subtitle="Naukri / LinkedIn via manual paste until API keys are connected. ATS score + dedupe on ingest."
        icon={<UserSearch className="size-4" />}
      />
      <div className="space-y-4 px-5 pb-5">
        {!sourcingOn && (
          <p className="text-sm text-amber-200/90">Your plan does not include the sourcing agent. Upgrade to enable Naukri/LinkedIn intake.</p>
        )}
        {cfg && sourcingOn && (
          <>
            <Toggle
              checked={cfg.enabled}
              onChange={(enabled) => patch.mutate({ enabled })}
              label="Agent enabled"
            />
            <div className="flex flex-wrap gap-2">
              {SOURCES.map((s) => (
                <label key={s} className="flex cursor-pointer items-center gap-2 rounded-lg border border-white/10 px-2 py-1.5 text-xs">
                  <Checkbox
                    checked={cfg.sources.includes(s)}
                    onChange={(on) => {
                      const sources = on ? [...new Set([...cfg.sources, s])] : cfg.sources.filter((x) => x !== s)
                      patch.mutate({ sources })
                    }}
                  />
                  {s}
                </label>
              ))}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Min ATS score">
                <Input
                  type="number"
                  value={cfg.atsMinScore}
                  onChange={(e) => patch.mutate({ atsMinScore: Number(e.target.value) })}
                />
              </Field>
              <Field label="Non-ATS budget %">
                <Input
                  type="number"
                  value={cfg.nonAtsMaxPercent}
                  onChange={(e) => patch.mutate({ nonAtsMaxPercent: Number(e.target.value) })}
                />
              </Field>
            </div>
            {cfg.lastRunAt && (
              <p className="text-xs text-white/45">
                Last run {new Date(cfg.lastRunAt).toLocaleString()} — {JSON.stringify(cfg.lastRunSummary)}
              </p>
            )}
          </>
        )}
        <Field label="Paste resume text (manual ingest)">
          <Textarea rows={6} value={paste} onChange={(e) => setPaste(e.target.value)} placeholder="Paste from Naukri or LinkedIn…" />
        </Field>
        <Input value={fileName} onChange={(e) => setFileName(e.target.value)} placeholder="File name" />
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" loading={ingest.isPending} disabled={!paste.trim() || !sourcingOn} onClick={() => ingest.mutate()}>
            Ingest resume
          </Button>
          <Button loading={runDemo.isPending} disabled={!sourcingOn} onClick={() => runDemo.mutate()}>
            Run agent (demo fetch)
          </Button>
        </div>
        <p className="flex items-center gap-2 text-xs text-white/40">
          <Phone className="size-3.5" /> Use pipeline bulk actions to run PSTN call-to-schedule on shortlisted candidates.
        </p>
      </div>
    </Card>
  )
}

export function CallScheduleModal({
  open,
  jobId,
  candidateJobIds,
  onClose,
  onDone,
}: {
  open: boolean
  jobId: string
  candidateJobIds: string[]
  onClose: () => void
  onDone: () => void
}) {
  const [prompt, setPrompt] = useState(
    'Hi, this is Onric from the hiring team. We would like to schedule your next interview. Do you have time in the next two days?',
  )
  const run = useMutation({
    mutationFn: () =>
      api<{ campaignId: string; calls: number }>(`/jobs/${jobId}/schedule/call-campaign`, {
        method: 'POST',
        body: { candidateJobIds, promptTemplate: prompt },
      }),
    onSuccess: (r) => {
      toast.success(`Call campaign completed (${r.calls} calls)`)
      onDone()
      onClose()
    },
    onError: (e) => toast.error(errMsg(e)),
  })

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4">
      <Card strong className="w-full max-w-lg p-6">
        <h2 className="text-lg font-semibold text-white">Call to schedule</h2>
        <p className="mt-1 text-sm text-white/50">
          Dials via Twilio when configured on the server; otherwise simulates confirm + calendar email ({candidateJobIds.length}{' '}
          shortlisted).
        </p>
        <Field label="Agent prompt" className="mt-4">
          <Textarea rows={5} value={prompt} onChange={(e) => setPrompt(e.target.value)} />
        </Field>
        <div className="mt-5 flex justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" loading={run.isPending} icon={<Phone className="size-4" />} onClick={() => run.mutate()}>
            Start calls
          </Button>
        </div>
      </Card>
    </div>
  )
}
