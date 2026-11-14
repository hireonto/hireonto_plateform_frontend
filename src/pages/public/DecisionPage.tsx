import { CheckCircle2, Clock, XCircle } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { useParams } from 'react-router-dom'
import { HireOntoLogo } from '../../components/brand'
import { Badge, Card, Skeleton, cn } from '../../components/ui'
import { api, errMsg } from '../../lib/api'
import { dateTime } from '../../lib/format'
import type { JobRound, RecruitmentDecisionOutcome } from '../../lib/types'

type DecisionView = {
  outcome: RecruitmentDecisionOutcome
  reason: string | null
  decidedAt: string
  candidate: { name: string; email: string | null }
  job: { title: string; rounds: JobRound[] }
}

const OUTCOME_META: Record<
  RecruitmentDecisionOutcome,
  { label: string; tone: 'green' | 'amber' | 'red'; icon: typeof CheckCircle2 }
> = {
  SELECT: { label: 'Selected to proceed', tone: 'green', icon: CheckCircle2 },
  HOLD: { label: 'On hold', tone: 'amber', icon: Clock },
  REJECT: { label: 'Not moving forward', tone: 'red', icon: XCircle },
}

export default function DecisionPage() {
  const { token = '' } = useParams()
  const q = useQuery({
    queryKey: ['decision', token],
    queryFn: () => api<DecisionView>(`/decisions/${token}`, { auth: 'none' }),
    enabled: !!token,
  })

  const meta = q.data ? OUTCOME_META[q.data.outcome] : null
  const Icon = meta?.icon ?? Clock

  return (
    <div className="relative z-10 flex min-h-screen items-center justify-center p-4">
      <Card strong className="animate-in w-full max-w-lg p-7 sm:p-9">
        <div className="mb-6 flex items-center gap-3">
          <HireOntoLogo />
        </div>

        {q.isPending && (
          <div className="space-y-3">
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-24" />
          </div>
        )}

        {q.isError && <p className="text-sm text-red-300">{errMsg(q.error)}</p>}

        {q.data && meta && (
          <>
            <div className="flex items-start gap-4">
              <div
                className={cn(
                  'grid size-12 place-items-center rounded-2xl border',
                  meta.tone === 'green' && 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300',
                  meta.tone === 'amber' && 'border-amber-400/30 bg-amber-400/10 text-amber-200',
                  meta.tone === 'red' && 'border-red-400/30 bg-red-400/10 text-red-300',
                )}
              >
                <Icon className="size-6" />
              </div>
              <div>
                <Badge tone={meta.tone}>{meta.label}</Badge>
                <h1 className="mt-2 text-xl font-semibold text-white">{q.data.job.title}</h1>
                <p className="mt-1 text-sm text-white/50">
                  {q.data.candidate.name || 'Candidate'} · Updated {dateTime(q.data.decidedAt)}
                </p>
              </div>
            </div>

            {q.data.reason && (
              <p className="mt-5 rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm leading-relaxed text-white/70">{q.data.reason}</p>
            )}

            {q.data.outcome === 'SELECT' && q.data.job.rounds.length > 0 && (
              <div className="mt-6">
                <h2 className="text-sm font-semibold text-white">Interview plan</h2>
                <ol className="mt-3 space-y-2">
                  {q.data.job.rounds.map((r, i) => (
                    <li key={r.id} className="flex items-center gap-3 rounded-xl border border-white/10 px-3 py-2.5 text-sm">
                      <span className="tabular-nums text-white/40">{i + 1}</span>
                      <span className="text-white">{r.label}</span>
                      <Badge>{r.conductor === 'AI' ? 'AI' : 'Human'}</Badge>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  )
}
