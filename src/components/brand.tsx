import { cn } from './ui'

export type BrandIconName =
  | 'ai-job-description'
  | 'candidate-sourcing'
  | 'resume-parsing'
  | 'resume-matching'
  | 'ai-screening'
  | 'ai-voice-interview'
  | 'ai-video-interview'
  | 'ai-evaluation-scoring'
  | 'ats-pipeline'
  | 'interview-scheduling'
  | 'candidate-selection'
  | 'offer-management'
  | 'onboarding'
  | 'recruitment-analytics'
  | 'ai-hiring-agent'
  | 'automated-followups'

/** HireOnto symbol only (brand kit 03). */
export function HireOntoMark({ className }: { className?: string }) {
  return <img src="/brand/symbol.svg" alt="HireOnto" className={cn('size-9 shrink-0', className)} />
}

/** HireOnto symbol + wordmark, styled for the portal's dark surfaces. */
export function HireOntoLogo({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <img src="/brand/symbol.svg" alt="" className="size-9 shrink-0" />
      <span className="text-lg font-bold tracking-[-0.03em] text-white">
        Hire<span className="bg-gradient-to-br from-[#60a5fa] via-[#a78bfa] to-[#c084fc] bg-clip-text text-transparent">Onto</span>
      </span>
    </div>
  )
}

/** Brand-kit feature icon from /public/brand/icons. */
export function BrandIcon({ name, className }: { name: BrandIconName; className?: string }) {
  return <img src={`/brand/icons/${name}.svg`} alt="" aria-hidden className={cn('size-5', className)} />
}
