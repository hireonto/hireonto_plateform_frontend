import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Archive, Calendar, CreditCard, Palette, Phone, ShieldCheck } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { BrandMark } from '../components/Layout'
import { Button, Card, CardHeader, Confirm, Field, Input, PageHeader, Select, Skeleton } from '../components/ui'
import { api, errMsg } from '../lib/api'
import { useAuth } from '../lib/auth'
import { applyBrand, dateTime } from '../lib/format'
import { usePlanFeatures } from '../lib/plan-features'
import { qk, useJobs, useTenant, useUsers } from '../lib/queries'
import type { IntegrationsStatus, Me } from '../lib/types'

const PRESETS = [
  ['#8b5cf6', '#22d3ee'],
  ['#2563eb', '#1e40af'],
  ['#10b981', '#06b6d4'],
  ['#f43f5e', '#f59e0b'],
  ['#ec4899', '#8b5cf6'],
  ['#f97316', '#eab308'],
]

export default function Settings() {
  const { isAdmin, me } = useAuth()
  const tenant = useTenant()
  const [params, setParams] = useSearchParams()

  useEffect(() => {
    const provider = params.get('connected')
    const err = params.get('error')
    if (!provider) return
    if (err) toast.error(`${provider} connection was cancelled or failed`)
    else toast.success(`${provider === 'google' ? 'Google Calendar' : 'Microsoft Teams'} connected`)
    setParams({}, { replace: true })
  }, [params, setParams])

  return (
    <>
      <PageHeader title="Settings" subtitle="Make HireOnto yours — branding, plan and data controls." />
      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        {tenant.isPending ? <Skeleton className="h-96 rounded-2xl" /> : tenant.data && <BrandingCard key={tenant.data.id} editable={isAdmin} />}
        <div className="space-y-4">
          <PlanCard />
          {isAdmin && <IntegrationsCard />}
          {isAdmin && <PrivacyCard />}
          {!isAdmin && (
            <Card className="p-5 text-sm text-white/55">
              Signed in as <b className="text-white">{me?.email}</b>. Only admins can change workspace settings.
            </Card>
          )}
        </div>
      </div>
    </>
  )
}

