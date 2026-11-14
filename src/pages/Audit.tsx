import { useQuery } from '@tanstack/react-query'
import { ScrollText } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Avatar, Badge, Card, Empty, PageHeader, Select, Skeleton, Table, Td, Th, type Tone } from '../components/ui'
import { api } from '../lib/api'
import { dateTime, fullName, initials, relTime } from '../lib/format'
import { useUsers } from '../lib/queries'
import type { AuditLog } from '../lib/types'

const ACTION_TONE: Record<string, Tone> = {
  VIEW: 'blue',
  DOWNLOAD: 'cyan',
  CREATE: 'green',
  UPDATE: 'violet',
  DELETE: 'red',
  DECISION: 'amber',
  LOGIN: 'neutral',
  EXPORT: 'amber',
}

export default function Audit() {
  const [resourceType, setResourceType] = useState('')
  const users = useUsers()
  const logs = useQuery({
    queryKey: ['audit', resourceType],
    queryFn: () => api<AuditLog[]>('/audit', { query: { resourceType } }),
  })
  const actor = (id: string | null) => users.data?.find((u) => u.id === id)

  return (
    <>
      <PageHeader
        title="Audit log"
        subtitle="Who accessed candidate data, and when. Last 200 events."
        actions={
          <Select value={resourceType} onChange={(e) => setResourceType(e.target.value)} className="w-48">
            <option value="">All resources</option>
            <option value="candidate">Candidates</option>
            <option value="media">Recordings</option>
            <option value="interview">Interviews</option>
          </Select>
        }
      />
      <Card>
        {logs.isPending ? (
          <div className="space-y-2 p-5">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-11" />
            ))}
          </div>
        ) : !logs.data?.length ? (
          <Empty icon={<ScrollText className="size-6" />} title="No events yet" description="Opening a candidate profile or recording is logged here." />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>When</Th>
                <Th>Who</Th>
                <Th>Action</Th>
                <Th>Resource</Th>
                <Th>Details</Th>
              </tr>
            </thead>
            <tbody>
              {logs.data.map((l) => {
                const u = actor(l.actorId)
                return (
                  <tr key={l.id}>
                    <Td>
                      <div className="text-xs text-white/80">{relTime(l.createdAt)}</div>
                      <div className="text-[11px] text-white/35">{dateTime(l.createdAt)}</div>
                    </Td>
                    <Td>
                      {u ? (
                        <div className="flex items-center gap-2">
                          <Avatar text={initials(u)} className="size-7 rounded-lg text-[10px]" />
                          <span className="text-sm">{fullName(u)}</span>
                        </div>
                      ) : (
                        <span className="text-xs text-white/40">System</span>
                      )}
                    </Td>
                    <Td>
                      <Badge tone={ACTION_TONE[l.action] ?? 'neutral'}>{l.action.toLowerCase()}</Badge>
                    </Td>
                    <Td>
                      {l.resourceType === 'candidate' ? (
                        <Link to={`/candidates/${l.resourceId}`} className="text-sm text-white/80 hover:underline">
                          candidate · <span className="font-mono text-xs">{l.resourceId.slice(-8)}</span>
                        </Link>
                      ) : l.resourceType === 'media' ? (
                        <Link to={`/interviews/${l.resourceId}`} className="text-sm text-white/80 hover:underline">
                          recording · <span className="font-mono text-xs">{l.resourceId.slice(-8)}</span>
                        </Link>
                      ) : (
                        <span className="text-sm text-white/80">
                          {l.resourceType} · <span className="font-mono text-xs">{l.resourceId.slice(-8)}</span>
                        </span>
                      )}
                    </Td>
                    <Td className="max-w-[260px] truncate font-mono text-[11px] text-white/40">
                      {Object.keys(l.metadata ?? {}).length ? JSON.stringify(l.metadata) : (l.ipAddress ?? '—')}
                    </Td>
                  </tr>
                )
              })}
            </tbody>
          </Table>
        )}
      </Card>
    </>
  )
}
