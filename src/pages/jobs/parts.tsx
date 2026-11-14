import { useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, Clock, Code2, FileText, FileUp, ListChecks, ShieldCheck, Trash2, UploadCloud, XCircle } from 'lucide-react'
import { useRef, useState, type DragEvent } from 'react'
import { toast } from 'sonner'
import { Badge, Button, Card, Input, Range, Toggle, cn } from '../../components/ui'
import { api, errMsg, putToPresigned } from '../../lib/api'
import { guessName } from '../../lib/format'
import { qk } from '../../lib/queries'
import type { PresignedUpload } from '../../lib/types'

// ---------- Interview designer ----------

export interface InterviewDesign {
  durationMinutes: number
  windowHours: number
  questionCount: number
  codingEnabled: boolean
  proctoringEnabled: boolean
}

export const DEFAULT_DESIGN: InterviewDesign = {
  durationMinutes: 45,
  windowHours: 72,
  questionCount: 5,
  codingEnabled: false,
  proctoringEnabled: true,
}

export function InterviewDesigner({ value, onChange }: { value: InterviewDesign; onChange: (v: InterviewDesign) => void }) {
  const set = <K extends keyof InterviewDesign>(k: K, v: InterviewDesign[K]) => onChange({ ...value, [k]: v })
  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
      <div className="space-y-6">
        <Range
          label="Interview duration"
          min={10}
          max={120}
          step={5}
          value={value.durationMinutes}
          onChange={(v) => set('durationMinutes', v)}
          format={(v) => `${v} min`}
        />
        <Range label="Questions" min={1} max={6} value={value.questionCount} onChange={(v) => set('questionCount', v)} format={(v) => `${v} questions`} />
        <Range
          label="Window to complete"
          min={12}
          max={336}
          step={12}
          value={value.windowHours}
          onChange={(v) => set('windowHours', v)}
          format={(v) => (v >= 48 ? `${Math.round(v / 24)} days` : `${v} hours`)}
        />
        <div className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <Toggle
            checked={value.codingEnabled}
            onChange={(v) => set('codingEnabled', v)}
            label="Coding round"
            description="Last question becomes a live coding task run against hidden tests."
          />
          <div className="h-px bg-white/10" />
          <Toggle
            checked={value.proctoringEnabled}
            onChange={(v) => set('proctoringEnabled', v)}
            label="AI proctoring"
            description="Tab switches count as strikes — 3 strikes ends the interview."
          />
        </div>
      </div>
      <InterviewPreviewCard design={value} />
    </div>
  )
}

function InterviewPreviewCard({ design }: { design: InterviewDesign }) {
  const rows = [
    { icon: Clock, label: `${design.durationMinutes} minute session` },
    { icon: ListChecks, label: `${design.questionCount} adaptive questions + AI follow-ups` },
    ...(design.codingEnabled ? [{ icon: Code2, label: 'Final coding challenge' }] : []),
    ...(design.proctoringEnabled ? [{ icon: ShieldCheck, label: 'Camera + tab-switch proctoring' }] : []),
  ]
  return (
    <Card className="h-fit p-5">
      <div className="text-[10px] font-semibold tracking-[0.14em] text-white/40 uppercase">Candidate sees</div>
      <div className="mt-3 rounded-xl border border-white/10 bg-black/20 p-4">
        <div className="text-sm font-semibold text-white">Your AI interview</div>
        <div className="mt-0.5 text-xs text-white/45">
          Complete within {design.windowHours >= 48 ? `${Math.round(design.windowHours / 24)} days` : `${design.windowHours} hours`}
        </div>
        <ul className="mt-4 space-y-2.5">
          {rows.map(({ icon: Icon, label }) => (
            <li key={label} className="flex items-center gap-2.5 text-xs text-white/75">
              <Icon className="size-4 text-brand" /> {label}
            </li>
          ))}
        </ul>
        <div className="brand-gradient mt-5 rounded-lg py-2 text-center text-xs font-medium text-white">Start interview</div>
      </div>
    </Card>
  )
}

// ---------- Resume uploader ----------

interface PendingFile {
  file: File
  firstName: string
  lastName: string
  email: string
  progress: number
  state: 'idle' | 'uploading' | 'done' | 'error'
  error?: string
}

