import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Briefcase, ChevronDown, Download, FileText, Mail, Phone, Plus, StickyNote, Tag, Trash2, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { CandidateStatusBadge } from '../components/status'
import { Avatar, Badge, Button, Card, CardHeader, Confirm, Empty, FitBar, Input, Skeleton, Textarea, cn } from '../components/ui'
import { api, errMsg } from '../lib/api'
import { useAuth } from '../lib/auth'
import { fullName, initials, relTime } from '../lib/format'
import { qk } from '../lib/queries'
import type { CandidateProfile as Profile } from '../lib/types'

export default function CandidateProfile() {
  const { candidateId = '' } = useParams()
  const { canEdit, isAdmin } = useAuth()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const profile = useQuery({ queryKey: qk.candidate(candidateId), queryFn: () => api<Profile>(`/candidates/${candidateId}`) })
  const [deleteOpen, setDeleteOpen] = useState(false)

  const exportData = useMutation({
    mutationFn: () => api<unknown>(`/privacy/candidates/${candidateId}/export`),
    onSuccess: (data) => {
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = `candidate-${candidateId}.json`
      a.click()
      URL.revokeObjectURL(a.href)
      toast.success('Export downloaded')
    },
    onError: (e) => toast.error(errMsg(e)),
  })

  const del = useMutation({
    mutationFn: () => api(`/privacy/candidates/${candidateId}`, { method: 'DELETE' }),
    onSuccess: () => {
      toast.success('Candidate data deleted')
      qc.invalidateQueries({ queryKey: ['jobs'] })
      navigate(-1)
    },
    onError: (e) => toast.error(errMsg(e)),
  })

  if (profile.isPending)
    return (
      <div className="space-y-4">
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    )
  if (!profile.data)
    return (
      <Card>
        <Empty title="Candidate not found" description={profile.error ? errMsg(profile.error) : undefined} />
      </Card>
    )

  const c = profile.data
  return (
    <>
      <button onClick={() => navigate(-1)} className="mb-4 inline-flex items-center gap-1.5 text-sm text-white/50 hover:text-white">
        <ArrowLeft className="size-4" /> Back
      </button>

      <Card className="relative mb-4 overflow-hidden p-6">
        <div className="brand-gradient pointer-events-none absolute inset-x-0 top-0 h-24 opacity-25" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-center gap-4">
            <Avatar text={initials(c)} className="size-16 rounded-2xl text-lg" />
            <div>
              <h1 className="text-2xl font-semibold text-white">{fullName(c)}</h1>
              <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-white/55">
                {c.email && (
                  <a href={`mailto:${c.email}`} className="flex items-center gap-1.5 hover:text-white">
                    <Mail className="size-3.5" /> {c.email}
                  </a>
                )}
                {c.phone && (
                  <span className="flex items-center gap-1.5">
                    <Phone className="size-3.5" /> {c.phone}
                  </span>
                )}
                <span>Added {relTime(c.createdAt)}</span>
              </div>
            </div>
          </div>
          {canEdit && (
            <div className="flex gap-2">
              <Button size="sm" icon={<Download className="size-3.5" />} loading={exportData.isPending} onClick={() => exportData.mutate()}>
                Export data
              </Button>
              {isAdmin && (
                <Button size="sm" variant="danger" icon={<Trash2 className="size-3.5" />} onClick={() => setDeleteOpen(true)}>
                  Delete
                </Button>
              )}
            </div>
          )}
        </div>
      </Card>

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-4">
          <Card>
            <CardHeader title="Applications" icon={<Briefcase className="size-4" />} />
            {c.candidateJobs.length ? (
              <div className="px-2 pb-3">
                {c.candidateJobs.map((cj) => (
                  <Link
                    key={cj.id}
                    to={`/jobs/${cj.job.id}`}
                    className="flex flex-col gap-2 rounded-xl px-3 py-3 hover:bg-white/[0.04] sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-white">{cj.job.title}</div>
                      {cj.fitExplanation && <div className="mt-0.5 line-clamp-1 text-xs text-white/45">{cj.fitExplanation}</div>}
                    </div>
                    <FitBar value={cj.fitScore} />
                    <CandidateStatusBadge status={cj.status} />
                  </Link>
                ))}
              </div>
            ) : (
              <Empty title="No applications" />
            )}
          </Card>
          <Card>
            <CardHeader title="Resumes" icon={<FileText className="size-4" />} />
            <div className="space-y-2 px-5 pb-5">
              {c.resumes.length ? c.resumes.map((r) => <ResumeRow key={r.id} resume={r} />) : <p className="text-sm text-white/45">No resumes on file.</p>}
            </div>
          </Card>
        </div>
        <div className="space-y-4">
          <TagsCard candidate={c} editable={canEdit} />
          <NotesCard candidate={c} editable={canEdit} />
        </div>
      </div>

      <Confirm
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        danger
        title="Permanently delete this candidate?"
        description="Removes their profile, resumes, interviews and recordings (GDPR erasure). This can't be undone."
        confirmLabel="Delete forever"
        loading={del.isPending}
        onConfirm={() => del.mutate()}
      />
    </>
  )
}

