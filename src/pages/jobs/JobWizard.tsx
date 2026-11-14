import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight, Check, FileText, Sparkles, Users, Wand2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Button, Card, Field, Input, PageHeader, Range, Textarea, cn } from '../../components/ui'
import { api, errMsg } from '../../lib/api'
import { qk } from '../../lib/queries'
import type { Job } from '../../lib/types'
import { DEFAULT_DESIGN, DocumentUpload, InterviewDesigner, ResumeUploader, type InterviewDesign } from './parts'

const STEPS = [
  { title: 'Role basics', icon: FileText },
  { title: 'Design interview', icon: Wand2 },
  { title: 'Knowledge', icon: Sparkles },
  { title: 'Add candidates', icon: Users },
]

export default function JobWizard() {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [step, setStep] = useState(0)
  const [saving, setSaving] = useState(false)
  const [job, setJob] = useState<Job | null>(null)

  const [title, setTitle] = useState('')
  const [location, setLocation] = useState('')
  const [description, setDescription] = useState('')
  const [threshold, setThreshold] = useState(0.7)
  const [design, setDesign] = useState<InterviewDesign>(DEFAULT_DESIGN)

  async function saveAndContinue() {
    setSaving(true)
    try {
      if (step === 0) {
        const body = {
          title: title.trim(),
          location: location.trim() || undefined,
          description: description.trim() || undefined,
          autoShortlistThreshold: threshold,
        }
        const saved = job ? await api<Job>(`/jobs/${job.id}`, { method: 'PATCH', body }) : await api<Job>('/jobs', { body })
        setJob(saved)
      }
      if (step === 1 && job) {
        await api(`/jobs/${job.id}/interview-config`, { method: 'PATCH', body: design })
      }
      qc.invalidateQueries({ queryKey: qk.jobs })
      setStep((s) => s + 1)
    } catch (e) {
      toast.error(errMsg(e))
    } finally {
      setSaving(false)
    }
  }

  const finish = () => {
    if (job) navigate(`/jobs/${job.id}`)
  }

  const canNext = step === 0 ? title.trim().length >= 2 : true

  return (
    <>
      <Link to="/jobs" className="mb-4 inline-flex items-center gap-1.5 text-sm text-white/50 hover:text-white">
        <ArrowLeft className="size-4" /> Jobs
      </Link>
      <PageHeader eyebrow="Job builder" title={job?.title || 'Create a new job'} subtitle="Four quick steps — you can change everything later." />

      <div className="grid gap-5 lg:grid-cols-[240px_1fr]">
        <Card className="h-fit p-3">
          <ol className="flex gap-1 overflow-x-auto lg:flex-col">
            {STEPS.map(({ title: t, icon: Icon }, i) => {
              const done = i < step
              const active = i === step
              return (
                <li key={t} className="shrink-0">
                  <button
                    disabled={i > step}
                    onClick={() => i < step && setStep(i)}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors',
                      active ? 'bg-white/[0.09] text-white' : done ? 'text-white/70 hover:bg-white/[0.04]' : 'text-white/35',
                    )}
                  >
                    <span
                      className={cn(
                        'grid size-7 shrink-0 place-items-center rounded-lg border text-xs',
                        done
                          ? 'border-transparent bg-emerald-400/15 text-emerald-300'
                          : active
                            ? 'brand-gradient border-transparent text-white'
                            : 'border-white/15',
                      )}
                    >
                      {done ? <Check className="size-3.5" /> : <Icon className="size-3.5" />}
                    </span>
                    <span className="font-medium whitespace-nowrap">{t}</span>
                  </button>
                </li>
              )
            })}
          </ol>
        </Card>

        <Card strong className="animate-in p-5 sm:p-7" key={step}>
          {step === 0 && (
            <div className="space-y-5">
              <StepTitle n={1} title="What role are you hiring for?" text="This becomes the job candidates are scored against." />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Job title *">
                  <Input autoFocus placeholder="e.g. Senior Backend Engineer" value={title} onChange={(e) => setTitle(e.target.value)} />
                </Field>
                <Field label="Location">
                  <Input placeholder="Remote · Bengaluru · Hybrid" value={location} onChange={(e) => setLocation(e.target.value)} />
                </Field>
              </div>
              <Field label="Job description" hint="The AI uses this to compute fit scores and generate questions.">
                <Textarea
                  rows={7}
                  placeholder="Responsibilities, must-have skills, nice-to-haves…"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </Field>
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <Range
                  label="Auto-shortlist threshold"
                  min={0}
                  max={1}
                  step={0.05}
                  value={threshold}
                  onChange={setThreshold}
                  format={(v) => `${Math.round(v * 100)}% fit`}
                />
                <p className="mt-2 text-xs text-white/45">Candidates scoring at or above this are shortlisted when you run auto-shortlist.</p>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-5">
              <StepTitle n={2} title="Design the AI interview" text="Tune the format; the preview shows what candidates will see." />
              <InterviewDesigner value={design} onChange={setDesign} />
            </div>
          )}

          {step === 2 && job && (
            <div className="space-y-5">
              <StepTitle n={3} title="Give the AI some context" text="Optional — upload a detailed JD and your own question bank." />
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <div className="mb-2 text-xs font-medium text-white/70">Job description file</div>
                  <DocumentUpload endpoint={`/jobs/${job.id}/jd/presign`} title="Upload JD" hint="PDF or DOCX" />
                </div>
                <div>
                  <div className="mb-2 text-xs font-medium text-white/70">Question bank</div>
                  <DocumentUpload endpoint={`/jobs/${job.id}/question-banks/presign`} title="Upload question bank" hint="PDF, DOCX or TXT" />
                </div>
              </div>
            </div>
          )}

          {step === 3 && job && (
            <div className="space-y-5">
              <StepTitle n={4} title="Add your first candidates" text="Upload resumes now or later from the job's pipeline." />
              <ResumeUploader jobId={job.id} onDone={finish} />
            </div>
          )}

          <div className="mt-8 flex items-center justify-between border-t border-white/10 pt-5">
            <Button variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0 || saving} icon={<ArrowLeft className="size-4" />}>
              Back
            </Button>
            {step < 2 && (
              <Button variant="primary" onClick={saveAndContinue} disabled={!canNext} loading={saving}>
                {step === 0 ? (job ? 'Save & continue' : 'Create job') : 'Save interview'} <ArrowRight className="size-4" />
              </Button>
            )}
            {step === 2 && (
              <Button variant="primary" onClick={() => setStep(3)}>
                Continue <ArrowRight className="size-4" />
              </Button>
            )}
            {step === 3 && (
              <Button onClick={finish}>
                Skip for now <ArrowRight className="size-4" />
              </Button>
            )}
          </div>
        </Card>
      </div>
    </>
  )
}

function StepTitle({ n, title, text }: { n: number; title: string; text: string }) {
  return (
    <div>
      <div className="text-xs font-medium text-brand">Step {n} of 4</div>
      <h2 className="mt-1 text-lg font-semibold text-white">{title}</h2>
      <p className="mt-0.5 text-sm text-white/50">{text}</p>
    </div>
  )
}
