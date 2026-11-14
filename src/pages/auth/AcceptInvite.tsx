import { useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { Button, Field, Input } from '../../components/ui'
import { api, errMsg } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import type { AuthTokens } from '../../lib/types'
import { AuthShell } from './AuthShell'

export default function AcceptInvite() {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const { adoptTokens } = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const t = await api<AuthTokens>('/auth/staff/accept-invite', { body: { token, password }, auth: 'none' })
      adoptTokens(t)
      toast.success('Welcome aboard!')
      navigate('/')
    } catch (err) {
      setError(errMsg(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell title="Join your team" subtitle="Set a password to activate your account.">
      {!token ? (
        <p className="text-sm text-rose-300">This invite link is incomplete. Ask your admin to resend it.</p>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          <Field label="Create password" hint="At least 8 characters">
            <Input type="password" required minLength={8} autoFocus value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          {error && <div className="text-sm text-rose-300">{error}</div>}
          <Button type="submit" variant="primary" size="lg" className="w-full" loading={loading}>
            Activate account
          </Button>
        </form>
      )}
    </AuthShell>
  )
}