function ResumeRow({ resume }: { resume: Profile['resumes'][number] }) {
  const [open, setOpen] = useState(false)
  const tone = resume.parseStatus === 'parsed' ? 'green' : resume.parseStatus === 'failed' ? 'red' : 'blue'
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03]">
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center gap-3 px-3.5 py-3 text-left" disabled={!resume.parsedText}>
        <FileText className="size-4 text-brand" />
        <span className="min-w-0 flex-1 truncate text-sm text-white">{resume.fileName}</span>
        <Badge tone={tone}>{resume.parseStatus}</Badge>
        <span className="hidden text-xs text-white/35 sm:inline">{relTime(resume.createdAt)}</span>
        {resume.parsedText && <ChevronDown className={cn('size-4 text-white/40 transition-transform', open && 'rotate-180')} />}
      </button>
      {open && resume.parsedText && (
        <pre className="max-h-80 overflow-y-auto border-t border-white/10 px-4 py-3 font-sans text-xs leading-relaxed whitespace-pre-wrap text-white/65">
          {resume.parsedText}
        </pre>
      )}
    </div>
  )
}

function TagsCard({ candidate, editable }: { candidate: Profile; editable: boolean }) {
  const qc = useQueryClient()
  const [draft, setDraft] = useState('')
  const save = useMutation({
    mutationFn: (tags: string[]) => api(`/candidates/${candidate.id}/tags`, { method: 'PATCH', body: { tags } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.candidate(candidate.id) })
      qc.invalidateQueries({ queryKey: ['jobs'] })
    },
    onError: (e) => toast.error(errMsg(e)),
  })
  const add = () => {
    const t = draft.trim()
    if (!t || candidate.tags.includes(t)) return setDraft('')
    save.mutate([...candidate.tags, t])
    setDraft('')
  }
  return (
    <Card>
      <CardHeader title="Tags" icon={<Tag className="size-4" />} />
      <div className="px-5 pb-5">
        <div className="flex flex-wrap gap-1.5">
          {candidate.tags.map((t) => (
            <span key={t} className="inline-flex items-center gap-1 rounded-full border border-brand/25 bg-brand/10 py-1 pr-1.5 pl-3 text-xs text-white">
              {t}
              {editable && (
                <button
                  onClick={() => save.mutate(candidate.tags.filter((x) => x !== t))}
                  className="rounded-full p-0.5 text-white/50 hover:bg-white/10 hover:text-white"
                  aria-label={`Remove ${t}`}
                >
                  <X className="size-3" />
                </button>
              )}
            </span>
          ))}
          {!candidate.tags.length && <span className="text-sm text-white/40">No tags yet</span>}
        </div>
        {editable && (
          <form
            className="mt-4 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              add()
            }}
          >
            <Input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Add a tag, e.g. strong-node" className="h-9" />
            <Button type="submit" size="icon" loading={save.isPending} aria-label="Add tag">
              <Plus className="size-4" />
            </Button>
          </form>
        )}
      </div>
    </Card>
  )
}

function NotesCard({ candidate, editable }: { candidate: Profile; editable: boolean }) {
  const qc = useQueryClient()
  const [notes, setNotes] = useState(candidate.notes ?? '')
  useEffect(() => setNotes(candidate.notes ?? ''), [candidate.notes])
  const dirty = notes !== (candidate.notes ?? '')
  const save = useMutation({
    mutationFn: () => api(`/candidates/${candidate.id}/notes`, { method: 'PATCH', body: { notes } }),
    onSuccess: () => {
      toast.success('Notes saved')
      qc.invalidateQueries({ queryKey: qk.candidate(candidate.id) })
    },
    onError: (e) => toast.error(errMsg(e)),
  })
  return (
    <Card>
      <CardHeader title="Private notes" subtitle="Visible to your team only" icon={<StickyNote className="size-4" />} />
      <div className="px-5 pb-5">
        <Textarea
          rows={8}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          readOnly={!editable}
          placeholder="Impressions, salary expectations, notice period…"
        />
        {editable && (
          <div className="mt-3 flex justify-end">
            <Button size="sm" variant="primary" disabled={!dirty} loading={save.isPending} onClick={() => save.mutate()}>
              Save notes
            </Button>
          </div>
        )}
      </div>
    </Card>
  )
}