const ACCEPT = '.pdf,.doc,.docx,.txt,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain'

export function DropZone({
  onFiles,
  multiple = true,
  accept = ACCEPT,
  title,
  hint,
}: {
  onFiles: (files: File[]) => void
  multiple?: boolean
  accept?: string
  title: string
  hint?: string
}) {
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setOver(false)
    const files = Array.from(e.dataTransfer.files)
    if (files.length) onFiles(multiple ? files : files.slice(0, 1))
  }
  return (
    <button
      type="button"
      onClick={() => input.current?.click()}
      onDragOver={(e) => {
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={onDrop}
      className={cn(
        'flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors',
        over ? 'border-brand bg-brand/10' : 'border-white/15 bg-white/[0.02] hover:border-white/30 hover:bg-white/[0.04]',
      )}
    >
      <div className="brand-gradient grid size-12 place-items-center rounded-2xl text-white shadow-[0_8px_24px_-8px_var(--brand)]">
        <UploadCloud className="size-6" />
      </div>
      <div className="mt-4 text-sm font-semibold text-white">{title}</div>
      <div className="mt-1 text-xs text-white/45">{hint ?? 'Drag & drop or click to browse'}</div>
      <input
        ref={input}
        type="file"
        hidden
        multiple={multiple}
        accept={accept}
        onChange={(e) => {
          const files = Array.from(e.target.files ?? [])
          if (files.length) onFiles(files)
          e.target.value = ''
        }}
      />
    </button>
  )
}

export function ResumeUploader({ jobId, onDone }: { jobId: string; onDone?: () => void }) {
  const qc = useQueryClient()
  const [files, setFiles] = useState<PendingFile[]>([])
  const [busy, setBusy] = useState(false)

  const add = (incoming: File[]) =>
    setFiles((cur) => [...cur, ...incoming.map((file) => ({ file, ...guessName(file.name), email: '', progress: 0, state: 'idle' as const }))].slice(0, 50))
  const patch = (i: number, p: Partial<PendingFile>) => setFiles((cur) => cur.map((f, j) => (j === i ? { ...f, ...p } : f)))

  async function upload() {
    setBusy(true)
    try {
      const { uploads } = await api<{ uploads: Array<PresignedUpload & { resumeId: string; candidateId: string }> }>(`/jobs/${jobId}/candidates/bulk/presign`, {
        body: {
          files: files.map((f) => ({
            fileName: f.file.name,
            contentType: f.file.type || 'application/pdf',
            ...(f.email.trim() && { email: f.email.trim() }),
            ...(f.firstName.trim() && { firstName: f.firstName.trim() }),
            ...(f.lastName.trim() && { lastName: f.lastName.trim() }),
          })),
        },
      })
      const uploaded: string[] = []
      await Promise.all(
        uploads.map(async (u, i) => {
          patch(i, { state: 'uploading' })
          try {
            await putToPresigned(u.url, files[i].file, (p) => patch(i, { progress: p }))
            patch(i, { state: 'done', progress: 100 })
            uploaded.push(u.resumeId)
          } catch (e) {
            patch(i, { state: 'error', error: errMsg(e) })
          }
        }),
      )
      if (uploaded.length) {
        const { enqueued } = await api<{ enqueued: string[] }>(`/jobs/${jobId}/candidates/bulk/confirm`, { body: { resumeIds: uploaded } })
        toast.success(`${enqueued.length} resume${enqueued.length === 1 ? '' : 's'} queued for AI parsing`)
      }
      if (uploaded.length < uploads.length) toast.error(`${uploads.length - uploaded.length} file(s) failed to upload to storage`)
      qc.invalidateQueries({ queryKey: qk.jobCandidates(jobId) })
      qc.invalidateQueries({ queryKey: ['analytics'] })
      if (uploaded.length === uploads.length) {
        setFiles([])
        onDone?.()
      }
    } catch (e) {
      toast.error(errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  const missingEmail = files.filter((f) => !f.email.trim()).length

  return (
    <div className="space-y-4">
      <DropZone onFiles={add} title="Drop resumes here" hint="PDF, DOC, DOCX or TXT · up to 50 at a time" />
      {files.length > 0 && (
        <>
          <div className="space-y-2">
            {files.map((f, i) => (
              <div key={`${f.file.name}-${i}`} className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <div className="flex items-center gap-3">
                  <FileText className="size-4 shrink-0 text-white/45" />
                  <div className="min-w-0 flex-1 truncate text-sm text-white">{f.file.name}</div>
                  <span className="text-xs text-white/35">{(f.file.size / 1024).toFixed(0)} KB</span>
                  {f.state === 'done' && <CheckCircle2 className="size-4 text-emerald-400" />}
                  {f.state === 'error' && (
                    <span title={f.error}>
                      <XCircle className="size-4 text-rose-400" />
                    </span>
                  )}
                  {f.state === 'idle' && !busy && (
                    <button
                      onClick={() => setFiles((cur) => cur.filter((_, j) => j !== i))}
                      className="text-white/35 hover:text-rose-300"
                      aria-label="Remove file"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  )}
                </div>
                {f.state === 'uploading' && (
                  <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
                    <div className="brand-gradient h-full transition-all" style={{ width: `${f.progress}%` }} />
                  </div>
                )}
                {f.state === 'error' && <div className="mt-1.5 text-xs text-rose-300">{f.error}</div>}
                {f.state === 'idle' && (
                  <div className="mt-2.5 grid gap-2 sm:grid-cols-3">
                    <Input className="h-8 text-xs" placeholder="First name" value={f.firstName} onChange={(e) => patch(i, { firstName: e.target.value })} />
                    <Input className="h-8 text-xs" placeholder="Last name" value={f.lastName} onChange={(e) => patch(i, { lastName: e.target.value })} />
                    <Input
                      className="h-8 text-xs"
                      type="email"
                      placeholder="Email (needed for invites)"
                      value={f.email}
                      onChange={(e) => patch(i, { email: e.target.value })}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
          {missingEmail > 0 && (
            <div className="rounded-xl border border-amber-400/20 bg-amber-400/[0.07] px-3.5 py-2.5 text-xs text-amber-200">
              {missingEmail} candidate{missingEmail === 1 ? ' has' : 's have'} no email — they'll be scored, but can't receive interview invites.
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setFiles([])} disabled={busy}>
              Clear
            </Button>
            <Button variant="primary" onClick={upload} loading={busy} icon={<FileUp className="size-4" />}>
              Upload {files.length} resume{files.length === 1 ? '' : 's'}
            </Button>
          </div>
        </>
      )}
    </div>
  )
}

// ---------- Single document upload (JD / question bank) ----------

export function DocumentUpload({
  endpoint,
  title,
  hint,
  onUploaded,
  current,
}: {
  endpoint: string
  title: string
  hint: string
  onUploaded?: () => void
  current?: string | null
}) {
  const [state, setState] = useState<{ name: string; progress: number; error?: string } | null>(null)

  async function handle(files: File[]) {
    const file = files[0]
    setState({ name: file.name, progress: 0 })
    try {
      const presigned = await api<PresignedUpload>(endpoint, { body: { fileName: file.name, contentType: file.type || 'application/pdf' } })
      await putToPresigned(presigned.url, file, (p) => setState({ name: file.name, progress: p }))
      toast.success(`${file.name} uploaded`)
      setState(null)
      onUploaded?.()
    } catch (e) {
      setState({ name: file.name, progress: 0, error: errMsg(e) })
    }
  }

  return (
    <div className="space-y-3">
      {current && (
        <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5">
          <FileText className="size-4 text-brand" />
          <span className="min-w-0 flex-1 truncate text-sm text-white">{current.split('/').pop()}</span>
          <Badge tone="green">Uploaded</Badge>
        </div>
      )}
      <DropZone onFiles={handle} multiple={false} title={title} hint={hint} />
      {state && (
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-sm">
          <div className="flex justify-between text-white/80">
            <span className="truncate">{state.name}</span>
            {!state.error && <span className="text-white/45">{state.progress}%</span>}
          </div>
          {state.error ? (
            <div className="mt-1 text-xs text-rose-300">{state.error}</div>
          ) : (
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
              <div className="brand-gradient h-full transition-all" style={{ width: `${state.progress}%` }} />
            </div>
          )}
        </div>
      )}
    </div>
  )
}
