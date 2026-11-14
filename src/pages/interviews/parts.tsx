import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Ban, CalendarPlus, MoreHorizontal, Send, Video } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { InterviewStatusBadge } from '../../components/status'
import { Avatar, Button, Confirm, Empty, Field, Input, Modal, Select, Table, Td, Th, cn } from '../../components/ui'
import { api, errMsg } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { dateTime, fullName, initials, relTime } from '../../lib/format'
import type { Interview } from '../../lib/types'

const OPEN: Interview['status'][] = ['PENDING', 'INVITED', 'IN_PROGRESS', 'EXPIRED']

export function useInterviewActions() {
  const qc = useQueryClient()
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['interviews'] })
    qc.invalidateQueries({ queryKey: ['jobs'] })
  }
  const extend = useMutation({
    mutationFn: ({ id, hours }: { id: string; hours: number }) => api(`/interviews/${id}/extend`, { method: 'PATCH', body: { extraHours: hours } }),
    onSuccess: () => {
      toast.success('Deadline extended')
      refresh()
    },
    onError: (e) => toast.error(errMsg(e)),
  })
  const cancel = useMutation({
    mutationFn: (id: string) => api(`/interviews/${id}/cancel`, { method: 'PATCH' }),
    onSuccess: () => {
      toast.success('Interview cancelled')
      refresh()
    },
    onError: (e) => toast.error(errMsg(e)),
  })
  const resend = useMutation({
    // An email, when given, replaces the candidate's address before sending.
    mutationFn: (v: string | { id: string; email?: string }) => {
      const { id, email } = typeof v === 'string' ? { id: v, email: undefined } : v
      return api<{ email: string; emailSent: boolean }>(`/interviews/${id}/resend`, { body: email ? { email } : {} })
    },
    onSuccess: (r) => {
      if (r.emailSent) toast.success(`Invite re-sent to ${r.email}`, { description: 'With a fresh temporary password.' })
      else toast.error(`Couldn't email ${r.email}`, { description: 'Check the SMTP settings in the backend .env, then try again.' })
      refresh()
    },
    onError: (e) => toast.error(errMsg(e)),
  })
  return { extend, cancel, resend }
}

export function ExtendModal({ interview, onClose }: { interview: Interview | null; onClose: () => void }) {
  const { extend } = useInterviewActions()
  const [hours, setHours] = useState(24)
  return (
    <Modal
      open={!!interview}
      onClose={onClose}
      title="Extend deadline"
      description={interview ? `Currently closes ${dateTime(interview.windowEnd)}` : undefined}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" loading={extend.isPending} onClick={() => interview && extend.mutate({ id: interview.id, hours }, { onSuccess: onClose })}>
            Extend
          </Button>
        </>
      }
    >
      <Field label="Add time">
        <Select value={hours} onChange={(e) => setHours(Number(e.target.value))}>
          {[12, 24, 48, 72, 168].map((h) => (
            <option key={h} value={h}>
              {h < 48 ? `${h} hours` : `${h / 24} days`}
            </option>
          ))}
        </Select>
      </Field>
    </Modal>
  )
}

export function InterviewActionsMenu({ interview, onExtend, onCancel }: { interview: Interview; onExtend: () => void; onCancel: () => void }) {
  const { resend } = useInterviewActions()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])
  const isOpen = OPEN.includes(interview.status)
  const run = (fn: () => void) => {
    setOpen(false)
    fn()
  }
  const item = 'flex h-9 w-full items-center gap-2.5 rounded-lg px-3 text-sm text-white/80 hover:bg-white/[0.07] disabled:opacity-40'
  return (
    <div ref={ref} className="relative" onClick={(e) => e.stopPropagation()}>
      <Button variant="ghost" size="icon" onClick={() => setOpen((o) => !o)} aria-label="Actions">
        <MoreHorizontal className="size-4" />
      </Button>
      {open && (
        <div className="glass-strong animate-in absolute top-10 right-0 z-20 w-48 rounded-xl p-1.5">
          <button className={item} disabled={!isOpen || resend.isPending} onClick={() => run(() => resend.mutate(interview.id))}>
            <Send className="size-4" /> Resend invite
          </button>
          <button className={item} disabled={interview.status === 'COMPLETED'} onClick={() => run(onExtend)}>
            <CalendarPlus className="size-4" /> Extend deadline
          </button>
          <button className={cn(item, 'text-rose-300')} disabled={!isOpen} onClick={() => run(onCancel)}>
            <Ban className="size-4" /> Cancel interview
          </button>
        </div>
      )}
    </div>
  )
}

