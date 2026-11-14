import { useQuery } from '@tanstack/react-query'
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  CameraOff,
  CheckCircle2,
  Clock,
  KeyRound,
  Loader2,
  Maximize,
  Mic,
  MicOff,
  Play,
  ShieldAlert,
  ShieldCheck,
  Wifi,
  XCircle,
} from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useParams } from 'react-router-dom'
import { BrandMark } from '../../components/Layout'
import { ConversationRoom } from './ConversationRoom'
import { Centered, MAX_STRIKES, Notice } from './kit'
import { Badge, Button, Card, Field, Input, Modal, cn } from '../../components/ui'
import { api, errMsg, tokens } from '../../lib/api'
import { applyBrand, dateTime, relTime } from '../../lib/format'
import type { AuthTokens, InterviewPreview } from '../../lib/types'

type Stage = 'login' | 'check' | 'room' | 'done' | 'terminated'

export default function CandidateInterview() {
  const { accessToken = '' } = useParams()
  const preview = useQuery({
    queryKey: ['interview-preview', accessToken],
    queryFn: () => api<InterviewPreview>(`/auth/candidate/interview/${accessToken}`, { auth: 'none' }),
    retry: false,
  })
  const existing = tokens.candidate()
  const [stage, setStage] = useState<Stage>(existing?.accessLink === accessToken ? 'check' : 'login')
  const [camera, setCamera] = useState<MediaStream | null>(null)

  useEffect(() => {
    const c = preview.data?.company
    if (c) applyBrand(c.primaryColor, c.secondaryColor)
  }, [preview.data])

  useEffect(() => () => camera?.getTracks().forEach((t) => t.stop()), [camera])
  useEffect(() => {
    if (stage !== 'done' && stage !== 'terminated') return
    camera?.getTracks().forEach((t) => t.stop())
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
  }, [stage, camera])

  const p = preview.data
  const closedReason =
    p &&
    (
      {
        COMPLETED: 'You have already completed this interview.',
        EXPIRED: 'This interview window has closed.',
        CANCELLED: 'This interview has been cancelled by the hiring team.',
        TERMINATED: 'This interview was ended due to proctoring violations.',
      } as Record<string, string>
    )[p.status]

  return (
    <div className="relative z-10 min-h-screen">
      <header className="flex items-center justify-between px-5 py-4 sm:px-8">
        <div className="flex items-center gap-3">
          <BrandMark name={p?.company.name} logo={p?.company.logoUrl} />
          <div>
            <div className="text-sm font-semibold text-white">{p?.company.name ?? 'Interview'}</div>
            <div className="text-xs text-white/45">{p?.jobTitle}</div>
          </div>
        </div>
        <Badge tone="neutral">
          <ShieldCheck className="size-3" /> Secure session
        </Badge>
      </header>

      {preview.isPending ? (
        <Centered>
          <Loader2 className="size-7 animate-spin text-white/50" />
        </Centered>
      ) : preview.isError || !p ? (
        <Centered>
          <Notice
            icon={<XCircle className="size-7 text-rose-300" />}
            title="Invalid interview link"
            text="Please use the exact link from your invitation email, or contact the recruiter."
          />
        </Centered>
      ) : stage === 'done' || (closedReason && p.status === 'COMPLETED') ? (
        <Centered>
          <Notice
            icon={<CheckCircle2 className="size-8 text-emerald-300" />}
            title="Interview submitted 🎉"
            text={`Thank you! Your responses have been sent to ${p.company.name}. They'll be in touch about next steps.`}
          />
        </Centered>
      ) : stage === 'terminated' ? (
        <Centered>
          <Notice
            icon={<ShieldAlert className="size-8 text-rose-300" />}
            title="Interview ended"
            text="The session was ended after repeated proctoring violations. The hiring team has been notified."
          />
        </Centered>
      ) : closedReason ? (
        <Centered>
          <Notice icon={<AlertTriangle className="size-7 text-amber-300" />} title="Interview unavailable" text={closedReason} />
        </Centered>
      ) : stage === 'login' ? (
        <Login accessToken={accessToken} preview={p} onDone={() => setStage('check')} />
      ) : stage === 'check' ? (
        <SystemCheck
          preview={p}
          onReady={(stream) => {
            setCamera(stream)
            setStage('room')
          }}
        />
      ) : (
        <ConversationRoom camera={camera} preview={p} onFinished={() => setStage('done')} onTerminated={() => setStage('terminated')} />
      )}
    </div>
  )
}

// ---------- Login ----------

