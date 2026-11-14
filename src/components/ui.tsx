import { clsx } from 'clsx'
import { Loader2, X } from 'lucide-react'
import {
  useEffect,
  useId,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type TdHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react'
import { createPortal } from 'react-dom'

export const cn = clsx

// ---------- Surfaces ----------

export function Card({
  className,
  strong,
  children,
  ...rest
}: { strong?: boolean; className?: string; children?: ReactNode } & HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn(strong ? 'glass-strong' : 'glass', 'corners rounded-xl', className)} {...rest}>
      {children}
    </div>
  )
}

export function CardHeader({ title, subtitle, action, icon }: { title: ReactNode; subtitle?: ReactNode; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-3">
      <div className="flex min-w-0 items-center gap-3">
        {icon && <div className="grid size-9 shrink-0 place-items-center rounded-lg border border-white/15 bg-white/[0.04] text-white">{icon}</div>}
        <div className="min-w-0">
          <h3 className="truncate text-[15px] font-semibold text-white">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-white/50">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  )
}

export function PageHeader({ title, subtitle, actions, eyebrow }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode; eyebrow?: ReactNode }) {
  return (
    <div className="mb-8">
      <div className="flex flex-col gap-4 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
          <h1 className="title-reveal text-[28px] leading-tight font-semibold tracking-[-0.03em] text-white sm:text-[36px]">{title}</h1>
          {subtitle && <p className="mt-2 max-w-2xl text-[15px] text-white/55">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      <div className="section-rule" />
    </div>
  )
}

/** Small mono label above a heading, with a blinking caret. */
export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('caret mb-3 font-mono text-[11px] tracking-[0.18em] text-white/50 uppercase', className)}>{children}</div>
}

// ---------- Buttons ----------

type Variant = 'primary' | 'glass' | 'ghost' | 'danger' | 'success'

const variants: Record<Variant, string> = {
  primary: 'brand-gradient btn-shine border border-white shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_10px_30px_-10px_rgba(255,255,255,0.45)] hover:shadow-[0_0_0_4px_rgba(255,255,255,0.12),0_10px_40px_-8px_rgba(255,255,255,0.55)]',
  glass: 'bg-white/[0.03] text-white border border-white/15 hover:bg-white/[0.08] hover:border-white/35',
  ghost: 'text-white/65 hover:text-white hover:bg-white/[0.06] border border-transparent',
  danger: 'bg-transparent text-white border border-dashed border-white/40 hover:bg-white hover:text-black hover:border-solid',
  success: 'bg-white/[0.08] text-white border border-white/60 hover:bg-white hover:text-black',
}

export function Button({
  variant = 'glass',
  size = 'md',
  loading,
  icon,
  className,
  children,
  disabled,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
  size?: 'sm' | 'md' | 'lg' | 'icon'
  loading?: boolean
  icon?: ReactNode
}) {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-lg font-medium whitespace-nowrap transition-all duration-150 select-none',
        'focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:outline-none active:scale-[0.98]',
        'disabled:pointer-events-none disabled:opacity-45',
        size === 'sm' && 'h-8 px-3 text-xs',
        size === 'md' && 'h-10 px-4 text-sm',
        size === 'lg' && 'h-12 px-6 text-[15px]',
        size === 'icon' && 'size-9',
        variants[variant],
        className,
      )}
      disabled={disabled || loading}
      {...rest}
    >
      {loading ? <Loader2 className="size-4 animate-spin" /> : icon}
      {children}
    </button>
  )
}

// ---------- Form controls ----------

export function Field({
  label,
  hint,
  error,
  children,
  className,
}: {
  label?: ReactNode
  hint?: ReactNode
  error?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <label className={cn('block', className)}>
      {label && <span className="mb-1.5 block text-xs font-medium text-white/70">{label}</span>}
      {children}
      {error ? <span className="mt-1 block text-xs text-rose-300">{error}</span> : hint && <span className="mt-1 block text-xs text-white/40">{hint}</span>}
    </label>
  )
}

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn('glass-input h-10 w-full rounded-lg px-3.5 text-sm text-white placeholder:text-white/30', className)} {...rest} />
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea className={cn('glass-input w-full rounded-lg px-3.5 py-2.5 text-sm leading-relaxed text-white placeholder:text-white/30', className)} {...rest} />
  )
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn('glass-input h-10 w-full appearance-none rounded-xl bg-no-repeat px-3.5 pr-9 text-sm text-white', className)}
      style={{
        backgroundImage:
          "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' fill='none' stroke='%23ffffff88' stroke-width='2' viewBox='0 0 24 24'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
        backgroundPosition: 'right 12px center',
      }}
      {...rest}
    >
      {children}
    </select>
  )
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
  disabled,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  label?: ReactNode
  description?: ReactNode
  disabled?: boolean
}) {
  const id = useId()
  return (
    <div className="flex items-start justify-between gap-4">
      {(label || description) && (
        <label htmlFor={id} className="cursor-pointer">
          <div className="text-sm font-medium text-white">{label}</div>
          {description && <div className="mt-0.5 text-xs text-white/50">{description}</div>}
        </label>
      )}
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative h-6 w-11 shrink-0 rounded-full border transition-colors disabled:opacity-40',
          checked ? 'border-transparent brand-gradient' : 'border-white/15 bg-white/10',
        )}
      >
        <span className={cn('absolute top-0.5 left-0.5 size-[18px] rounded-full bg-white shadow transition-transform', checked && 'translate-x-5')} />
      </button>
    </div>
  )
}

