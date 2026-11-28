import type { AuthTokens } from './types'

export const API_BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? '/api'

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

// ---------- token storage ----------

export interface StaffTokens {
  accessToken: string
  refreshToken: string
}

export interface CandidateSession {
  accessToken: string
  interviewId: string
  /** Invite link token, kept so the candidate can be silently re-logged in. */
  accessLink: string
  tempPassword: string
}

const STAFF_KEY = 'hm.staff'
const CANDIDATE_KEY = 'hm.candidate'

function read<T>(store: () => Storage, key: string): T | null {
  try {
    const raw = store().getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

function write(store: () => Storage, key: string, value: unknown) {
  try {
    if (value == null) store().removeItem(key)
    else store().setItem(key, JSON.stringify(value))
  } catch {
    /* storage unavailable (private mode) — session lives in memory only */
  }
}

let staffMemory: StaffTokens | null = null
let candidateMemory: CandidateSession | null = null

export const tokens = {
  staff: () => staffMemory ?? read<StaffTokens>(() => localStorage, STAFF_KEY),
  setStaff(t: StaffTokens | null) {
    staffMemory = t
    write(() => localStorage, STAFF_KEY, t)
  },
  candidate: () => candidateMemory ?? read<CandidateSession>(() => sessionStorage, CANDIDATE_KEY),
  setCandidate(s: CandidateSession | null) {
    candidateMemory = s
    write(() => sessionStorage, CANDIDATE_KEY, s)
  },
}

/** Fires 'logout' when the staff session can no longer be refreshed. */
export const authEvents = new EventTarget()

// ---------- request ----------

type AuthMode = 'staff' | 'candidate' | 'none'

interface RequestOptions {
  method?: string
  body?: unknown
  auth?: AuthMode
  query?: Record<string, string | undefined>
}

async function errorFrom(res: Response): Promise<ApiError> {
  let message = res.statusText || `Request failed (${res.status})`
  try {
    const body = (await res.json()) as { message?: string | string[]; error?: string }
    if (Array.isArray(body.message)) message = body.message.join(', ')
    else if (body.message) message = body.message
    else if (body.error) message = body.error
  } catch {
    /* non-JSON error body */
  }
  return new ApiError(res.status, message)
}

let refreshing: Promise<boolean> | null = null

function refreshStaff(): Promise<boolean> {
  const current = tokens.staff()
  if (!current) return Promise.resolve(false)
  refreshing ??= (async () => {
    try {
      const res = await fetch(`${API_BASE}/auth/staff/refresh`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ refreshToken: current.refreshToken }),
      })
      if (!res.ok) return false
      const next = (await res.json()) as AuthTokens
      tokens.setStaff({ accessToken: next.accessToken, refreshToken: next.refreshToken })
      return true
    } catch {
      return false
    } finally {
      refreshing = null
    }
  })()
  return refreshing
}

async function reloginCandidate(): Promise<boolean> {
  const s = tokens.candidate()
  if (!s) return false
  try {
    const res = await fetch(`${API_BASE}/auth/candidate/interview-login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ accessToken: s.accessLink, tempPassword: s.tempPassword }),
    })
    if (!res.ok) return false
    const next = (await res.json()) as AuthTokens
    tokens.setCandidate({ ...s, accessToken: next.accessToken })
    return true
  } catch {
    return false
  }
}

export async function api<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const auth = opts.auth ?? 'staff'
  const qs = opts.query ? new URLSearchParams(Object.entries(opts.query).filter((e): e is [string, string] => e[1] != null && e[1] !== '')).toString() : ''
  const url = `${API_BASE}${path}${qs ? `?${qs}` : ''}`

  const send = () => {
    const headers: Record<string, string> = {}
    if (opts.body !== undefined) headers['content-type'] = 'application/json'
    const token = auth === 'staff' ? tokens.staff()?.accessToken : auth === 'candidate' ? tokens.candidate()?.accessToken : undefined
    if (token) headers.authorization = `Bearer ${token}`
    return fetch(url, {
      method: opts.method ?? (opts.body !== undefined ? 'POST' : 'GET'),
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    })
  }

  let res = await send()
  if (res.status === 401 && auth !== 'none') {
    const renewed = auth === 'staff' ? await refreshStaff() : await reloginCandidate()
    if (renewed) {
      res = await send()
    } else if (auth === 'staff') {
      tokens.setStaff(null)
      authEvents.dispatchEvent(new Event('logout'))
    }
  }
  if (!res.ok) throw await errorFrom(res)

  const text = await res.text()
  return (text ? JSON.parse(text) : null) as T
}

/** GET a binary resource (e.g. a call recording) with the staff session; returns a Blob. */
export async function apiBlob(path: string): Promise<Blob> {
  const send = () => {
    const token = tokens.staff()?.accessToken
    return fetch(`${API_BASE}${path}`, { headers: token ? { authorization: `Bearer ${token}` } : {} })
  }
  let res = await send()
  if (res.status === 401 && (await refreshStaff())) res = await send()
  if (!res.ok) throw await errorFrom(res)
  return res.blob()
}

/** PUT a file straight to a presigned S3/MinIO URL. */
export async function putToPresigned(url: string, file: File, onProgress?: (pct: number) => void) {
  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('PUT', url)
    xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream')
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress?.(Math.round((e.loaded / e.total) * 100))
    }
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`Upload failed (${xhr.status})`)))
    xhr.onerror = () => reject(new Error('Storage unreachable — is MinIO/S3 running and CORS-enabled?'))
    xhr.send(file)
  })
}

export function errMsg(e: unknown) {
  return e instanceof Error ? e.message : 'Something went wrong'
}
