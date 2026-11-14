export function fullName(p: { firstName?: string | null; lastName?: string | null; email?: string | null }) {
  const name = [p.firstName, p.lastName].filter(Boolean).join(' ').trim()
  return name || p.email || 'Unnamed'
}

export function initials(p: { firstName?: string | null; lastName?: string | null; email?: string | null }) {
  const a = p.firstName?.[0] ?? p.email?.[0] ?? '?'
  const b = p.lastName?.[0] ?? ''
  return (a + b).toUpperCase()
}

export function pct(v: number | null | undefined, digits = 0) {
  if (v == null || Number.isNaN(v)) return '—'
  return `${(v * 100).toFixed(digits)}%`
}

const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' })
const units: Array<[Intl.RelativeTimeFormatUnit, number]> = [
  ['year', 31536000],
  ['month', 2592000],
  ['week', 604800],
  ['day', 86400],
  ['hour', 3600],
  ['minute', 60],
  ['second', 1],
]

export function relTime(iso: string | null | undefined) {
  if (!iso) return '—'
  const diff = (new Date(iso).getTime() - Date.now()) / 1000
  for (const [unit, sec] of units) {
    if (Math.abs(diff) >= sec || unit === 'second') return rtf.format(Math.round(diff / sec), unit)
  }
  return '—'
}

export function dateTime(iso: string | null | undefined) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function humanize(s: string) {
  return s
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/^\w/, (c) => c.toUpperCase())
}

export function countdown(ms: number) {
  if (ms <= 0) return '00:00'
  const s = Math.floor(ms / 1000)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  const mm = String(m).padStart(2, '0')
  const ss = String(sec).padStart(2, '0')
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}

/** Best-effort name from a resume filename like "priya_sharma_resume.pdf". */
export function guessName(fileName: string) {
  const base = fileName
    .replace(/\.[^.]+$/, '')
    .replace(/(resume|cv|final|updated|\d+)/gi, ' ')
    .split(/[\s_\-.]+/)
    .filter(Boolean)
  const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()
  return { firstName: base[0] ? cap(base[0]) : '', lastName: base[1] ? cap(base[1]) : '' }
}

/** The app UI is black & white; company colours only brand outgoing emails, so the arguments are ignored here. */
export function applyBrand(_primary?: string | null, _secondary?: string | null) {
  const root = document.documentElement
  root.style.setProperty('--brand', '#ffffff')
  root.style.setProperty('--brand-2', '#8a8a8a')
}
