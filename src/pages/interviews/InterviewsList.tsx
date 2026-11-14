import { Search } from 'lucide-react'
import { useState } from 'react'
import { Card, Input, PageHeader, Select, Skeleton, Tabs } from '../../components/ui'
import { fullName } from '../../lib/format'
import { useInterviews, useJobs } from '../../lib/queries'
import type { InterviewStatus } from '../../lib/types'
import { InterviewsTable } from './parts'

type Filter = 'all' | 'open' | 'live' | 'done' | 'closed'

const GROUPS: Record<Exclude<Filter, 'all'>, InterviewStatus[]> = {
  open: ['PENDING', 'INVITED'],
  live: ['IN_PROGRESS'],
  done: ['COMPLETED'],
  closed: ['EXPIRED', 'CANCELLED', 'TERMINATED'],
}

export default function InterviewsList() {
  const [jobId, setJobId] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [q, setQ] = useState('')
  const jobs = useJobs()
  const interviews = useInterviews(jobId || undefined)

  const all = interviews.data ?? []
  const count = (f: Exclude<Filter, 'all'>) => all.filter((i) => GROUPS[f].includes(i.status)).length
  const shown = all
    .filter((i) => filter === 'all' || GROUPS[filter].includes(i.status))
    .filter((i) => !q || `${fullName(i.candidate)} ${i.candidate.email ?? ''}`.toLowerCase().includes(q.toLowerCase()))

  return (
    <>
      <PageHeader title="Interviews" subtitle="Track every AI interview — from invite to evaluation." />
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs
          value={filter}
          onChange={setFilter}
          tabs={[
            { id: 'all', label: 'All', count: all.length },
            { id: 'open', label: 'Awaiting', count: count('open') },
            { id: 'live', label: 'Live', count: count('live') },
            { id: 'done', label: 'Completed', count: count('done') },
            { id: 'closed', label: 'Closed', count: count('closed') },
          ]}
        />
        <div className="flex flex-col gap-2 sm:flex-row">
          <Select value={jobId} onChange={(e) => setJobId(e.target.value)} className="sm:w-56">
            <option value="">All jobs</option>
            {jobs.data?.map((j) => (
              <option key={j.id} value={j.id}>
                {j.title}
              </option>
            ))}
          </Select>
          <div className="relative sm:w-60">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-white/35" />
            <Input placeholder="Search candidate…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-10" />
          </div>
        </div>
      </div>
      <Card>
        {interviews.isPending ? (
          <div className="space-y-2 p-5">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        ) : (
          <InterviewsTable interviews={shown} />
        )}
      </Card>
    </>
  )
}