function BrandingCard({ editable }: { editable: boolean }) {
  const tenant = useTenant()
  const qc = useQueryClient()
  const t = tenant.data!
  const [form, setForm] = useState({
    name: t.name,
    logoUrl: t.logoUrl ?? '',
    primaryColor: t.primaryColor ?? '#8b5cf6',
    secondaryColor: t.secondaryColor ?? '#22d3ee',
    timezone: t.timezone,
  })
  const zones = useMemo(() => {
    try {
      return Intl.supportedValuesOf('timeZone')
    } catch {
      return [t.timezone]
    }
  }, [t.timezone])

  // Live preview: the whole app re-themes while you pick colours.
  useEffect(() => {
    applyBrand(form.primaryColor, form.secondaryColor)
  }, [form.primaryColor, form.secondaryColor])
  // Leaving the page without saving restores the saved theme.
  useEffect(
    () => () => {
      const saved = qc.getQueryData<Me>(['me'])?.company
      applyBrand(saved?.primaryColor, saved?.secondaryColor)
    },
    [qc],
  )

  const save = useMutation({
    mutationFn: () => api('/tenants/current/branding', { method: 'PATCH', body: { ...form, logoUrl: form.logoUrl.trim() || undefined } }),
    onSuccess: () => {
      toast.success('Branding updated')
      qc.invalidateQueries({ queryKey: qk.tenant })
      qc.invalidateQueries({ queryKey: ['me'] })
    },
    onError: (e) => toast.error(errMsg(e)),
  })

  const hex = /^#[0-9a-fA-F]{6}$/
  const valid = form.name.trim() && hex.test(form.primaryColor) && hex.test(form.secondaryColor)

  return (
    <Card>
      <CardHeader title="Workspace branding" subtitle="Applied to the app, candidate interview pages and emails." icon={<Palette className="size-4" />} />
      <div className="grid gap-6 px-5 pb-5 lg:grid-cols-[1fr_260px]">
        <fieldset disabled={!editable} className="space-y-4">
          <Field label="Company name">
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="Logo URL" hint="Square image works best.">
            <Input type="url" placeholder="https://…/logo.png" value={form.logoUrl} onChange={(e) => setForm({ ...form, logoUrl: e.target.value })} />
          </Field>
          <div>
            <div className="mb-2 text-xs font-medium text-white/70">Theme presets</div>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map(([p, s]) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setForm({ ...form, primaryColor: p, secondaryColor: s })}
                  className="size-9 rounded-xl border-2 transition-transform hover:scale-105"
                  style={{ background: `linear-gradient(135deg, ${p}, ${s})`, borderColor: form.primaryColor === p ? '#fff' : 'transparent' }}
                  aria-label={`Preset ${p}`}
                />
              ))}
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <ColorField label="Primary" value={form.primaryColor} onChange={(v) => setForm({ ...form, primaryColor: v })} />
            <ColorField label="Secondary" value={form.secondaryColor} onChange={(v) => setForm({ ...form, secondaryColor: v })} />
          </div>
          <Field label="Timezone">
            <Select value={form.timezone} onChange={(e) => setForm({ ...form, timezone: e.target.value })}>
              {zones.map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
              ))}
            </Select>
          </Field>
        </fieldset>

        <div>
          <div className="mb-2 text-xs font-medium text-white/70">Candidate preview</div>
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-black/30">
            <div className="h-16" style={{ background: `linear-gradient(135deg, ${form.primaryColor}, ${form.secondaryColor})` }} />
            <div className="-mt-6 px-4 pb-4">
              <BrandMark name={form.name} logo={form.logoUrl || null} className="size-12 rounded-2xl border-2 border-[#0a0a0a]" />
              <div className="mt-3 text-sm font-semibold text-white">{form.name || 'Your company'}</div>
              <div className="text-xs text-white/45">AI interview · Backend Engineer</div>
              <div className="mt-4 rounded-lg py-2 text-center text-xs font-medium text-white" style={{ background: form.primaryColor }}>
                Start interview
              </div>
            </div>
          </div>
        </div>
      </div>
      {editable && (
        <div className="flex justify-end border-t border-white/10 px-5 py-4">
          <Button variant="primary" disabled={!valid} loading={save.isPending} onClick={() => save.mutate()}>
            Save branding
          </Button>
        </div>
      )}
    </Card>
  )
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <Field label={label}>
      <div className="glass-input flex h-10 items-center gap-2 rounded-xl pr-2 pl-1.5">
        <input
          type="color"
          value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : '#000000'}
          onChange={(e) => onChange(e.target.value)}
          className="size-7 cursor-pointer rounded-lg border-0 bg-transparent p-0"
        />
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="min-w-0 flex-1 bg-transparent font-mono text-sm text-white uppercase outline-none"
          maxLength={7}
        />
      </div>
    </Field>
  )
}

function Meter({ label, used, max }: { label: string; used: number; max: number }) {
  const ratio = max ? Math.min(1, used / max) : 0
  return (
    <div>
      <div className="mb-1.5 flex justify-between text-xs">
        <span className="text-white/60">{label}</span>
        <span className="text-white tabular-nums">
          {used} <span className="text-white/40">/ {max}</span>
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-white/10">
        <div className={ratio > 0.9 ? 'h-full rounded-full bg-rose-400' : 'brand-gradient h-full rounded-full'} style={{ width: `${ratio * 100}%` }} />
      </div>
    </div>
  )
}

