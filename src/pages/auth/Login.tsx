import { ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Button, Field, Input } from '../../components/ui'
import { errMsg } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { AuthShell } from './AuthShell'

export default function Login() {
  const { login, signedIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (signedIn) return <Navigate to={from} replace />

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      await login(email.trim(), password)
      navigate(from, { replace: true })
    } catch (err) {
      setError(errMsg(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle={
        <>
          Sign in to your hiring workspace.{' '}
          <Link to="/welcome" className="text-white/70 underline hover:text-white">
            New here? See the full platform overview.
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Work email">
          <div className="relative">
            <Mail className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-white/35" />
            <Input
              type="email"
              required
              autoFocus
              autoComplete="email"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="pl-10"
            />
          </div>
        </Field>
        <Field label="Password">
          <div className="relative">
            <Lock className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-white/35" />
            <Input
              type={show ? 'text' : 'password'}
              required
              minLength={8}
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="px-10"
            />
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              className="absolute top-1/2 right-3 -translate-y-1/2 text-white/40 hover:text-white"
              aria-label={show ? 'Hide password' : 'Show password'}
            >
              {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </Field>
        <div className="flex justify-end">
          <Link to="/forgot-password" className="text-xs text-white/55 hover:text-white">
            Forgot password?
          </Link>
        </div>
        {error && <div className="rounded-xl border border-rose-400/20 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-200">{error}</div>}
        <Button type="submit" variant="primary" size="lg" className="w-full" loading={loading}>
          Sign in <ArrowRight className="size-4" />
        </Button>
      </form>
      {import.meta.env.DEV && (
        <button
          type="button"
          onClick={() => {
            setEmail('admin@acme.hiremind.local')
            setPassword('ChangeMe123!')
          }}
          className="mt-6 w-full rounded-xl border border-dashed border-white/15 px-3 py-2.5 text-left text-xs text-white/50 hover:border-white/30 hover:text-white/80"
        >
          <span className="font-medium text-white/70">Dev seed account</span> — admin@acme.hiremind.local · click to fill
        </button>
      )}
    </AuthShell>
  )
}