export function Range({
  value,
  onChange,
  min,
  max,
  step = 1,
  label,
  format,
}: {
  value: number
  onChange: (v: number) => void
  min: number
  max: number
  step?: number
  label?: ReactNode
  format?: (v: number) => ReactNode
}) {
  const fill = ((value - min) / (max - min)) * 100
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-medium text-white/70">{label}</span>
        <span className="rounded-md bg-white/[0.06] px-2 py-0.5 font-mono text-xs text-white">{format ? format(value) : value}</span>
      </div>
      <input
        type="range"
        className="range w-full"
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ ['--fill' as string]: `${fill}%` }}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  )
}

export function Checkbox({
  checked,
  onChange,
  indeterminate,
  className,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  indeterminate?: boolean
  className?: string
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={indeterminate ? 'mixed' : checked}
      onClick={(e) => {
        e.stopPropagation()
        onChange(!checked)
      }}
      className={cn(
        'grid size-[18px] shrink-0 place-items-center rounded-md border transition-colors',
        checked || indeterminate ? 'border-transparent brand-gradient' : 'border-white/25 bg-white/[0.04] hover:border-white/40',
        className,
      )}
    >
      {checked && (
        <svg viewBox="0 0 16 16" className="size-3 text-black" fill="none" stroke="currentColor" strokeWidth={2.5}>
          <path d="m3.5 8.5 3 3 6-7" />
        </svg>
      )}
      {!checked && indeterminate && <span className="h-0.5 w-2 rounded bg-black" />}
    </button>
  )
}

// ---------- Display ----------

export type Tone = 'neutral' | 'brand' | 'green' | 'amber' | 'red' | 'blue' | 'violet' | 'cyan'

// Monochrome: tones differ by fill and border style rather than hue.
const tones: Record<Tone, string> = {
  neutral: 'bg-white/[0.05] text-white/65 border-white/10',
  brand: 'bg-white/[0.12] text-white border-white/25',
  green: 'bg-transparent text-white border-white/70',
  amber: 'bg-transparent text-white/80 border-dashed border-white/45',
  red: 'bg-white text-black border-white',
  blue: 'bg-white/[0.06] text-white/80 border-white/20',
  violet: 'bg-white/[0.06] text-white/80 border-white/20',
  cyan: 'bg-white/[0.06] text-white/80 border-white/20',
}

export function Badge({ tone = 'neutral', children, dot, className }: { tone?: Tone; children: ReactNode; dot?: boolean; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap', tones[tone], className)}>
      {dot && <span className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  )
}

export function Avatar({ text, className, src }: { text: string; className?: string; src?: string | null }) {
  if (src) return <img src={src} alt="" className={cn('size-9 shrink-0 rounded-lg object-cover grayscale', className)} />
  return (
    <div
      className={cn(
        'grid size-9 shrink-0 place-items-center rounded-lg border border-white/20 bg-gradient-to-br from-white/20 to-white/[0.03] text-xs font-semibold text-white',
        className,
      )}
    >
      {text}
    </div>
  )
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn('size-5 animate-spin text-white/50', className)} />
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton rounded-lg', className)} />
}