function PlanCard() {
  const { canEdit } = useAuth()
  const tenant = useTenant()
  const jobs = useJobs()
  const users = useUsers(canEdit)
  const features = usePlanFeatures()
  const plan = tenant.data?.plan
  const usage = tenant.data?.usage[0]
  if (!plan) return <Skeleton className="h-56 rounded-2xl" />
  const f = features.data
  return (
    <Card>
      <CardHeader
        title={`${plan.name} plan`}
        subtitle={usage ? `Period ends ${dateTime(usage.periodEnd)}` : 'Usage this month'}
        icon={<CreditCard className="size-4" />}
      />
      <div className="space-y-4 px-5 pb-5">
        <Meter label="Interviews this month" used={usage?.interviewsUsed ?? 0} max={plan.interviewsPerMonth} />
        <Meter label="Active jobs" used={jobs.data?.filter((j) => j.isActive).length ?? 0} max={plan.maxActiveJobs} />
        {users.data && <Meter label="Team seats" used={users.data.length} max={plan.maxUsers} />}
        {f && (
          <ul className="space-y-1 border-t border-white/10 pt-3 text-xs text-white/55">
            {(['sourcing_agent', 'pstn_outbound', 'calendar_sync', 'multi_round'] as const).map((k) => (
              <li key={k} className="flex justify-between">
                <span>{k.replace(/_/g, ' ')}</span>
                <span className={f[k] ? 'text-emerald-300' : 'text-white/35'}>{f[k] ? 'Included' : 'Not included'}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  )
}

function IntegrationsCard() {
  const qc = useQueryClient()
  const status = useQuery({
    queryKey: ['integrations-status'],
    queryFn: () => api<IntegrationsStatus>('/integrations/status'),
  })

  const connectGoogle = useMutation({
    mutationFn: () => api<{ authorizeUrl: string }>('/integrations/google/connect', { method: 'POST' }),
    onSuccess: (r) => {
      window.location.href = r.authorizeUrl
    },
    onError: (e) => toast.error(errMsg(e)),
  })

  const connectMicrosoft = useMutation({
    mutationFn: () => api<{ authorizeUrl: string }>('/integrations/microsoft/connect', { method: 'POST' }),
    onSuccess: (r) => {
      window.location.href = r.authorizeUrl
    },
    onError: (e) => toast.error(errMsg(e)),
  })

  const disconnect = useMutation({
    mutationFn: (provider: 'google' | 'microsoft') =>
      api(`/integrations/${provider}/disconnect`, { method: 'POST' }),
    onSuccess: () => {
      toast.success('Disconnected')
      qc.invalidateQueries({ queryKey: ['integrations-status'] })
    },
    onError: (e) => toast.error(errMsg(e)),
  })

  const s = status.data

  return (
    <Card>
      <CardHeader
        title="Integrations"
        subtitle="Calendar invites for call-to-schedule and human rounds."
        icon={<Calendar className="size-4" />}
      />
      <div className="space-y-4 px-5 pb-5 text-sm">
        <IntegrationRow
          label="Google Calendar & Meet"
          connected={s?.google.connected}
          detail={s?.google.email}
          loading={connectGoogle.isPending}
          onConnect={() => connectGoogle.mutate()}
          onDisconnect={() => disconnect.mutate('google')}
        />
        <IntegrationRow
          label="Microsoft Teams"
          connected={s?.microsoft.connected}
          detail={s?.microsoft.email}
          loading={connectMicrosoft.isPending}
          onConnect={() => connectMicrosoft.mutate()}
          onDisconnect={() => disconnect.mutate('microsoft')}
        />
        <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-3">
          <div className="flex items-center gap-2 font-medium text-white">
            <Phone className="size-4 text-brand" /> Twilio PSTN
          </div>
          <p className="mt-1 text-white/55">
            {s?.twilio.configured
              ? `Server configured (${s.twilio.fromNumber}). Use a public BACKEND_PUBLIC_URL (ngrok) so Twilio can reach webhooks.`
              : 'Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER, and BACKEND_PUBLIC_URL on the API server. Without Twilio, call-to-schedule runs in dev simulation mode.'}
          </p>
        </div>
      </div>
    </Card>
  )
}

function IntegrationRow({
  label,
  connected,
  detail,
  loading,
  onConnect,
  onDisconnect,
}: {
  label: string
  connected?: boolean
  detail?: string
  loading: boolean
  onConnect: () => void
  onDisconnect: () => void
}) {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <div className="font-medium text-white">{label}</div>
        <div className="text-xs text-white/45">{connected ? `Connected${detail ? ` · ${detail}` : ''}` : 'Not connected'}</div>
      </div>
      <div className="flex gap-2">
        {connected ? (
          <Button size="sm" variant="ghost" onClick={onDisconnect}>
            Disconnect
          </Button>
        ) : (
          <Button size="sm" variant="primary" loading={loading} onClick={onConnect}>
            Connect
          </Button>
        )}
      </div>
    </div>
  )
}

function PrivacyCard() {
  const [open, setOpen] = useState(false)
  const run = useMutation({
    mutationFn: () => api('/privacy/retention/run', { method: 'POST' }),
    onSuccess: () => {
      toast.success('Retention job scheduled')
      setOpen(false)
    },
    onError: (e) => toast.error(errMsg(e)),
  })
  return (
    <Card>
      <CardHeader title="Data & privacy" subtitle="Recordings older than 30 days are purged." icon={<ShieldCheck className="size-4" />} />
      <div className="px-5 pb-5">
        <p className="text-sm text-white/55">
          Candidate exports and erasure are available on each candidate's profile. Every access is written to the audit log.
        </p>
        <Button className="mt-4" icon={<Archive className="size-4" />} onClick={() => setOpen(true)}>
          Run retention now
        </Button>
      </div>
      <Confirm
        open={open}
        onClose={() => setOpen(false)}
        title="Run recording retention?"
        description="Schedules the job that deletes interview recordings older than 30 days."
        confirmLabel="Run now"
        loading={run.isPending}
        onConfirm={() => run.mutate()}
      />
    </Card>
  )
}
