import { useMutation, useQuery } from '@tanstack/react-query'
import { CheckCircle2, Clock, XCircle } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useParams } from 'react-router-dom'
import { HireOntoLogo } from '../../components/brand'
import { Button, Card, Field, Textarea, cn } from '../../components/ui'
import { api, errMsg } from '../../lib/api'
import type { JobRound, RecruitmentDecisionOutcome } from '../../lib/types'

type View = {
  candidate: { name: string; email: string | null }
  job: { title: string; rounds: JobRound[] }
  status: string
  fitScore: number | null
  expiresAt: string
}

export default function RecruiterDecidePage() {
  const { token = '' } = useParams()
  const [outcome, setOutcome] = useState<RecruitmentDecisionOutcome | null>(null)
  const [reason, setReason] = useState('')
  const [name, setName] = useState('')
  const [done, setDone] = useState(false)

  const view = useQuery({
    queryKey: ['recruit-decide', token],
    queryFn: () => api<View>(`/recruit/decide/${token}`, { auth: 'none' }),
    enabled: !!token,
  })

  const submit = useMutation({
    mutationFn: () =>
      api(`/recruit/decide/${token}`, {
        method: 'POST',
        auth: 'none',
        body: { outcome, reason: reason.trim() || undefined, reviewerName: name.trim() || undefined },
      }),
    onSuccess: () => setDone(true),
  })

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!outcome) return
    submit.mutate()
  }

  const v = view.data

  return (
    <div className="relative z-10 flex min-h-screen items-center justify-center p-4">
      <Card strong className="w-full max-w-lg p-7 sm:p-9">
        <HireOntoLogo className="mb-6" />

        {view.isError && <p className="text-sm text-red-300">{errMsg(view.error)}</p>}

        {done && (
          <div className="text-center">
            <CheckCircle2 className="mx-auto size-10 text-emerald-400" />
            <p className="mt-3 text-lg font-semibold text-white">Decision recorded</p>
            <p className="mt-1 text-sm text-white/50">The candidate will be notified by email.</p>
          </div>
        )}

        {!done && v && (
          <>
            <h1 className="text-xl font-semibold text-white">{v.job.title}</h1>
            <p className="mt-1 text-sm text-white/50">
              {v.candidate.name} · {v.status.replace(/_/g, ' ')}
              {v.fitScore != null ? ` · ${Math.round(v.fitScore * 100)}% fit` : ''}
            </p>

            <form onSubmit={onSubmit} className="mt-6 space-y-4">
              <Field label="Your name (optional)">
                <input
                  className="glass-input h-10 w-full rounded-xl px-3 text-sm text-white"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Hiring manager"
                />
              </Field>

              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['SELECT', 'Select', CheckCircle2, 'border-emerald-400/40 bg-emerald-400/10'],
                    ['HOLD', 'Hold', Clock, 'border-amber-400/40 bg-amber-400/10'],
                    ['REJECT', 'Reject', XCircle, 'border-red-400/40 bg-red-400/10'],
                  ] as const
                ).map(([id, label, Icon, cls]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setOutcome(id)}
                    className={cn(
                      'rounded-xl border p-3 text-center text-xs font-medium transition-colors',
                      cls,
                      outcome === id ? 'ring-2 ring-white/30' : 'opacity-80',
                    )}
                  >
                    <Icon className="mx-auto mb-1 size-5" />
                    {label}
                  </button>
                ))}
              </div>

              <Field label="Reason (optional)">
                <Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
              </Field>

              <Button type="submit" variant="primary" className="w-full" loading={submit.isPending} disabled={!outcome}>
                Submit decision
              </Button>
            </form>
          </>
        )}
      </Card>
    </div>
  )
}
