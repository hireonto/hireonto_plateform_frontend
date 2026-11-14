import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Copy, UserPlus, Users } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { RoleBadge } from '../components/status'
import { Avatar, Badge, Button, Card, Empty, Field, Input, Modal, PageHeader, Select, Skeleton, Table, Td, Th } from '../components/ui'
import { api, errMsg } from '../lib/api'
import { useAuth } from '../lib/auth'
import { fullName, initials, relTime } from '../lib/format'
import { qk, useTenant, useUsers } from '../lib/queries'
import type { UserRole } from '../lib/types'

const ROLE_HELP: Record<UserRole, string> = {
  ADMIN: 'Full access: billing, branding, team and data deletion.',
  RECRUITER: 'Create jobs, upload resumes, shortlist and send interviews.',
  INTERVIEWER: 'View candidates and interviews, leave reviews.',
}

export default function Team() {
  const { isAdmin, me } = useAuth()
  const users = useUsers()
  const tenant = useTenant()
  const [inviteOpen, setInviteOpen] = useState(false)
  const list = users.data ?? []
  const max = tenant.data?.plan.maxUsers

  return (
    <>
      <PageHeader
        title="Team"
        subtitle={max ? `${list.length} of ${max} seats used on the ${tenant.data?.plan.name} plan` : 'Everyone with access to this workspace.'}
        actions={
          isAdmin && (
            <Button variant="primary" icon={<UserPlus className="size-4" />} onClick={() => setInviteOpen(true)}>
              Invite member
            </Button>
          )
        }
      />
      <Card>
        {users.isPending ? (
          <div className="space-y-2 p-5">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        ) : !list.length ? (
          <Empty icon={<Users className="size-6" />} title="No team members" />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Member</Th>
                <Th>Role</Th>
                <Th>Status</Th>
                <Th>Last active</Th>
                <Th>Joined</Th>
              </tr>
            </thead>
            <tbody>
              {list.map((u) => (
                <tr key={u.id}>
                  <Td>
                    <div className="flex items-center gap-3">
                      <Avatar text={initials(u)} className="size-8" />
                      <div>
                        <div className="font-medium text-white">
                          {fullName(u)} {u.id === me?.id && <span className="text-xs text-white/40">(you)</span>}
                        </div>
                        <div className="text-xs text-white/45">{u.email}</div>
                      </div>
                    </div>
                  </Td>
                  <Td>
                    <RoleBadge role={u.role} />
                  </Td>
                  <Td>
                    <Badge tone={u.status === 'ACTIVE' ? 'green' : u.status === 'INVITED' ? 'amber' : 'neutral'} dot>
                      {u.status.toLowerCase()}
                    </Badge>
                  </Td>
                  <Td className="text-xs text-white/55">{u.lastLoginAt ? relTime(u.lastLoginAt) : 'Never'}</Td>
                  <Td className="text-xs text-white/55">{relTime(u.createdAt)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
      <InviteModal open={inviteOpen} onClose={() => setInviteOpen(false)} />
    </>
  )
}

function InviteModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const qc = useQueryClient()
  const [form, setForm] = useState({ email: '', firstName: '', lastName: '', role: 'RECRUITER' as UserRole })
  const [link, setLink] = useState<string | null>(null)
  const invite = useMutation({
    mutationFn: () => api<{ inviteToken: string }>('/users/invite', { body: form }),
    onSuccess: (u) => {
      setLink(`${window.location.origin}/accept-invite?token=${u.inviteToken}`)
      qc.invalidateQueries({ queryKey: qk.users })
    },
    onError: (e) => toast.error(errMsg(e)),
  })
  const close = () => {
    setLink(null)
    setForm({ email: '', firstName: '', lastName: '', role: 'RECRUITER' })
    onClose()
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    invite.mutate()
  }
  return (
    <Modal
      open={open}
      onClose={close}
      title={link ? 'Invite created' : 'Invite a team member'}
      description={link ? 'Share this activation link — it expires in 7 days.' : undefined}
    >
      {link ? (
        <div className="space-y-4">
          <div className="flex gap-2">
            <input
              readOnly
              value={link}
              onFocus={(e) => e.target.select()}
              className="glass-input h-10 min-w-0 flex-1 rounded-xl px-3 font-mono text-xs text-white"
            />
            <Button icon={<Copy className="size-4" />} onClick={() => navigator.clipboard.writeText(link).then(() => toast.success('Link copied'))}>
              Copy
            </Button>
          </div>
          <Button variant="primary" className="w-full" onClick={close}>
            Done
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="First name">
              <Input required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
            </Field>
            <Field label="Last name">
              <Input required value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
            </Field>
          </div>
          <Field label="Work email">
            <Input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </Field>
          <Field label="Role" hint={ROLE_HELP[form.role]}>
            <Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })}>
              <option value="RECRUITER">Recruiter</option>
              <option value="INTERVIEWER">Interviewer</option>
              <option value="ADMIN">Admin</option>
            </Select>
          </Field>
          <Button type="submit" variant="primary" className="w-full" loading={invite.isPending}>
            Create invite
          </Button>
        </form>
      )}
    </Modal>
  )
}