export function InterviewsTable({ interviews, showJob = true }: { interviews: Interview[]; showJob?: boolean }) {
  const { canEdit } = useAuth()
  const navigate = useNavigate()
  const { cancel } = useInterviewActions()
  const [extending, setExtending] = useState<Interview | null>(null)
  const [cancelling, setCancelling] = useState<Interview | null>(null)

  if (!interviews.length)
    return (
      <Empty
        icon={<Video className="size-6" />}
        title="No interviews here"
        description="Shortlist candidates and send them AI interviews from a job's pipeline."
      />
    )

  return (
    <>
      <Table>
        <thead>
          <tr>
            <Th>Candidate</Th>
            {showJob && <Th>Job</Th>}
            <Th>Status</Th>
            <Th>Deadline</Th>
            <Th>Strikes</Th>
            <Th>Created</Th>
            {canEdit && <Th className="w-12" />}
          </tr>
        </thead>
        <tbody>
          {interviews.map((iv) => {
            const overdue = new Date(iv.windowEnd).getTime() < Date.now()
            return (
              <tr key={iv.id} onClick={() => navigate(`/interviews/${iv.id}`)} className="cursor-pointer transition-colors hover:bg-white/[0.03]">
                <Td>
                  <div className="flex items-center gap-3">
                    <Avatar text={initials(iv.candidate)} className="size-8" />
                    <div className="min-w-0">
                      <div className="truncate font-medium text-white">{fullName(iv.candidate)}</div>
                      <div className="truncate text-xs text-white/45">{iv.candidate.email}</div>
                    </div>
                  </div>
                </Td>
                {showJob && (
                  <Td>
                    <Link to={`/jobs/${iv.job.id}`} onClick={(e) => e.stopPropagation()} className="text-white/75 hover:text-white hover:underline">
                      {iv.job.title}
                    </Link>
                  </Td>
                )}
                <Td>
                  <InterviewStatusBadge status={iv.status} />
                </Td>
                <Td>
                  <div className={cn('text-xs', overdue && OPEN.includes(iv.status) ? 'text-amber-300' : 'text-white/70')}>{relTime(iv.windowEnd)}</div>
                  <div className="text-[11px] text-white/35">{dateTime(iv.windowEnd)}</div>
                </Td>
                <Td>
                  <Strikes n={iv.strikeCount} />
                </Td>
                <Td className="text-xs text-white/55">{relTime(iv.createdAt)}</Td>
                {canEdit && (
                  <Td>
                    <InterviewActionsMenu interview={iv} onExtend={() => setExtending(iv)} onCancel={() => setCancelling(iv)} />
                  </Td>
                )}
              </tr>
            )
          })}
        </tbody>
      </Table>
      <ExtendModal interview={extending} onClose={() => setExtending(null)} />
      <Confirm
        open={!!cancelling}
        onClose={() => setCancelling(null)}
        danger
        title="Cancel this interview?"
        description="The candidate's link stops working. You can't undo this."
        confirmLabel="Cancel interview"
        loading={cancel.isPending}
        onConfirm={() => cancelling && cancel.mutate(cancelling.id, { onSuccess: () => setCancelling(null) })}
      />
    </>
  )
}

export function Strikes({ n, max = 3 }: { n: number; max?: number }) {
  return (
    <div className="flex items-center gap-1" title={`${n} of ${max} strikes`}>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={cn('h-1.5 w-4 rounded-full', i < n ? 'bg-rose-400 shadow-[0_0_6px] shadow-rose-400/60' : 'bg-white/10')} />
      ))}
    </div>
  )
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Resend the invite, optionally to a corrected email address. */
export function ResendModal({ interview, onClose }: { interview: Interview | null; onClose: () => void }) {
  const { resend } = useInterviewActions()
  const [email, setEmail] = useState<string | null>(null)
  const value = email ?? interview?.candidate.email ?? ''
  const valid = EMAIL_RE.test(value.trim())
  const close = () => {
    setEmail(null)
    onClose()
  }
  return (
    <Modal
      open={!!interview}
      onClose={close}
      title="Resend invite"
      description="Sends the interview link with a fresh temporary password."
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={close}>
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={!valid}
            loading={resend.isPending}
            onClick={() => interview && resend.mutate({ id: interview.id, email: value.trim() }, { onSuccess: close })}
          >
            Send
          </Button>
        </>
      }
    >
      <Field label="Candidate email" hint={interview?.candidate.email ? undefined : 'No email on file — enter one.'}>
        <Input type="email" value={value} placeholder="candidate@email.com" onChange={(e) => setEmail(e.target.value)} />
      </Field>
    </Modal>
  )
}
