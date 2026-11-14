import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { Button, Field, Input } from '../../components/ui'
import { api, errMsg } from '../../lib/api'
import { AuthShell } from './AuthShell'

export default function ResetPassword() {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (password !== confirm) return setError('Passwords do not match')
    setLoading(true)
    setError(null)
    try {
      await api('/auth/staff/password-reset/confirm', { body: { token, newPassword: password }, auth: 'none' })
      toast.success('Password updated — sign in with your new password')
      navigate('/login')
    } catch (err) {
      setError(errMsg(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell title="Choose a new password" subtitle="At least 8 characters.">
      {!token ? (
        <p className="text-sm text-rose-300">
          This reset link is missing its token.{' '}
          <Link to="/forgot-password" className="underline">
            Request a new one
          </Link>
          .
        </p>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          <Field label="New password">
            <Input type="password" required minLength={8} autoFocus value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          <Field label="Confirm password">
            <Input type="password" required minLength={8} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </Field>
          {error && <div className="text-sm text-rose-300">{error}</div>}
          <Button type="submit" variant="primary" size="lg" className="w-full" loading={loading}>
            Update password
          </Button>
        </form>
      )}
    </AuthShell>
  )
}
