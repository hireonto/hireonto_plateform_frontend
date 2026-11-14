import { ArrowRight, Briefcase, CheckCircle2, Circle, Plus, Radio, ShieldAlert, Sparkles, Users, Video } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { FunnelChart } from '../components/charts'
import { PlatformGuide } from '../components/PlatformGuide'
import { InterviewStatusBadge } from '../components/status'
import { Avatar, Badge, Button, Card, CardHeader, Empty, Skeleton, Stat, StatGrid, cn } from '../components/ui'
import { useAuth } from '../lib/auth'
import { fullName, initials, pct, relTime } from '../lib/format'
import { useFunnel, useIntegrity, useInterviews, useJobAnalytics, useJobs } from '../lib/queries'
import { useRecruiterSocket } from '../lib/socket'
import type { InterviewStatus } from '../lib/types'

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

export default function Dashboard() {
  const { me, canEdit } = useAuth()
  const jobs = useJobs()
  const interviews = useInterviews()
  const funnel = useFunnel(undefined, canEdit)
  const perJob = useJobAnalytics(canEdit)
  const integrity = useIntegrity(canEdit)
  const live = useLiveCounts()

  const totalCandidates = perJob.data?.reduce((a, j) => a + j.candidates, 0)
  const activeJobs = jobs.data?.filter((j) => j.isActive).length
  const completed = interviews.data?.filter((i) => i.status === 'COMPLETED').length ?? 0
  const funnelCount = (s: string) => funnel.data?.funnel.find((r) => r.status === s)?._count ?? 0

  const steps = [
    { done: (jobs.data?.length ?? 0) > 0, title: 'Create your first job', text: 'Title, description and auto-shortlist threshold.', to: '/jobs/new' },
    {
      done: (totalCandidates ?? 0) > 0,
      title: 'Upload resumes',
      text: 'Drop PDFs — AI parses and scores fit.',
      to: jobs.data?.[0] ? `/jobs/${jobs.data[0].id}` : '/jobs',
    },
    {
      done: funnelCount('SHORTLISTED') + funnelCount('INTERVIEW_SCHEDULED') + funnelCount('INTERVIEW_COMPLETED') > 0,
      title: 'Shortlist candidates',
      text: 'Auto-shortlist by threshold or pick manually.',
      to: jobs.data?.[0] ? `/jobs/${jobs.data[0].id}` : '/jobs',
    },
    { done: (interviews.data?.length ?? 0) > 0, title: 'Send AI interviews', text: 'Candidates get a link + temp password.', to: '/interviews' },
    { done: completed > 0, title: 'Review results', text: 'Evaluation, integrity timeline and team reviews.', to: '/interviews' },
  ]
  const doneCount = steps.filter((s) => s.done).length

  return (
    <>
      <div className="flex flex-col gap-4 pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-4 flex items-center gap-2.5 font-mono text-[11px] tracking-[0.18em] text-white/50 uppercase">
            <span className="relative flex size-2">
              {live.connected && <span className="absolute inline-flex size-full animate-ping rounded-full bg-white opacity-60" />}
              <span className={cn('relative inline-flex size-2 rounded-full', live.connected ? 'bg-white' : 'bg-white/30')} />
            </span>
            {live.connected ? 'Live' : 'Connecting…'} / {me?.company.name}
          </div>
          <h1 className="title-reveal text-[34px] leading-[1.05] font-semibold tracking-[-0.04em] text-white sm:text-[52px]">
            {greeting()},<br />
            <span className="text-gradient">{me?.firstName}.</span>
          </h1>
          <p className="mt-4 max-w-lg text-[15px] text-white/55">
            Here's what's happening across your hiring pipeline.{' '}
            <Link to="/welcome" className="text-white/70 underline hover:text-white">
              Client demo page →
            </Link>
          </p>
        </div>
        {canEdit && (
          <div className="flex gap-2">
            <Link to="/interviews">
              <Button icon={<Video className="size-4" />}>Interviews</Button>
            </Link>
            <Link to="/jobs/new">
              <Button variant="primary" icon={<Plus className="size-4" />}>
                New job
              </Button>
            </Link>
          </div>
        )}
      </div>

      <div className="section-rule mb-8" />

      <StatGrid>
        <Stat label="Active jobs" value={activeJobs ?? '—'} icon={<Briefcase className="size-4" />} hint={`${jobs.data?.length ?? 0} total`} />
        <Stat
          label="Candidates"
          value={totalCandidates ?? '—'}
          icon={<Users className="size-4" />}
          hint={`${funnelCount('SHORTLISTED')} shortlisted`}
          accent="var(--brand-2)"
        />
        <Stat
          label="Interviews"
          value={interviews.data?.length ?? '—'}
          icon={<Video className="size-4" />}
          hint={`${completed} completed · ${live.counts.IN_PROGRESS ?? 0} live`}
          accent="#ffffff"
        />
        <Stat
          label="Avg integrity risk"
          value={integrity.data ? pct(integrity.data.avgRisk) : '—'}
          icon={<ShieldAlert className="size-4" />}
          hint={integrity.data ? `${integrity.data.terminatedCount} terminated · n=${integrity.data.sampleSize}` : 'No data yet'}
          accent="#737373"
        />
      </StatGrid>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        {canEdit && (
          <Card>
            <CardHeader title="Pipeline funnel" subtitle="Candidates by stage across all jobs" icon={<Sparkles className="size-4" />} />
            <div className="px-3 pb-4">
              {funnel.isPending ? <Skeleton className="mx-2 h-[280px]" /> : <FunnelChart rows={funnel.data?.funnel ?? []} height={280} />}
            </div>
          </Card>
        )}

        <Card className={cn(!canEdit && 'xl:col-span-2')}>
          <CardHeader
            title="Get hiring in 5 steps"
            subtitle={`${doneCount} of ${steps.length} complete`}
            action={<Badge tone={doneCount === steps.length ? 'green' : 'brand'}>{Math.round((doneCount / steps.length) * 100)}%</Badge>}
          />
          <div className="mx-5 mb-3 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div className="brand-gradient h-full rounded-full transition-all duration-700" style={{ width: `${(doneCount / steps.length) * 100}%` }} />
          </div>
          <div className="space-y-1 px-3 pb-4">
            {steps.map((s, i) => (
              <Link key={s.title} to={s.to} className="group flex items-center gap-3 rounded-xl px-2 py-2.5 hover:bg-white/[0.04]">
                {s.done ? <CheckCircle2 className="size-5 shrink-0 text-white" /> : <Circle className="size-5 shrink-0 text-white/25" />}
                <div className="min-w-0 flex-1">
                  <div className={cn('text-sm font-medium', s.done ? 'text-white/45 line-through' : 'text-white')}>
                    {i + 1}. {s.title}
                  </div>
                  <div className="truncate text-xs text-white/45">{s.text}</div>
                </div>
                <ArrowRight className="size-4 text-white/25 transition-transform group-hover:translate-x-0.5 group-hover:text-white/60" />
              </Link>
            ))}
          </div>
        </Card>
      </div>

      {canEdit && <PlatformGuide />}

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader
            title="Recent interviews"
            icon={<Video className="size-4" />}
            action={
              <Link to="/interviews" className="text-xs text-white/55 hover:text-white">
                View all →
              </Link>
            }
          />
          {interviews.isPending ? (
            <div className="space-y-2 px-5 pb-5">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-12" />
              ))}
            </div>
          ) : !interviews.data?.length ? (
            <Empty icon={<Video className="size-6" />} title="No interviews yet" description="Shortlist candidates on a job and send them AI interviews." />
          ) : (
            <div className="px-2 pb-3">
              {interviews.data.slice(0, 6).map((iv) => (
                <Link key={iv.id} to={`/interviews/${iv.id}`} className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-white/[0.04]">
                  <Avatar text={initials(iv.candidate)} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-white">{fullName(iv.candidate)}</div>
                    <div className="truncate text-xs text-white/45">{iv.job.title}</div>
                  </div>
                  <div className="hidden text-right text-xs text-white/45 sm:block">{relTime(iv.createdAt)}</div>
                  <InterviewStatusBadge status={iv.status} />
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <CardHeader title="Live status" subtitle="Interview states, updated in real time" icon={<Radio className="size-4" />} />
          <div className="grid grid-cols-2 gap-2 px-5 pb-5">
            {(['INVITED', 'IN_PROGRESS', 'COMPLETED', 'EXPIRED', 'TERMINATED', 'CANCELLED'] as InterviewStatus[]).map((s) => (
              <div key={s} className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
                <InterviewStatusBadge status={s} />
                <div className="mt-2 text-2xl font-semibold text-white tabular-nums">{live.counts[s] ?? 0}</div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </>
  )
}

function useLiveCounts() {
  const { socket, connected } = useRecruiterSocket()
  const [counts, setCounts] = useState<Partial<Record<InterviewStatus, number>>>({})
  useEffect(() => {
    if (!socket || !connected) return
    const apply = (rows: Array<{ status: InterviewStatus; _count: number }>) => setCounts(Object.fromEntries(rows.map((r) => [r.status, r._count])))
    socket
      .timeout(5000)
      .emitWithAck('dashboard_subscribe')
      .then((res: { counts?: Array<{ status: InterviewStatus; _count: number }> }) => res.counts && apply(res.counts))
      .catch(() => {})
    const onCounters = (p: { counts?: Array<{ status: InterviewStatus; _count: number }> }) => p.counts && apply(p.counts)
    socket.on('live_counters', onCounters)
    return () => {
      socket.off('live_counters', onCounters)
    }
  }, [socket, connected])
  return { counts, connected }
}