export function Empty({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode
  title: ReactNode
  description?: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center px-6 py-14 text-center', className)}>
      {icon && <div className="corners mb-4 grid size-14 place-items-center rounded-xl border border-dashed border-white/20 bg-white/[0.02] text-white/60">{icon}</div>}
      <div className="text-[15px] font-semibold text-white">{title}</div>
      {description && <p className="mt-1.5 max-w-sm text-sm text-white/50">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

/** A row of stats joined by hairlines, like a ledger strip. */
export function StatGrid({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('corners grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-white/15 bg-white/15 xl:grid-cols-4', className)}>
      {children}
    </div>
  )
}

// `accent` is kept for callers; the monochrome theme ignores it.
export function Stat({ label, value, icon, hint }: { label: string; value: ReactNode; icon?: ReactNode; hint?: ReactNode; accent?: string }) {
  return (
    <div className="stat-cell group relative overflow-hidden p-5 sm:p-6">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[11px] tracking-[0.14em] text-white/50 uppercase">{label}</span>
        {icon && <span className="text-white/35 transition-colors group-hover:text-white">{icon}</span>}
      </div>
      <div className="mt-4 text-[34px] leading-none font-semibold tracking-[-0.04em] text-white tabular-nums">{value}</div>
      {hint && <div className="mt-2.5 text-xs text-white/45">{hint}</div>}
      <span className="absolute bottom-0 left-0 h-px w-0 bg-white transition-all duration-500 group-hover:w-full" />
    </div>
  )
}

export function ScoreRing({ value, size = 96, label }: { value: number | null | undefined; size?: number; label?: string }) {
  const v = Math.max(0, Math.min(1, value ?? 0))
  const r = (size - 10) / 2
  const c = 2 * Math.PI * r
  const color = v >= 0.75 ? '#ffffff' : v >= 0.5 ? '#a3a3a3' : '#5c5c5c'
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.08)" strokeWidth={8} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={8}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v)}
          style={{ transition: 'stroke-dashoffset .8s ease', filter: `drop-shadow(0 0 6px ${color}88)` }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <div className="text-xl font-semibold text-white tabular-nums">{value == null ? '—' : Math.round(v * 100)}</div>
          {label && <div className="text-[10px] tracking-wide text-white/45 uppercase">{label}</div>}
        </div>
      </div>
    </div>
  )
}

export function FitBar({ value }: { value: number | null }) {
  if (value == null) return <span className="text-xs text-white/35">pending</span>
  const v = Math.max(0, Math.min(1, value))
  const color = v >= 0.75 ? 'from-white to-white' : v >= 0.5 ? 'from-neutral-400 to-neutral-300' : 'from-neutral-600 to-neutral-500'
  return (
    <div className="flex items-center gap-2.5">
      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-white/10">
        <div className={cn('h-full rounded-full bg-gradient-to-r', color)} style={{ width: `${v * 100}%` }} />
      </div>
      <span className="w-9 text-xs font-medium text-white/80 tabular-nums">{Math.round(v * 100)}%</span>
    </div>
  )
}

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  className,
}: {
  tabs: Array<{ id: T; label: ReactNode; count?: number }>
  value: T
  onChange: (v: T) => void
  className?: string
}) {
  return (
    <div className={cn('inline-flex max-w-full gap-1 overflow-x-auto rounded-lg border border-white/15 bg-white/[0.02] p-1', className)}>
      {tabs.map((t) => (
        <button
          key={t.id}
          onClick={() => onChange(t.id)}
          className={cn(
            'flex h-8 items-center gap-2 rounded-md px-3.5 text-sm font-medium whitespace-nowrap transition-all duration-200',
            value === t.id ? 'bg-white text-black shadow-[0_0_20px_-6px_rgba(255,255,255,0.6)]' : 'text-white/55 hover:bg-white/[0.06] hover:text-white',
          )}
        >
          {t.label}
          {t.count != null && <span className={cn('rounded px-1.5 font-mono text-[11px] tabular-nums', value === t.id ? 'bg-black/10' : 'bg-white/10')}>{t.count}</span>}
        </button>
      ))}
    </div>
  )
}

// ---------- Overlays ----------

function useEscape(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
}: {
  open: boolean
  onClose: () => void
  title: ReactNode
  description?: ReactNode
  children?: ReactNode
  footer?: ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl'
}) {
  useEscape(open, onClose)
  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div
        role="dialog"
        aria-modal
        className={cn(
          'glass-strong corners animate-in relative flex max-h-[92vh] w-full flex-col rounded-t-2xl sm:rounded-2xl',
          size === 'sm' && 'sm:max-w-md',
          size === 'md' && 'sm:max-w-lg',
          size === 'lg' && 'sm:max-w-2xl',
          size === 'xl' && 'sm:max-w-4xl',
        )}
      >
        <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4">
          <div>
            <h2 className="text-lg font-semibold text-white">{title}</h2>
            {description && <p className="mt-1 text-sm text-white/55">{description}</p>}
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close">
            <X className="size-4" />
          </Button>
        </div>
        <div className="overflow-y-auto px-6 pb-6">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-white/10 px-6 py-4">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}

export function Drawer({
  open,
  onClose,
  title,
  children,
  width = 'max-w-xl',
}: {
  open: boolean
  onClose: () => void
  title: ReactNode
  children?: ReactNode
  width?: string
}) {
  useEscape(open, onClose)
  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <aside className={cn('glass-strong absolute inset-y-0 right-0 flex w-full flex-col', width)} style={{ animation: 'fade-up .3s both' }}>
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div className="min-w-0 text-base font-semibold text-white">{title}</div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close">
            <X className="size-4" />
          </Button>
        </div>
        <div className="flex-1 overflow-y-auto p-6">{children}</div>
      </aside>
    </div>,
    document.body,
  )
}

export function Confirm({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  danger,
  loading,
}: {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  title: ReactNode
  description?: ReactNode
  confirmLabel?: string
  danger?: boolean
  loading?: boolean
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    />
  )
}

// ---------- Table ----------

export function Table({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('overflow-x-auto', className)}>
      <table className="w-full min-w-[640px] border-separate border-spacing-0 text-sm">{children}</table>
    </div>
  )
}

export function Th({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <th className={cn('border-b border-white/15 px-4 py-3 text-left font-mono text-[10.5px] font-medium tracking-[0.14em] text-white/45 uppercase', className)}>{children}</th>
  )
}

export function Td({ children, className, ...rest }: { children?: ReactNode; className?: string } & TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td className={cn('border-b border-white/[0.06] px-4 py-3 align-middle text-white/85', className)} {...rest}>
      {children}
    </td>
  )
}
