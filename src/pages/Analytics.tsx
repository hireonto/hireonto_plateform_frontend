import { useQuery } from '@tanstack/react-query'
import { BarChart3, Briefcase, ShieldAlert, Trophy, Users } from 'lucide-react'
import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { FunnelChart, axisProps, tooltipStyle } from '../components/charts'
import { Avatar, Card, CardHeader, Empty, FitBar, PageHeader, Select, Skeleton, Stat, StatGrid, Table, Td, Th } from '../components/ui'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { fullName, initials, pct } from '../lib/format'
import { useFunnel, useIntegrity, useJobAnalytics, useJobs } from '../lib/queries'
import type { RecruiterAnalytics } from '../lib/types'

export default function Analytics() {
  const { isAdmin } = useAuth()
  const [jobId, setJobId] = useState('')
  const jobs = useJobs()
  const funnel = useFunnel(jobId || undefined)
  const perJob = useJobAnalytics()
  const integrity = useIntegrity()
  const recruiters = useQuery({ queryKey: ['analytics', 'recruiters'], queryFn: () => api<RecruiterAnalytics[]>('/analytics/recruiters'), enabled: isAdmin })

  const rows = perJob.data ?? []
  const totalCandidates = rows.reduce((a, r) => a + r.candidates, 0)
  const totalInterviews = rows.reduce((a, r) => a + r.interviews, 0)
  const completed = rows.reduce((a, r) => a + r.completedInterviews, 0)
  const chartData = rows.map((r) => ({
    name: r.title.length > 18 ? `${r.title.slice(0, 18)}…` : r.title,
    Candidates: r.candidates,
    Interviews: r.interviews,
    Completed: r.completedInterviews,
  }))

  return (
    <>
      <PageHeader title="Analytics" subtitle="Funnel health, job performance and interview integrity." />
      <StatGrid>
        <Stat label="Candidates" value={totalCandidates} icon={<Users className="size-4" />} hint={`Across ${rows.length} jobs`} />
        <Stat label="Interviews sent" value={totalInterviews} icon={<Briefcase className="size-4" />} accent="var(--brand-2)" />
        <Stat
          label="Completion rate"
          value={totalInterviews ? pct(completed / totalInterviews) : '—'}
          icon={<Trophy className="size-4" />}
          hint={`${completed} completed`}
          accent="#ffffff"
        />
        <Stat
          label="Avg integrity risk"
          value={integrity.data ? pct(integrity.data.avgRisk) : '—'}
          icon={<ShieldAlert className="size-4" />}
          hint={integrity.data ? `${integrity.data.terminatedCount} terminated for strikes` : undefined}
          accent="#737373"
        />
      </StatGrid>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader
            title="Pipeline funnel"
            icon={<BarChart3 className="size-4" />}
            action={
              <Select value={jobId} onChange={(e) => setJobId(e.target.value)} className="h-8 w-44 text-xs">
                <option value="">All jobs</option>
                {jobs.data?.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.title}
                  </option>
                ))}
              </Select>
            }
          />
          <div className="px-3 pb-4">{funnel.isPending ? <Skeleton className="mx-2 h-[300px]" /> : <FunnelChart rows={funnel.data?.funnel ?? []} />}</div>
        </Card>
        <Card>
          <CardHeader title="Jobs at a glance" icon={<Briefcase className="size-4" />} />
          <div className="px-3 pb-4">
            {perJob.isPending ? (
              <Skeleton className="mx-2 h-[300px]" />
            ) : !rows.length ? (
              <Empty title="No jobs yet" />
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chartData} margin={{ left: -10, right: 12, top: 4 }}>
                  <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="name" {...axisProps} />
                  <YAxis {...axisProps} allowDecimals={false} />
                  <Tooltip {...tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: 12, color: 'rgba(255,255,255,.6)' }} iconType="circle" iconSize={8} />
                  <Bar dataKey="Candidates" fill="var(--brand)" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Interviews" fill="var(--brand-2)" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Completed" fill="#ffffff" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader title="Per-job performance" />
          <Table>
            <thead>
              <tr>
                <Th>Job</Th>
                <Th>Candidates</Th>
                <Th>Avg fit</Th>
                <Th>Interviews</Th>
                <Th>Completed</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.jobId}>
                  <Td className="font-medium text-white">{r.title}</Td>
                  <Td className="tabular-nums">{r.candidates}</Td>
                  <Td>
                    <FitBar value={r.candidates ? r.avgFit : null} />
                  </Td>
                  <Td className="tabular-nums">{r.interviews}</Td>
                  <Td className="tabular-nums">{r.completedInterviews}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
        {isAdmin && (
          <Card>
            <CardHeader title="Recruiter activity" subtitle="Jobs created per team member" icon={<Users className="size-4" />} />
            <div className="space-y-1 px-3 pb-4">
              {(recruiters.data ?? [])
                .slice()
                .sort((a, b) => b.jobsCreated - a.jobsCreated)
                .map((r) => (
                  <div key={r.user.id} className="flex items-center gap-3 rounded-xl px-2 py-2">
                    <Avatar text={initials(r.user)} className="size-8" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm text-white">{fullName(r.user)}</div>
                      <div className="truncate text-xs text-white/40">{r.user.email}</div>
                    </div>
                    <div className="text-sm font-semibold text-white tabular-nums">{r.jobsCreated}</div>
                  </div>
                ))}
            </div>
          </Card>
        )}
      </div>
    </>
  )
}
