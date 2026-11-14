import { useQuery } from '@tanstack/react-query'
import { Calendar, ExternalLink, Video } from 'lucide-react'
import { useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { BrandMark } from '../../components/Layout'
import { Badge, Button, Card, Skeleton } from '../../components/ui'
import { api, errMsg } from '../../lib/api'
import { applyBrand, dateTime } from '../../lib/format'

type MeetView = {
  scheduledAt: string
  meetUrl: string | null
  meetProvider: string
  jobTitle: string
  roundLabel: string
  company: {
    name: string
    logoUrl: string | null
    primaryColor: string | null
    secondaryColor: string | null
  }
}

export default function CandidateMeet() {
  const { accessToken = '' } = useParams()
  const q = useQuery({
    queryKey: ['candidate-meet', accessToken],
    queryFn: () => api<MeetView>(`/candidate/meet/${accessToken}`, { auth: 'none' }),
    enabled: !!accessToken,
  })

  useEffect(() => {
    const c = q.data?.company
    if (c) applyBrand(c.primaryColor, c.secondaryColor)
  }, [q.data])

  const m = q.data
  const embed =
    m?.meetUrl &&
    (m.meetUrl.includes('meet.google.com') || m.meetUrl.includes('teams.microsoft.com')) &&
    !m.meetUrl.includes('pending')

  return (
    <div className="relative z-10 min-h-screen p-4 sm:p-8">
      <header className="mb-6 flex items-center gap-3">
        <BrandMark name={m?.company.name ?? 'Interview'} logo={m?.company.logoUrl ?? null} />
        <div>
          <div className="text-sm font-semibold text-white">{m?.company.name ?? '…'}</div>
          <div className="text-xs text-white/45">{m?.jobTitle}</div>
        </div>
      </header>

      {q.isPending && <Skeleton className="h-96 rounded-2xl" />}
      {q.isError && <p className="text-red-300">{errMsg(q.error)}</p>}

      {m && (
        <div className="mx-auto max-w-4xl space-y-4">
          <Card className="p-5">
            <div className="flex flex-wrap items-center gap-3">
              <Badge tone="brand">{m.roundLabel}</Badge>
              <span className="flex items-center gap-1.5 text-sm text-white/60">
                <Calendar className="size-4" /> {dateTime(m.scheduledAt)}
              </span>
              <Badge>{m.meetProvider.replace(/_/g, ' ')}</Badge>
            </div>
            {m.meetUrl && (
              <div className="mt-4 flex flex-wrap gap-2">
                <a href={m.meetUrl} target="_blank" rel="noreferrer">
                  <Button variant="primary" icon={<ExternalLink className="size-4" />}>
                    Open meeting link
                  </Button>
                </a>
              </div>
            )}
          </Card>

          {embed && m.meetUrl ? (
            <Card className="overflow-hidden p-0">
              <div className="flex items-center gap-2 border-b border-white/10 px-4 py-2 text-xs text-white/50">
                <Video className="size-3.5" /> Embedded meeting (same window)
              </div>
              <iframe title="Meeting" src={m.meetUrl} className="h-[min(70vh,640px)] w-full bg-black" allow="camera; microphone; display-capture" />
            </Card>
          ) : (
            <Card className="p-5 text-sm text-white/55">
              Use the button above to join your {m.roundLabel} session. If the link does not open, contact your recruiter.
            </Card>
          )}
        </div>
      )}
    </div>
  )
}
