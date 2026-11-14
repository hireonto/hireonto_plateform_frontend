import { Briefcase, Clock, Code2, ListChecks, MapPin, Plus, Search, ShieldCheck, Users, Video } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Badge, Button, Card, Empty, Input, PageHeader, Skeleton, Tabs } from '../../components/ui'
import { useAuth } from '../../lib/auth'
import { pct, relTime } from '../../lib/format'
import { useJobAnalytics, useJobs } from '../../lib/queries'

type Filter = 'active' | 'archived' | 'all'

export default function JobsList() {
  const { canEdit } = useAuth()
  const jobs = useJobs()
  const stats = useJobAnalytics(canEdit)
  const [filter, setFilter] = useState<Filter>('active')
  const [q, setQ] = useState('')

  const all = jobs.data ?? []
  const shown = all
    .filter((j) => (filter === 'all' ? true : filter === 'active' ? j.isActive : !j.isActive))
    .filter((j) => !q || `${j.title} ${j.location ?? ''}`.toLowerCase().includes(q.toLowerCase()))

  return (
    <>
      <PageHeader
        title="Jobs"
        subtitle="Every role you're hiring for, with its AI interview setup."
        actions={
          canEdit && (
            <Link to="/jobs/new">
              <Button variant="primary" icon={<Plus className="size-4" />}>
                New job
              </Button>
            </Link>
          )
        }
      />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          value={filter}
          onChange={setFilter}
          tabs={[
            { id: 'active', label: 'Active', count: all.filter((j) => j.isActive).length },
            { id: 'archived', label: 'Archived', count: all.filter((j) => !j.isActive).length },
            { id: 'all', label: 'All', count: all.length },
          ]}
        />
        <div className="relative sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-white/35" />
          <Input placeholder="Search jobs…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-10" />
        </div>
      </div>

      {jobs.isPending ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-56 rounded-2xl" />
          ))}
        </div>
      ) : !shown.length ? (
        <Card>
          <Empty
            icon={<Briefcase className="size-6" />}
            title={all.length ? 'No jobs match' : 'Create your first job'}
            description={all.length ? 'Try a different filter or search.' : 'Set up a role, design its AI interview and start screening in minutes.'}
            action={
              canEdit &&
              !all.length && (
                <Link to="/jobs/new">
                  <Button variant="primary" icon={<Plus className="size-4" />}>
                    New job
                  </Button>
                </Link>
              )
            }
          />
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((job) => {
            const s = stats.data?.find((x) => x.jobId === job.id)
            const cfg = job.interviewConfig
            return (
              <Link key={job.id} to={`/jobs/${job.id}`} className="group">
                <Card className="flex h-full flex-col p-5 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-white/20 group-hover:bg-white/[0.07]">
                  <div className="flex items-start justify-between gap-3">
                    <div className="brand-gradient grid size-10 shrink-0 place-items-center rounded-xl text-white">
                      <Briefcase className="size-5" />
                    </div>
                    <Badge tone={job.isActive ? 'green' : 'neutral'} dot>
                      {job.isActive ? 'Active' : 'Archived'}
                    </Badge>
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-white">{job.title}</h3>
                  <div className="mt-1 flex items-center gap-3 text-xs text-white/45">
                    {job.location && (
                      <span className="flex items-center gap-1">
                        <MapPin className="size-3" /> {job.location}
                      </span>
                    )}
                    <span>Created {relTime(job.createdAt)}</span>
                  </div>
                  {job.description && <p className="mt-3 line-clamp-2 text-sm text-white/55">{job.description}</p>}

                  {cfg && (
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      <Chip icon={<Clock className="size-3" />}>{cfg.durationMinutes}m</Chip>
                      <Chip icon={<ListChecks className="size-3" />}>{cfg.questionCount} Q</Chip>
                      {cfg.codingEnabled && <Chip icon={<Code2 className="size-3" />}>Coding</Chip>}
                      {cfg.proctoringEnabled && <Chip icon={<ShieldCheck className="size-3" />}>Proctored</Chip>}
                    </div>
                  )}

                  <div className="mt-auto grid grid-cols-3 gap-2 border-t border-white/[0.07] pt-4 text-center">
                    <Metric icon={<Users className="size-3.5" />} value={s?.candidates ?? '—'} label="Candidates" />
                    <Metric value={s && s.candidates ? pct(s.avgFit) : '—'} label="Avg fit" />
                    <Metric icon={<Video className="size-3.5" />} value={s ? `${s.completedInterviews}/${s.interviews}` : '—'} label="Interviews" />
                  </div>
                </Card>
              </Link>
            )
          })}
        </div>
      )}
    </>
  )
}

function Chip({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.05] px-2 py-1 text-[11px] text-white/70">
      {icon}
      {children}
    </span>
  )
}

function Metric({ value, label, icon }: { value: ReactNode; label: string; icon?: ReactNode }) {
  return (
    <div>
      <div className="flex items-center justify-center gap-1 text-sm font-semibold text-white tabular-nums">
        {icon && <span className="text-white/40">{icon}</span>}
        {value}
      </div>
      <div className="mt-0.5 text-[10px] tracking-wide text-white/40 uppercase">{label}</div>
    </div>
  )
}
