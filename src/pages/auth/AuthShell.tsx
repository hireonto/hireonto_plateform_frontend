import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { BrandIcon, HireOntoLogo, type BrandIconName } from '../../components/brand'
import { Button, Card, Eyebrow } from '../../components/ui'

const FEATURES: { icon: BrandIconName; title: string; text: string }[] = [
  { icon: 'ai-screening', title: 'AI resume screening', text: 'Fit scores and explanations for every applicant, in seconds.' },
  { icon: 'candidate-sourcing', title: 'Sourcing agent', text: 'Naukri/LinkedIn intake with ATS score, dedupe, and plan gates.' },
  { icon: 'ai-voice-interview', title: 'Tovia voice interviews', text: 'LiveKit voice or chat — adaptive follow-ups and knowledge base.' },
  { icon: 'automated-followups', title: 'Call to schedule', text: 'PSTN bot + calendar invite for shortlisted candidates.' },
  { icon: 'ats-pipeline', title: 'Multi-round jobs', text: 'L1 AI, human L2, director, coding — one job, one pipeline.' },
  { icon: 'ai-video-interview', title: 'Proctoring & integrity', text: 'Tab strikes, timeline, risk score, termination policy.' },
  { icon: 'interview-scheduling', title: 'Google & Teams', text: 'OAuth calendar sync and Meet/Teams links in emails.' },
  { icon: 'candidate-selection', title: 'Decisions & reviews', text: 'Select/hold/reject emails, guest reviewers, magic links.' },
]

export function AuthShell({ title, subtitle, children }: { title: string; subtitle?: ReactNode; children: ReactNode }) {
  return (
    <div className="relative z-10 grid min-h-screen lg:grid-cols-[1.15fr_1fr]">
      <section className="relative hidden flex-col justify-between border-r border-white/10 px-14 py-12 lg:flex">
        <div className="rails" aria-hidden>
          <span />
          <span />
          <span />
          <span />
        </div>
        <div className="relative flex items-center gap-3">
          <HireOntoLogo />
        </div>
        <div className="relative max-w-2xl">
          <Eyebrow>AI hiring studio</Eyebrow>
          <h1 className="title-reveal text-[64px] leading-[0.98] font-semibold tracking-[-0.045em] text-white">
            Build your hiring
            <br />
            <span className="text-gradient">pipeline, your way.</span>
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-white/55">
            Create a job, drop in resumes, let AI shortlist and interview — then make the call with full context.
          </p>
          <div className="section-rule mt-12" />
          <Link to="/welcome" className="mb-6 inline-block">
            <Button variant="ghost" size="sm">
              Full product tour for clients →
            </Button>
          </Link>
          <div className="grid grid-cols-2">
            {FEATURES.map(({ icon, title: t, text }, i) => (
              <div
                key={t}
                className="group relative border-b border-dashed border-white/10 p-6 transition-colors odd:border-r hover:bg-white/[0.03]"
                style={{ animation: `rise .6s ${0.25 + i * 0.08}s cubic-bezier(.2,.7,.2,1) both` }}
              >
                <div className="font-mono text-[10px] tracking-[0.18em] text-white/35">0{i + 1}</div>
                <BrandIcon name={icon} className="mt-4 size-6 transition-transform duration-300 group-hover:-translate-y-0.5" />
                <div className="mt-3 text-sm font-semibold text-white">{t}</div>
                <div className="mt-1 text-xs leading-relaxed text-white/50">{text}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="relative flex items-center justify-between font-mono text-[11px] tracking-wider text-white/35">
          <span>© {new Date().getFullYear()} HireOnto</span>
          <span>v1 / monochrome</span>
        </div>
      </section>

      <section className="flex items-center justify-center p-4 sm:p-8">
        <Card strong className="animate-in w-full max-w-[420px] p-7 sm:p-9">
          <div className="mb-7 flex items-center gap-3 lg:hidden">
            <HireOntoLogo />
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-white">{title}</h2>
          {subtitle && <p className="mt-1.5 text-sm text-white/55">{subtitle}</p>}
          <div className="mt-7">{children}</div>
        </Card>
      </section>
    </div>
  )
}
