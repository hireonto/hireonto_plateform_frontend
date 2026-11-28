import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowDown, ArrowUp, FileSpreadsheet, Phone, Plus, Rocket, Save, Trash2, Upload, X } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { Badge, Button, Card, CardHeader, Checkbox, Field, Input, PageHeader, Select, Tabs, Textarea, Toggle, cn } from '../../components/ui'
import { api, errMsg } from '../../lib/api'
import { fullName } from '../../lib/format'
import { useJobCandidates, useJobs } from '../../lib/queries'
import {
  DEFAULT_CLOSING,
  DEFAULT_GREETING,
  LANGUAGES,
  PRESET_QUESTIONS,
  csvToContacts,
  sk,
  type ContactRow,
  type ScreeningLanguage,
  type ScreeningQuestion,
} from '../../lib/screening'

interface CreateResult {
  id: string
  added: number
  skipped: Array<{ name?: string | null; phone?: string | null; reason: string }>
}


type Audience = 'pipeline' | 'csv'

export default function CampaignNew() {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [params] = useSearchParams()
  const jobs = useJobs()

  const [name, setName] = useState('')
  const [jobId, setJobId] = useState(params.get('jobId') ?? '')
  const [language, setLanguage] = useState<ScreeningLanguage>('en-IN')
  const [greeting, setGreeting] = useState(DEFAULT_GREETING)
  const [closing, setClosing] = useState(DEFAULT_CLOSING)
  const [questions, setQuestions] = useState<ScreeningQuestion[]>(
    PRESET_QUESTIONS.filter((q) => q.default).map(({ key, label, prompt }) => ({ key, label, prompt })),
  )
  const [audience, setAudience] = useState<Audience>(params.get('jobId') ? 'pipeline' : 'csv')
  const [selected, setSelected] = useState<Set<string>>(new Set((params.get('cj') ?? '').split(',').filter(Boolean)))
  const [onlyShortlisted, setOnlyShortlisted] = useState(true)
  const [contacts, setContacts] = useState<ContactRow[]>([])
  const [csvInfo, setCsvInfo] = useState<{ file: string; invalid: number } | null>(null)
  const [countryCode, setCountryCode] = useState('+91')
  const [autoOnShortlist, setAutoOnShortlist] = useState(false)
  const [maxConcurrent, setMaxConcurrent] = useState(2)

  const job = jobs.data?.find((j) => j.id === jobId)
  const pipeline = useJobCandidates(jobId, { poll: false })
  const candidates = useMemo(
    () => (jobId ? (pipeline.data ?? []).filter((c) => !onlyShortlisted || c.status === 'SHORTLISTED') : []),
    [jobId, pipeline.data, onlyShortlisted],
  )

  const pipelineIds = jobId ? [...selected].filter((id) => pipeline.data?.some((c) => c.id === id)) : []
  const totalContacts = pipelineIds.length + contacts.length

  const create = useMutation({
    mutationFn: (launch: boolean) =>
      api<CreateResult>('/screening/campaigns', {
        body: {
          name: name.trim() || `${job?.title ?? 'Screening'} — ${new Date().toLocaleDateString()}`,
          jobId: jobId || undefined,
          language,
          greeting,
          closing,
          questions,
          candidateJobIds: pipelineIds.length ? pipelineIds : undefined,
          contacts: contacts.length ? contacts : undefined,
          autoOnShortlist: jobId ? autoOnShortlist : false,
          maxConcurrent,
          defaultCountryCode: countryCode,
          launch,
        },
      }),
    onSuccess: (r, launch) => {
      qc.invalidateQueries({ queryKey: sk.campaigns })
      if (r.skipped.length) toast.warning(`${r.skipped.length} number(s) skipped — duplicate or invalid`)
      toast.success(launch ? `Calling ${r.added} candidate(s)…` : `Draft saved with ${r.added} contact(s)`)
      navigate(`/campaigns/${r.id}`)
    },
    onError: (e) => toast.error(errMsg(e)),
  })

  // ----- questions -----
  const updateQ = (i: number, patch: Partial<ScreeningQuestion>) => setQuestions((qs) => qs.map((q, j) => (j === i ? { ...q, ...patch } : q)))
  const move = (i: number, d: -1 | 1) =>
    setQuestions((qs) => {
      const next = [...qs]
      const j = i + d
      if (j < 0 || j >= next.length) return qs
      ;[next[i], next[j]] = [next[j], next[i]]
      return next
    })
  const togglePreset = (key: string) =>
    setQuestions((qs) => {
      if (qs.some((q) => q.key === key)) return qs.filter((q) => q.key !== key)
      const p = PRESET_QUESTIONS.find((q) => q.key === key)!
      return [...qs, { key: p.key, label: p.label, prompt: p.prompt }]
    })
  const addCustom = () =>
    setQuestions((qs) => {
      let n = 1
      while (qs.some((q) => q.key === `custom_${n}`)) n++
      return [...qs, { key: `custom_${n}`, label: `Custom question ${n}`, prompt: '' }]
    })

  // ----- csv -----
  const fileRef = useRef<HTMLInputElement>(null)
  const onFile = async (file: File | undefined) => {
    if (!file) return
    const text = await file.text()
    const { contacts: rows, invalid } = csvToContacts(text)
    if (!rows.length) {
      toast.error('No phone numbers found in this file. Use columns: name, phone, email.')
      return
    }
    setContacts(rows)
    setCsvInfo({ file: file.name, invalid })
    toast.success(`${rows.length} contact(s) loaded from ${file.name}`)
  }

  const questionsValid = questions.length > 0 && questions.every((q) => q.label.trim() && q.prompt.trim().length >= 3)
  const canSubmit = questionsValid && (totalContacts > 0 || (jobId && autoOnShortlist))

  const allChecked = candidates.length > 0 && candidates.every((c) => selected.has(c.id))
  const someChecked = candidates.some((c) => selected.has(c.id))

  return (
    <>
      <PageHeader
        eyebrow="AI phone screening"
        title="New call campaign"
        subtitle="The AI agent greets the candidate, asks each question, follows up on vague answers, and records + transcribes the call."
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          {/* ---------- basics ---------- */}
          <Card>
            <CardHeader title="1 · Basics" subtitle="Link a job so the AI knows the role and can call its shortlisted candidates." />
            <div className="grid gap-4 px-5 pb-5 sm:grid-cols-2">
              <Field label="Campaign name" className="sm:col-span-2">
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={`${job?.title ?? 'Backend Engineer'} — first screening`} />
              </Field>
              <Field label="Job" hint="Optional for CSV-only campaigns">
                <Select
                  value={jobId}
                  onChange={(e) => {
                    setJobId(e.target.value)
                    setSelected(new Set())
                  }}
                >
                  <option value="">No job</option>
                  {jobs.data?.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.title}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Call language">
                <Select value={language} onChange={(e) => setLanguage(e.target.value as ScreeningLanguage)}>
                  {LANGUAGES.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.label}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
          </Card>

          {/* ---------- script ---------- */}
          <Card>
            <CardHeader title="2 · What the AI asks" subtitle="Pick presets, edit the wording, or add your own. Asked in this order." />
            <div className="space-y-5 px-5 pb-5">
              <Field label="Greeting" hint="Placeholders: {name}, {company}, {job}. Keep the recording notice.">
                <Textarea rows={3} value={greeting} onChange={(e) => setGreeting(e.target.value)} />
              </Field>

              <div>
                <div className="mb-2 text-xs font-medium text-white/70">Presets</div>
                <div className="flex flex-wrap gap-2">
                  {PRESET_QUESTIONS.map((p) => {
                    const on = questions.some((q) => q.key === p.key)
                    return (
                      <button
                        key={p.key}
                        type="button"
                        onClick={() => togglePreset(p.key)}
                        className={cn(
                          'rounded-md border px-2.5 py-1 text-xs transition-colors',
                          on ? 'border-white bg-white text-black' : 'border-white/20 text-white/60 hover:border-white/40 hover:text-white',
                        )}
                      >
                        {on ? '✓ ' : '+ '}
                        {p.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              <ol className="space-y-3">
                {questions.map((q, i) => (
                  <li key={q.key} className="rounded-lg border border-white/10 bg-white/[0.02] p-3">
                    <div className="flex items-center gap-2">
                      <span className="grid size-6 shrink-0 place-items-center rounded-md bg-white/10 font-mono text-[11px] text-white/70">{i + 1}</span>
                      <Input value={q.label} onChange={(e) => updateQ(i, { label: e.target.value })} className="h-8 flex-1 text-sm" aria-label="Question label" />
                      <Button size="icon" variant="ghost" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up">
                        <ArrowUp className="size-4" />
                      </Button>
                      <Button size="icon" variant="ghost" onClick={() => move(i, 1)} disabled={i === questions.length - 1} aria-label="Move down">
                        <ArrowDown className="size-4" />
                      </Button>
                      <Button size="icon" variant="ghost" onClick={() => setQuestions((qs) => qs.filter((_, j) => j !== i))} aria-label="Remove">
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                    <Textarea
                      rows={2}
                      className="mt-2"
                      value={q.prompt}
                      placeholder="What the AI should ask…"
                      onChange={(e) => updateQ(i, { prompt: e.target.value })}
                    />
                  </li>
                ))}
              </ol>
              <Button size="sm" icon={<Plus className="size-4" />} onClick={addCustom} disabled={questions.length >= 15}>
                Add custom question
              </Button>

              <Field label="Closing">
                <Textarea rows={2} value={closing} onChange={(e) => setClosing(e.target.value)} />
              </Field>
            </div>
          </Card>

          {/* ---------- audience ---------- */}
          <Card>
            <CardHeader
              title="3 · Who to call"
              subtitle="Pick shortlisted candidates from the job pipeline, upload a CSV of numbers, or both."
              action={
                <Tabs
                  value={audience}
                  onChange={setAudience}
                  tabs={[
                    { id: 'pipeline', label: 'From job', count: pipelineIds.length },
                    { id: 'csv', label: 'Upload CSV', count: contacts.length },
                  ]}
                />
              }
            />
            <div className="px-5 pb-5">
              {audience === 'pipeline' ? (
                !jobId ? (
                  <p className="rounded-lg border border-dashed border-white/15 p-6 text-center text-sm text-white/50">Select a job in step 1 to see its candidates.</p>
                ) : (
                  <>
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <label className="flex items-center gap-2 text-sm text-white/70">
                        <Checkbox
                          checked={allChecked}
                          indeterminate={!allChecked && someChecked}
                          onChange={(v) =>
                            setSelected((s) => {
                              const n = new Set(s)
                              candidates.forEach((c) => (v ? n.add(c.id) : n.delete(c.id)))
                              return n
                            })
                          }
                        />
                        Select all ({candidates.length})
                      </label>
                      <label className="flex items-center gap-2 text-xs text-white/50">
                        <Checkbox checked={onlyShortlisted} onChange={setOnlyShortlisted} /> Shortlisted only
                      </label>
                    </div>
                    <div className="max-h-80 divide-y divide-white/[0.06] overflow-y-auto rounded-lg border border-white/10">
                      {pipeline.isPending ? (
                        <div className="p-4 text-sm text-white/50">Loading candidates…</div>
                      ) : !candidates.length ? (
                        <div className="p-4 text-sm text-white/50">No {onlyShortlisted ? 'shortlisted ' : ''}candidates in this job yet.</div>
                      ) : (
                        candidates.map((c) => (
                          <label key={c.id} className="flex cursor-pointer items-center gap-3 px-3 py-2.5 hover:bg-white/[0.03]">
                            <Checkbox
                              checked={selected.has(c.id)}
                              onChange={(v) =>
                                setSelected((s) => {
                                  const n = new Set(s)
                                  if (v) n.add(c.id)
                                  else n.delete(c.id)
                                  return n
                                })
                              }
                            />
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-sm text-white">{fullName(c.candidate)}</div>
                              <div className="truncate text-xs text-white/40">{c.candidate.email}</div>
                            </div>
                            {c.candidate.phone ? (
                              <span className="font-mono text-xs text-white/60">{c.candidate.phone}</span>
                            ) : (
                              <Badge tone="amber">No phone</Badge>
                            )}
                          </label>
                        ))
                      )}
                    </div>
                  </>
                )
              ) : (
                <>
                  <input ref={fileRef} type="file" accept=".csv,text/csv,.txt" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault()
                      onFile(e.dataTransfer.files?.[0])
                    }}
                    onClick={() => fileRef.current?.click()}
                    className="flex cursor-pointer flex-col items-center gap-2 rounded-lg border border-dashed border-white/20 p-8 text-center transition-colors hover:border-white/40 hover:bg-white/[0.02]"
                  >
                    <Upload className="size-6 text-white/60" />
                    <div className="text-sm text-white">Drop a CSV here or click to upload</div>
                    <div className="text-xs text-white/45">
                      Columns: <span className="font-mono">name, phone, email</span> (header optional). Numbers without a country code get {countryCode}.
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <Field label="Default country code" className="w-40">
                      <Input value={countryCode} onChange={(e) => setCountryCode(e.target.value)} placeholder="+91" />
                    </Field>
                    {csvInfo && (
                      <div className="flex items-center gap-2 pt-5 text-sm text-white/70">
                        <FileSpreadsheet className="size-4" /> {csvInfo.file}: {contacts.length} contacts
                        {csvInfo.invalid > 0 && <Badge tone="amber">{csvInfo.invalid} rows without a number</Badge>}
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label="Clear CSV"
                          onClick={() => {
                            setContacts([])
                            setCsvInfo(null)
                            if (fileRef.current) fileRef.current.value = ''
                          }}
                        >
                          <X className="size-4" />
                        </Button>
                      </div>
                    )}
                  </div>
                  {contacts.length > 0 && (
                    <div className="mt-3 max-h-64 overflow-y-auto rounded-lg border border-white/10 text-sm">
                      <table className="w-full">
                        <tbody>
                          {contacts.slice(0, 100).map((c, i) => (
                            <tr key={i} className="border-b border-white/[0.06] last:border-0">
                              <td className="px-3 py-2 text-white/80">{c.name || '—'}</td>
                              <td className="px-3 py-2 font-mono text-xs text-white/70">{c.phone}</td>
                              <td className="px-3 py-2 text-xs text-white/50">{c.email}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {contacts.length > 100 && <div className="px-3 py-2 text-xs text-white/40">…and {contacts.length - 100} more</div>}
                    </div>
                  )}
                </>
              )}
            </div>
          </Card>
        </div>

        {/* ---------- summary / launch ---------- */}
        <div className="space-y-6 xl:sticky xl:top-6 xl:self-start">
          <Card>
            <CardHeader title="4 · Settings" />
            <div className="space-y-4 px-5 pb-5">
              <Toggle
                checked={autoOnShortlist && !!jobId}
                onChange={setAutoOnShortlist}
                disabled={!jobId}
                label="Auto-call new shortlists"
                description={jobId ? 'Anyone shortlisted for this job later gets their first screening call automatically.' : 'Select a job to enable.'}
              />
              <Field label="Parallel calls" hint="How many candidates are called at the same time.">
                <Select value={maxConcurrent} onChange={(e) => setMaxConcurrent(Number(e.target.value))}>
                  {[1, 2, 3, 5, 10].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
          </Card>

          <Card strong>
            <div className="space-y-3 p-5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-white/55">Questions</span>
                <span className="text-white tabular-nums">{questions.length}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-white/55">From job pipeline</span>
                <span className="text-white tabular-nums">{pipelineIds.length}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-white/55">From CSV</span>
                <span className="text-white tabular-nums">{contacts.length}</span>
              </div>
              <div className="flex items-center justify-between border-t border-white/10 pt-3 text-sm font-medium">
                <span className="text-white">Total to call</span>
                <span className="text-white tabular-nums">{totalContacts}</span>
              </div>
              {!questionsValid && <p className="text-xs text-white/50">Every question needs a label and prompt.</p>}
              <Button
                variant="primary"
                className="w-full"
                icon={<Rocket className="size-4" />}
                loading={create.isPending && create.variables === true}
                disabled={!canSubmit || create.isPending}
                onClick={() => create.mutate(true)}
              >
                Launch calls
              </Button>
              <Button
                className="w-full"
                icon={<Save className="size-4" />}
                loading={create.isPending && create.variables === false}
                disabled={!canSubmit || create.isPending}
                onClick={() => create.mutate(false)}
              >
                Save as draft
              </Button>
              <p className="flex items-start gap-2 text-xs text-white/40">
                <Phone className="mt-0.5 size-3.5 shrink-0" /> Calls are placed through Twilio from your configured number. Candidates hear that the call is recorded.
              </p>
            </div>
          </Card>
        </div>
      </div>
    </>
  )
}
