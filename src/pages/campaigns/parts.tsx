import { Badge, type Tone } from '../../components/ui'
import {
  CALL_STATUS_LABEL,
  RECOMMENDATION_LABEL,
  type Recommendation,
  type ScreeningCallStatus,
  type ScreeningCampaignStatus,
} from '../../lib/screening'

const CALL_TONE: Record<ScreeningCallStatus, Tone> = {
  QUEUED: 'neutral',
  DIALING: 'amber',
  IN_PROGRESS: 'brand',
  COMPLETED: 'green',
  NO_ANSWER: 'amber',
  BUSY: 'amber',
  FAILED: 'red',
  CANCELLED: 'neutral',
}

export function CallStatusBadge({ status }: { status: ScreeningCallStatus }) {
  const live = status === 'DIALING' || status === 'IN_PROGRESS'
  return (
    <Badge tone={CALL_TONE[status]} dot={live}>
      {CALL_STATUS_LABEL[status]}
    </Badge>
  )
}

const CAMPAIGN_TONE: Record<ScreeningCampaignStatus, Tone> = {
  DRAFT: 'neutral',
  RUNNING: 'brand',
  PAUSED: 'amber',
  COMPLETED: 'green',
  CANCELLED: 'neutral',
}

export function CampaignStatusBadge({ status }: { status: ScreeningCampaignStatus }) {
  return (
    <Badge tone={CAMPAIGN_TONE[status]} dot={status === 'RUNNING'}>
      {status.charAt(0) + status.slice(1).toLowerCase()}
    </Badge>
  )
}

const REC_TONE: Record<Recommendation, Tone> = {
  proceed: 'green',
  maybe: 'amber',
  not_suitable: 'red',
  incomplete: 'neutral',
}

export function RecommendationBadge({ value }: { value: Recommendation | null | undefined }) {
  if (!value) return <span className="text-white/30">—</span>
  return <Badge tone={REC_TONE[value]}>{RECOMMENDATION_LABEL[value]}</Badge>
}

/** Thin progress bar: completed / total. */
export function CampaignProgress({ done, total }: { done: number; total: number }) {
  const pct = total ? Math.round((done / total) * 100) : 0
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full bg-white transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
      <span className="font-mono text-[11px] text-white/50 tabular-nums">
        {done}/{total}
      </span>
    </div>
  )
}
