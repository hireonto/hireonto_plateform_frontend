import { Layers } from 'lucide-react'
import { BrandIcon, type BrandIconName } from './brand'
import { Link } from 'react-router-dom'
import { Badge, Card, CardHeader } from './ui'

const ITEMS: { icon: BrandIconName; title: string; text: string; to: string; hint?: string }[] = [
  {
    icon: 'ai-job-description',
    title: 'Jobs & AI screening',
    text: 'Create roles, upload resumes, get fit scores. Auto-shortlist from your threshold.',
    to: '/jobs',
  },
  {
    icon: 'candidate-sourcing',
    title: 'Sourcing agent',
    text: 'Ingest from Naukri/LinkedIn (or paste). ATS rules and dedupe per job.',
    to: '/jobs',
    hint: 'Recruitment tab',
  },
  {
    icon: 'ai-voice-interview',
    title: 'Tovia interviews',
    text: 'Voice or chat async interviews with proctoring and evaluation reports.',
    to: '/interviews',
  },
  {
    icon: 'automated-followups',
    title: 'Call to schedule',
    text: 'PSTN bot calls shortlisted candidates and books calendar slots.',
    to: '/jobs',
    hint: 'Pipeline bulk action',
  },
  {
    icon: 'ats-pipeline',
    title: 'Multi-round',
    text: 'L1 AI → human L2 → director/coding. Auto-advance after AI completes.',
    to: '/jobs',
    hint: 'Recruitment tab',
  },
  {
    icon: 'interview-scheduling',
    title: 'Integrations',
    text: 'Connect Google Calendar, Microsoft Teams, and Twilio in Settings.',
    to: '/settings',
  },
]

/** In-app overview for new users and demos. */
export function PlatformGuide() {
  return (
    <Card className="mt-4">
      <CardHeader
        title="Platform guide"
        subtitle="Everything HireOnto offers — quick links to each area"
        icon={<Layers className="size-4" />}
      />
      <div className="grid gap-3 px-5 pb-5 sm:grid-cols-2 lg:grid-cols-3">
        {ITEMS.map(({ icon, title, text, to, hint }) => (
          <Link
            key={title}
            to={to}
            className="group rounded-xl border border-white/10 bg-white/[0.02] p-4 transition-colors hover:border-white/20 hover:bg-white/[0.05]"
          >
            <BrandIcon name={icon} className="size-5 opacity-80 transition-opacity group-hover:opacity-100" />
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-white">{title}</span>
              {hint && <Badge>{hint}</Badge>}
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-white/45">{text}</p>
          </Link>
        ))}
      </div>
      <div className="border-t border-white/10 px-5 py-3 text-center text-xs text-white/40">
        Share the full product overview with clients:{' '}
        <Link to="/welcome" className="text-white/70 underline hover:text-white">
          HireOnto product page →
        </Link>
      </div>
    </Card>
  )
}
