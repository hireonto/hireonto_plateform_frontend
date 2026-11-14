import {
  ArrowRight,
  CheckCircle2,
  Workflow,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { BrandIcon, HireOntoLogo, type BrandIconName } from '../../components/brand'
import { Badge, Button, Card, Eyebrow } from '../../components/ui'

const PIPELINE = [
  { step: '01', title: 'Create job & rounds', text: 'Define role, L1 AI voice interview, human L2, director, coding — all in one job.' },
  { step: '02', title: 'Source & ingest', text: 'Upload resumes or run the sourcing agent (Naukri/LinkedIn). ATS score + dedupe built in.' },
  { step: '03', title: 'AI fit & shortlist', text: 'Parse, score against JD, auto-shortlist by threshold. Full explanation per candidate.' },
  { step: '04', title: 'Tovia AI interview', text: 'Voice or chat async interviews with LiveKit, proctoring, coding, knowledge-base questions.' },
  { step: '05', title: 'Schedule & calendar', text: 'Call-to-schedule (PSTN), Google Meet / Teams links, confirmation emails.' },
  { step: '06', title: 'Decide & notify', text: 'Select, hold, or reject — candidate emails + hiring-manager magic links.' },
]

const CAPABILITIES: { icon: BrandIconName; title: string; points: string[] }[] = [
  {
    icon: 'ai-screening',
    title: 'AI resume screening',
    points: ['Fit score 0–100 with rationale', 'Auto-shortlist rules', 'Bulk upload & async parsing'],
  },
  {
    icon: 'ai-voice-interview',
    title: 'Voice interviewer (Tovia)',
    points: ['Natural voice via LiveKit', 'Adaptive follow-ups', 'Chat fallback when voice off'],
  },
  {
    icon: 'ai-video-interview',
    title: 'Integrity & proctoring',
    points: ['Tab/focus events', 'Risk timeline', 'Strike policy & reports'],
  },
  {
    icon: 'candidate-sourcing',
    title: 'Sourcing agent',
    points: ['ATS-friendly filter', 'Duplicate detection', 'Plan-gated Naukri/LinkedIn intake'],
  },
  {
    icon: 'automated-followups',
    title: 'Outbound scheduling',
    points: ['Twilio PSTN bot', 'Custom agent prompt', 'Slot + calendar invite'],
  },
  {
    icon: 'ats-pipeline',
    title: 'Multi-round jobs',
    points: ['AI + human rounds', 'Round advance after L1', 'Meet embed for candidates'],
  },
  {
    icon: 'interview-scheduling',
    title: 'Calendar sync',
    points: ['Google Calendar + Meet', 'Microsoft Teams', 'OAuth in Settings'],
  },
  {
    icon: 'ai-evaluation-scoring',
    title: 'Evaluation & reviews',
    points: ['AI evaluation report', 'Guest reviewer links', 'Recruiter overrides'],
  },
]

const FAQ = [
  {
    q: 'Who is HireOnto for?',
    a: 'Recruiting teams and hiring managers who want one workspace from job posting through AI interviews, scheduling, and final decision — without juggling five tools.',
  },
  {
    q: 'Do candidates need to install anything?',
    a: 'No. They open a secure link in the browser for AI interviews or human round Meet/Teams links. Temp password or magic link login is supported.',
  },
  {
    q: 'Is voice interview required?',
    a: 'You configure per job. When LiveKit and the voice agent are enabled, Tovia runs a real-time voice interview; otherwise candidates use the text chat flow with the same evaluation pipeline.',
  },
  {
    q: 'How is data handled?',
    a: 'Tenant isolation, audit log, retention controls for recordings, and export/erasure from candidate profiles. Branding applies to candidate-facing pages and emails.',
  },
]

export default function LandingPage() {
  return (
    <div className="relative z-10 min-h-screen">
      <header className="sticky top-0 z-20 border-b border-white/10 bg-black/60 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-8">
          <Link to="/welcome" className="flex items-center gap-2.5">
            <HireOntoLogo />
          </Link>
          <nav className="hidden items-center gap-6 text-sm text-white/55 md:flex">
            <a href="#pipeline" className="hover:text-white">
              Pipeline
            </a>
            <a href="#capabilities" className="hover:text-white">
              Features
            </a>
            <a href="#faq" className="hover:text-white">
              FAQ
            </a>
          </nav>
          <div className="flex gap-2">
            <Link to="/login">
              <Button>Sign in</Button>
            </Link>
            <Link to="/login" className="hidden sm:block">
              <Button variant="primary" icon={<ArrowRight className="size-4" />}>
                Get started
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <section className="relative mx-auto max-w-6xl px-4 pt-16 pb-20 sm:px-8 sm:pt-24">
        <div className="rails pointer-events-none absolute inset-0 opacity-40" aria-hidden>
          <span />
          <span />
          <span />
          <span />
        </div>
        <div className="relative max-w-3xl">
          <Eyebrow>AI hiring studio</Eyebrow>
          <h1 className="title-reveal mt-4 text-[40px] leading-[1.02] font-semibold tracking-[-0.04em] text-white sm:text-[56px]">
            Everything your client needs to know —{' '}
            <span className="text-gradient">one hiring platform.</span>
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/55">
            HireOnto combines sourcing, AI interviews, proctoring, multi-round scheduling, and decision workflows. Show this page to stakeholders
            for a complete picture before they sign in.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link to="/login">
              <Button variant="primary" size="lg" icon={<ArrowRight className="size-4" />}>
                Open workspace
              </Button>
            </Link>
            <a href="#pipeline">
              <Button size="lg" icon={<Workflow className="size-4" />}>
                See end-to-end flow
              </Button>
            </a>
          </div>
          <div className="mt-14 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { label: 'Resume → fit score', value: '< 1 min' },
              { label: 'Interview modes', value: 'Voice + chat' },
              { label: 'Rounds per job', value: 'Multi' },
              { label: 'Calendar', value: 'Google + Teams' },
            ].map((s) => (
              <div key={s.label} className="glass rounded-2xl px-4 py-3">
                <div className="text-lg font-semibold text-white">{s.value}</div>
                <div className="text-xs text-white/45">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="section-rule mx-auto max-w-6xl opacity-60" />

      <section id="pipeline" className="mx-auto max-w-6xl px-4 py-20 sm:px-8">
        <Eyebrow>End-to-end pipeline</Eyebrow>
        <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">From job creation to hired — in six steps</h2>
        <p className="mt-3 max-w-2xl text-white/55">Each step maps to a screen in the product. Recruiters work in Jobs, Pipeline, Interviews, and Settings.</p>
        <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {PIPELINE.map((p, i) => (
            <Card
              key={p.step}
              className="group p-6 transition-transform duration-300 hover:-translate-y-1"
              style={{ animation: `rise .55s ${0.08 * i}s cubic-bezier(.2,.7,.2,1) both` }}
            >
              <div className="font-mono text-xs tracking-widest text-white/35">{p.step}</div>
              <h3 className="mt-3 text-lg font-semibold text-white">{p.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-white/50">{p.text}</p>
            </Card>
          ))}
        </div>
      </section>

      <section id="capabilities" className="border-y border-white/10 bg-white/[0.02] py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-8">
          <Eyebrow>Platform capabilities</Eyebrow>
          <h2 className="mt-3 text-3xl font-semibold text-white">Built for modern recruiting teams</h2>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CAPABILITIES.map(({ icon, title, points }) => (
              <div key={title} className="glass rounded-2xl p-5">
                <BrandIcon name={icon} className="size-6" />
                <h3 className="mt-4 text-sm font-semibold text-white">{title}</h3>
                <ul className="mt-3 space-y-1.5">
                  {points.map((pt) => (
                    <li key={pt} className="flex gap-2 text-xs text-white/50">
                      <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-white/40" />
                      {pt}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-8">
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <Eyebrow>For recruiters</Eyebrow>
            <h2 className="mt-3 text-2xl font-semibold text-white">One window for the whole team</h2>
            <ul className="mt-6 space-y-3 text-sm text-white/55">
              <li className="flex gap-2">
                <Badge>Admin</Badge> Branding, integrations, plan features, team seats
              </li>
              <li className="flex gap-2">
                <Badge>Recruiter</Badge> Jobs, pipeline, interviews, analytics
              </li>
              <li className="flex gap-2">
                <Badge>Interviewer</Badge> Read-only pipeline + interview review
              </li>
            </ul>
          </div>
          <div>
            <Eyebrow>For candidates</Eyebrow>
            <h2 className="mt-3 text-2xl font-semibold text-white">Professional candidate experience</h2>
            <ul className="mt-6 space-y-3 text-sm text-white/55">
              <li>Branded interview room with device checks before Tovia joins</li>
              <li>Email invites with deadline and secure login</li>
              <li>Human round links with embedded Meet where supported</li>
              <li>Decision page with outcome and next steps</li>
            </ul>
          </div>
        </div>
      </section>

      <section id="faq" className="mx-auto max-w-3xl px-4 pb-24 sm:px-8">
        <Eyebrow>FAQ</Eyebrow>
        <h2 className="mt-3 text-2xl font-semibold text-white">Common questions</h2>
        <div className="mt-8 space-y-4">
          {FAQ.map((f) => (
            <details key={f.q} className="glass group rounded-2xl px-5 py-4 open:bg-white/[0.04]">
              <summary className="cursor-pointer list-none text-sm font-medium text-white marker:content-none [&::-webkit-details-marker]:hidden">
                {f.q}
                <span className="float-right text-white/35 group-open:rotate-45 transition-transform">+</span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-white/50">{f.a}</p>
            </details>
          ))}
        </div>
        <Card strong className="mt-16 p-8 text-center">
          <h3 className="text-xl font-semibold text-white">Ready to run your pipeline?</h3>
          <p className="mt-2 text-sm text-white/50">Sign in with your work email or ask your admin for an invite.</p>
          <Link to="/login" className="mt-6 inline-block">
            <Button variant="primary" size="lg" icon={<ArrowRight className="size-4" />}>
              Sign in to HireOnto
            </Button>
          </Link>
        </Card>
      </section>

      <footer className="border-t border-white/10 py-8 text-center text-xs text-white/35">
        © {new Date().getFullYear()} HireOnto · AI hiring studio
      </footer>
    </div>
  )
}
