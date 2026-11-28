import { PhoneCall, Plus, Zap } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { Button, Card, Empty, PageHeader, Skeleton, Stat, StatGrid, Table, Td, Th } from '../../components/ui'
import { useAuth } from '../../lib/auth'
import { relTime } from '../../lib/format'
import { LANGUAGES, useCampaigns } from '../../lib/screening'
import { CampaignProgress, CampaignStatusBadge } from './parts'

export default function CampaignsList() {
  const { canEdit } = useAuth()
  const navigate = useNavigate()
  const campaigns = useCampaigns()
  const all = campaigns.data ?? []

  const sum = (k: 'total' | 'completed' | 'unreached' | 'active') => all.reduce((a, c) => a + c.stats[k], 0)

  return (
    <>
      <PageHeader
        eyebrow="AI phone screening"
        title="Call campaigns"
        subtitle="The AI calls shortlisted candidates and asks about CTC, notice period, experience, skills and their current role. Every call is recorded and transcribed."
        actions={
          canEdit && (
            <Button variant="primary" icon={<Plus className="size-4" />} onClick={() => navigate('/campaigns/new')}>
              New campaign
            </Button>
          )
        }
      />

      <StatGrid className="mb-6">
        <Stat label="Campaigns" value={all.length} icon={<PhoneCall className="size-4" />} />
        <Stat label="Calls placed" value={sum('total') - all.reduce((a, c) => a + c.stats.queued, 0)} />
        <Stat label="Completed" value={sum('completed')} hint={sum('active') ? `${sum('active')} live now` : undefined} />
        <Stat label="Not reached" value={sum('unreached')} />
      </StatGrid>

      <Card>
        {campaigns.isPending ? (
          <div className="space-y-2 p-5">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        ) : !all.length ? (
          <Empty
            icon={<PhoneCall className="size-6" />}
            title="No campaigns yet"
            description="Create a campaign, pick the questions and choose shortlisted candidates or upload a CSV of numbers."
            action={
              canEdit && (
                <Button variant="primary" icon={<Plus className="size-4" />} onClick={() => navigate('/campaigns/new')}>
                  New campaign
                </Button>
              )
            }
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Campaign</Th>
                <Th>Job</Th>
                <Th>Status</Th>
                <Th>Progress</Th>
                <Th>Completed</Th>
                <Th>Not reached</Th>
                <Th>Created</Th>
              </tr>
            </thead>
            <tbody>
              {all.map((c) => (
                <tr key={c.id} className="cursor-pointer transition-colors hover:bg-white/[0.03]" onClick={() => navigate(`/campaigns/${c.id}`)}>
                  <Td>
                    <Link to={`/campaigns/${c.id}`} className="font-medium text-white hover:underline" onClick={(e) => e.stopPropagation()}>
                      {c.name}
                    </Link>
                    <div className="mt-0.5 flex items-center gap-2 text-xs text-white/40">
                      {LANGUAGES.find((l) => l.id === c.language)?.label ?? c.language} · {c.questions.length} questions
                      {c.autoOnShortlist && (
                        <span className="inline-flex items-center gap-1 text-white/60">
                          <Zap className="size-3" /> auto on shortlist
                        </span>
                      )}
                    </div>
                  </Td>
                  <Td className="text-white/60">{c.job?.title ?? '—'}</Td>
                  <Td>
                    <CampaignStatusBadge status={c.status} />
                  </Td>
                  <Td>
                    <CampaignProgress done={c.stats.total - c.stats.queued - c.stats.active} total={c.stats.total} />
                  </Td>
                  <Td className="tabular-nums">{c.stats.completed}</Td>
                  <Td className="tabular-nums">{c.stats.unreached + c.stats.failed}</Td>
                  <Td className="text-white/50">{relTime(c.createdAt)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </>
  )
}