function Login({ accessToken, preview, onDone }: { accessToken: string; preview: InterviewPreview; onDone: () => void }) {
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const res = await api<AuthTokens & { interviewId: string }>('/auth/candidate/interview-login', {
        body: { accessToken, tempPassword: password.trim() },
        auth: 'none',
      })
      tokens.setCandidate({ accessToken: res.accessToken, interviewId: res.interviewId, accessLink: accessToken, tempPassword: password.trim() })
      onDone()
    } catch (err) {
      setError(errMsg(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Centered>
      <div className="grid w-full max-w-4xl items-center gap-8 lg:grid-cols-2">
        <div className="animate-in">
          <Badge tone="brand">AI interview</Badge>
          <h1 className="text-gradient mt-4 text-4xl leading-tight font-semibold tracking-tight">{preview.jobTitle}</h1>
          <p className="mt-3 text-white/60">
            {preview.company.name} invited you to a self-paced AI interview. Answer at your own pace — by typing or speaking.
          </p>
          <div className="mt-6 flex items-center gap-2 text-sm text-white/55">
            <Clock className="size-4 text-brand" /> Complete by <b className="text-white">{dateTime(preview.windowEnd)}</b> ({relTime(preview.windowEnd)})
          </div>
        </div>
        <Card strong className="animate-in p-7">
          <div className="brand-gradient grid size-11 place-items-center rounded-xl text-white">
            <KeyRound className="size-5" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-white">Enter your access code</h2>
          <p className="mt-1 text-sm text-white/55">It's the temporary password in your invitation email.</p>
          <form onSubmit={submit} className="mt-6 space-y-4">
            <Field label="Temporary password">
              <Input
                autoFocus
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="font-mono tracking-widest"
                placeholder="e.g. 3fa9c21b"
                autoComplete="one-time-code"
              />
            </Field>
            {error && <div className="text-sm text-rose-300">{error}</div>}
            <Button type="submit" variant="primary" size="lg" className="w-full" loading={loading}>
              Continue <ArrowRight className="size-4" />
            </Button>
          </form>
        </Card>
      </div>
    </Centered>
  )
}

// ---------- Device setup + start confirmation ----------

type Permission = 'idle' | 'asking' | 'granted' | 'denied'

function useMicLevel(stream: MediaStream | null) {
  const [level, setLevel] = useState(0)
  useEffect(() => {
    if (!stream?.getAudioTracks().length) return
    const ctx = new AudioContext()
    const analyser = ctx.createAnalyser()
    analyser.fftSize = 512
    ctx.createMediaStreamSource(stream).connect(analyser)
    const data = new Uint8Array(analyser.fftSize)
    let raf = 0
    const tick = () => {
      analyser.getByteTimeDomainData(data)
      let peak = 0
      for (const v of data) peak = Math.max(peak, Math.abs(v - 128))
      setLevel(Math.min(1, peak / 64))
      raf = requestAnimationFrame(tick)
    }
    tick()
    return () => {
      cancelAnimationFrame(raf)
      void ctx.close()
    }
  }, [stream])
  return level
}

function SystemCheck({ preview, onReady }: { preview: InterviewPreview; onReady: (camera: MediaStream | null) => void }) {
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [permission, setPermission] = useState<Permission>('idle')
  const [error, setError] = useState<string | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [agreed, setAgreed] = useState(false)
  const level = useMicLevel(stream)
  const [heardVoice, setHeardVoice] = useState(false)
  useEffect(() => {
    if (level > 0.25) setHeardVoice(true)
  }, [level])

  const attach = useCallback(
    (el: HTMLVideoElement | null) => {
      if (el && stream && el.srcObject !== stream) el.srcObject = stream
    },
    [stream],
  )

  const requestAccess = useCallback(async () => {
    setPermission('asking')
    setError(null)
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: { width: 1280, height: 720, facingMode: 'user' },
        // The same tracks are published to the call, so capture them the way the call wants them.
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
      })
      setStream(s)
      setPermission('granted')
    } catch (e) {
      setPermission('denied')
      setError(
        e instanceof DOMException && e.name === 'NotAllowedError'
          ? 'Access was blocked. Click the camera icon in the address bar, allow camera and microphone, then try again.'
          : e instanceof Error
            ? e.message
            : 'Camera or microphone unavailable',
      )
    }
  }, [])

  const begin = () => {
    document.documentElement.requestFullscreen?.().catch(() => {})
    onReady(stream)
  }

  const granted = permission === 'granted'
  const camOk = !!stream?.getVideoTracks().length
  const micOk = !!stream?.getAudioTracks().length

  return (
    <div className="mx-auto max-w-5xl p-4 sm:p-8">
      <ol className="mb-6 flex items-center justify-center gap-3 text-sm">
        {['Allow camera & mic', 'Start interview'].map((label, i) => {
          const active = i === 0 ? !granted : granted
          const done = i === 0 && granted
          return (
            <li key={label} className="flex items-center gap-3">
              {i > 0 && <span className="h-px w-10 bg-white/15" />}
              <span className={cn('flex items-center gap-2', active ? 'text-white' : done ? 'text-emerald-300' : 'text-white/40')}>
                <span
                  className={cn('grid size-6 place-items-center rounded-full text-xs', done ? 'bg-emerald-400/20' : active ? 'brand-gradient' : 'bg-white/10')}
                >
                  {done ? <CheckCircle2 className="size-3.5" /> : i + 1}
                </span>
                {label}
              </span>
            </li>
          )
        })}
      </ol>

      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <Card className="animate-in overflow-hidden">
          <div className="relative aspect-video bg-black/40">
            {granted && camOk ? (
              <video ref={attach} autoPlay muted playsInline className="size-full -scale-x-100 object-cover" />
            ) : (
              <div className="grid size-full place-items-center p-6 text-center">
                <div>
                  <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-white/[0.06]">
                    {permission === 'denied' ? <CameraOff className="size-7 text-rose-300" /> : <Camera className="size-7 text-white/50" />}
                  </div>
                  <p className="mt-4 max-w-sm text-sm text-white/60">
                    {error ?? 'This is a video interview. We need your camera and microphone so the AI interviewer can see and hear you.'}
                  </p>
                </div>
              </div>
            )}
            {granted && (
              <div className="absolute top-3 left-3">
                <Badge tone="green" dot>
                  Camera on
                </Badge>
              </div>
            )}
          </div>
          <div className="space-y-2 p-5">
            <CheckRow ok={camOk} icon={camOk ? Camera : CameraOff} label="Camera" detail={camOk ? 'Working' : 'Not allowed yet'} />
            <div className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-2.5">
              {micOk ? <Mic className="size-4 text-emerald-300" /> : <MicOff className="size-4 text-amber-300" />}
              <span className="text-sm text-white">Microphone</span>
              <div className="ml-auto flex items-center gap-1" aria-label="Microphone level">
                {Array.from({ length: 12 }, (_, i) => (
                  <span key={i} className={cn('h-3 w-1.5 rounded-full transition-colors', micOk && level * 12 > i ? 'bg-emerald-400' : 'bg-white/15')} />
                ))}
              </div>
            </div>
            {micOk && !heardVoice && <p className="px-1 text-xs text-white/45">Say something to test your microphone.</p>}
            <CheckRow ok={navigator.onLine} icon={Wifi} label="Internet connection" detail={navigator.onLine ? 'Connected' : 'Offline'} />
            <CheckRow ok={!!document.documentElement.requestFullscreen} icon={Maximize} label="Fullscreen" detail="The interview opens in fullscreen" />
          </div>
        </Card>

        <Card strong className="animate-in h-fit p-6">
          {!granted ? (
            <>
              <h2 className="text-lg font-semibold text-white">Step 1 · Allow camera & microphone</h2>
              <p className="mt-2 text-sm text-white/60">
                Your browser will ask for permission. The interview is recorded and shared only with {preview.company.name}'s hiring team.
              </p>
              <Button
                variant="primary"
                size="lg"
                className="mt-6 w-full"
                loading={permission === 'asking'}
                onClick={requestAccess}
                icon={<Camera className="size-4" />}
              >
                {permission === 'denied' ? 'Try again' : 'Allow camera & microphone'}
              </Button>
            </>
          ) : (
            <>
              <h2 className="text-lg font-semibold text-white">You're all set</h2>
              <p className="mt-2 text-sm text-white/60">
                {preview.jobTitle} · {preview.company.name}. When you're ready, start the interview — {INTERVIEWER_NAME} will call you right away.
              </p>
              <Button variant="primary" size="lg" className="mt-6 w-full" onClick={() => setConfirmOpen(true)} icon={<Play className="size-4" />}>
                {preview.status === 'IN_PROGRESS' ? 'Rejoin interview' : 'Continue'}
              </Button>
            </>
          )}
        </Card>
      </div>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Do you want to start the interview now?"
        description={`${INTERVIEWER_NAME}, the AI interviewer, will join a video call with you and ask questions based on your resume and the ${preview.jobTitle} role.`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmOpen(false)}>
              Not yet
            </Button>
            <Button variant="primary" disabled={!agreed} onClick={begin} icon={<Play className="size-4" />}>
              Yes, start interview
            </Button>
          </>
        }
      >
        <ul className="space-y-2.5 text-sm text-white/70">
          {[
            'Speak naturally — answer, explain your thinking, and ask for a repeat if needed.',
            'Your transcript appears live on the right side of the call.',
            'Keep your face in view. Camera off, a covered camera, or another person in frame is logged.',
            `Stay on this tab. Switching tabs is a strike — ${MAX_STRIKES} strikes ends the interview.`,
            'Once started, the interview cannot be paused.',
          ].map((r) => (
            <li key={r} className="flex gap-2.5">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-brand" />
              {r}
            </li>
          ))}
        </ul>
        <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3.5 text-sm text-white/75">
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 size-4 accent-[var(--brand)]" />
          I'll take this interview alone and consent to video, audio and screen-activity monitoring.
        </label>
      </Modal>
    </div>
  )
}

const INTERVIEWER_NAME = 'Tovia'

function CheckRow({ ok, icon: Icon, label, detail }: { ok: boolean; icon: typeof Camera; label: string; detail: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-2.5">
      <Icon className={cn('size-4', ok ? 'text-emerald-300' : 'text-amber-300')} />
      <span className="flex-1 text-sm text-white">{label}</span>
      <span className={cn('text-xs', ok ? 'text-white/45' : 'text-amber-300')}>{detail}</span>
    </div>
  )
}
