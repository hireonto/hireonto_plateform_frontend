import {
  RoomAudioRenderer,
  RoomContext,
  StartAudio,
  TrackToggle,
  useConnectionQualityIndicator,
  useConnectionState,
  useIsSpeaking,
  useLocalParticipant,
  useRoomContext,
  useTrackVolume,
  useTranscriptions,
  useVoiceAssistant,
} from '@livekit/components-react'
import { ConnectionQuality, ConnectionState, DisconnectReason, LocalAudioTrack, Room, RoomEvent, Track } from 'livekit-client'
import { AlertTriangle, CameraOff, CheckCircle2, Loader2, MessageSquareText, PhoneOff, RefreshCw, ShieldAlert, ShieldCheck, Sparkles, WifiOff } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from 'react'
import { toast } from 'sonner'
import { Avatar, Badge, Button, Card, Confirm, cn } from '../../components/ui'
import { api, errMsg, tokens } from '../../lib/api'
import { countdown, humanize } from '../../lib/format'
import type { InterviewPreview } from '../../lib/types'
import { AnswerBox, Centered, MAX_STRIKES, Notice, useNow, useProctoring, type LoggedEvent, type ProctorEvent } from './kit'
import { AgentBot } from '../../components/AgentBot'
import { ToviaVideo } from './ToviaVideo'
import { VISION_LABEL, useVisionProctor, type VisionEvent, type VisionState } from './vision'

interface Turn {
  role: 'interviewer' | 'candidate'
  text: string
}

type StartResult = { mode: 'voice'; url: string; token: string; roomName: string } | { mode: 'chat'; history: Turn[]; done: boolean }

const INTERVIEWER = 'Tovia'

const CANDIDATE_NOTICE: Record<VisionEvent['eventType'], string> = {
  CAMERA_OFF: 'Your camera is off — turn it back on to continue.',
  CAMERA_BLOCKED: 'Your camera looks covered — please uncover it.',
  NO_FACE: "We can't see your face — please stay in front of the camera.",
  MULTIPLE_FACES: 'Another person is visible — the interview must be taken alone.',
}

export function ConversationRoom({
  camera,
  preview,
  onFinished,
  onTerminated,
}: {
  camera: MediaStream | null
  preview: InterviewPreview
  onFinished: () => void
  onTerminated: () => void
}) {
  const interviewId = tokens.candidate()!.interviewId
  const now = useNow()
  // The call sets this so every integrity event also reaches the AI interviewer over the data channel.
  const forward = useRef<((e: ProctorEvent) => void) | null>(null)
  const { strikes, connected, events, report } = useProctoring(interviewId, onTerminated, (e) => forward.current?.(e))
  const vision = useVisionProctor(camera, (e) => {
    void report(e)
    const msg = CANDIDATE_NOTICE[e.eventType]
    if (e.severity === 'strike') toast.error(msg)
    else toast.warning(msg)
  })
  const [start, setStart] = useState<StartResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  // Set when the call drops for a reason other than the candidate or Tovia ending it.
  const [dropped, setDropped] = useState(false)
  const [rejoining, setRejoining] = useState(false)

  const started = useRef(false)
  const loadStart = useCallback(() => {
    return api<StartResult>(`/sessions/${interviewId}/conversation/start`, { method: 'POST', auth: 'candidate' })
      .then((s) => {
        setStart(s)
        setDropped(false)
      })
      .catch((e) => setError(errMsg(e)))
  }, [interviewId])

  // Tovia waits a minute for a dropped candidate, so rejoining gets a fresh token for the same room.
  const rejoin = () => {
    setRejoining(true)
    void loadStart().finally(() => setRejoining(false))
  }

  useEffect(() => {
    // Starting has side effects (status change, question plan, voice token) — run it once per mount.
    if (started.current) return
    started.current = true
    void loadStart()
  }, [loadStart])

  const finish = useCallback(() => {
    tokens.setCandidate(null)
    onFinished()
  }, [onFinished])

  if (error)
    return (
      <Centered>
        <Notice icon={<AlertTriangle className="size-7 text-amber-300" />} title="Couldn't start the interview" text={error} />
      </Centered>
    )
  if (!start)
    return (
      <Centered>
        <div className="text-center">
          <Loader2 className="mx-auto size-7 animate-spin text-brand" />
          <p className="mt-3 text-sm text-white/70">{INTERVIEWER} is reading your resume and the job description…</p>
          <p className="mt-1 text-xs text-white/40">Preparing questions just for you. This takes a few seconds.</p>
        </div>
      </Centered>
    )

  const header = (
    <CallHeader mode={start.mode} strikes={strikes} connected={connected} remaining={new Date(preview.windowEnd).getTime() - now} vision={vision} />
  )

  if (start.mode === 'voice') {
    return (
      <div className="mx-auto max-w-[1400px] px-4 pb-6 sm:px-6">
        {header}
        {dropped ? (
          <Centered>
            <Notice
              icon={<WifiOff className="size-7 text-amber-300" />}
              title="You were disconnected"
              text={`Your connection dropped. ${INTERVIEWER} will wait about a minute — rejoin now to continue where you left off.`}
              action={
                <Button icon={<RefreshCw className="size-4" />} loading={rejoining} onClick={rejoin}>
                  Rejoin the call
                </Button>
              }
            />
          </Centered>
        ) : (
          <CallRoom key={start.token} url={start.url} token={start.token} media={camera} onEnded={finish} onDropped={() => setDropped(true)}>
            <RoomAudioRenderer />
            <VideoCall interviewId={interviewId} camera={camera} vision={vision} events={events} forward={forward} report={report} />
          </CallRoom>
        )}
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 sm:px-8">
      {header}
      <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0">
          <ChatInterview interviewId={interviewId} initial={start.history} onDone={finish} />
        </div>
        <aside className="space-y-4">
          <SelfView camera={camera} vision={vision} className="aspect-[4/3]" />
          <IntegrityPanel events={events} />
        </aside>
      </div>
    </div>
  )
}

// ---------- Shared pieces ----------

function CallHeader({
  mode,
  strikes,
  connected,
  remaining,
  vision,
}: {
  mode: 'voice' | 'chat'
  strikes: number
  connected: boolean
  remaining: number
  vision: VisionState
}) {
  const v = VISION_LABEL[vision]
  return (
    <div className="glass sticky top-3 z-20 mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
      <div className="flex items-center gap-3">
        <span className="relative flex size-2.5">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-rose-400 opacity-75" />
          <span className="relative inline-flex size-2.5 rounded-full bg-rose-500" />
        </span>
        <div>
          <div className="text-sm font-semibold text-white">AI interview with {INTERVIEWER}</div>
          <div className="text-[11px] text-white/45">{mode === 'voice' ? 'Live video call · recorded' : 'Chat interview · recorded'}</div>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-4 text-sm">
        <Badge tone={v.ok ? 'green' : 'red'} dot>
          {v.text}
        </Badge>
        <div className="flex items-center gap-1.5" title="Integrity strikes">
          <ShieldAlert className={cn('size-4', strikes ? 'text-rose-300' : 'text-white/40')} />
          {Array.from({ length: MAX_STRIKES }, (_, i) => (
            <span key={i} className={cn('h-1.5 w-3 rounded-full', i < strikes ? 'bg-rose-400' : 'bg-white/15')} />
          ))}
        </div>
        <span className={cn('flex items-center gap-1.5 text-xs', connected ? 'text-emerald-300' : 'text-amber-300')}>
          <span className={cn('size-1.5 rounded-full', connected ? 'bg-emerald-400' : 'bg-amber-400')} /> {connected ? 'Secure' : 'Reconnecting'}
        </span>
        <span className="hidden text-xs text-white/50 md:inline">
          Window closes in <b className="text-white/80">{countdown(remaining)}</b>
        </span>
      </div>
    </div>
  )
}

function SelfView({ camera, vision, className }: { camera: MediaStream | null; vision: VisionState; className?: string }) {
  const attach = useCallback(
    (el: HTMLVideoElement | null) => {
      if (el && camera && el.srcObject !== camera) el.srcObject = camera
    },
    [camera],
  )
  const v = VISION_LABEL[vision]
  return (
    <div
      className={cn('relative overflow-hidden rounded-2xl border-2 bg-black/50 transition-colors', v.ok ? 'border-white/15' : 'border-rose-400/80', className)}
    >
      {camera ? (
        <video ref={attach} autoPlay muted playsInline className="size-full -scale-x-100 object-cover" />
      ) : (
        <div className="grid size-full place-items-center">
          <CameraOff className="size-8 text-white/25" />
        </div>
      )}
      <div className="absolute top-2 left-2">
        <Badge tone="red" dot className="animate-pulse">
          REC
        </Badge>
      </div>
      <div className="absolute inset-x-2 bottom-2 flex items-center justify-between">
        <span className="rounded-md bg-black/50 px-2 py-0.5 text-[11px] text-white backdrop-blur">You</span>
        {!v.ok && <span className="rounded-md bg-rose-500/80 px-2 py-0.5 text-[11px] font-medium text-white">{v.text}</span>}
      </div>
    </div>
  )
}

const EVENT_TEXT: Record<string, string> = {
  TAB_SWITCH: 'Left the interview tab',
  FOCUS_LOST: 'Window lost focus',
  FULLSCREEN_EXIT: 'Exited fullscreen',
  PASTE: 'Pasted text',
  CAMERA_OFF: 'Camera turned off',
  CAMERA_BLOCKED: 'Camera covered',
  NO_FACE: 'Face not visible',
  MULTIPLE_FACES: 'Another person in view',
  MIC_MUTED: 'Microphone muted',
}

function IntegrityPanel({ events, className }: { events: LoggedEvent[]; className?: string }) {
  return (
    <Card className={cn('p-4', className)}>
      <div className="mb-2 flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-xs font-medium text-white/80">
          <ShieldCheck className="size-4 text-brand" /> Integrity monitor
        </span>
        <span className="text-[11px] text-white/40">{events.length} events</span>
      </div>
      {events.length === 0 ? (
        <p className="flex items-center gap-1.5 text-xs text-emerald-300/80">
          <CheckCircle2 className="size-3.5" /> All good so far
        </p>
      ) : (
        <ul className="max-h-40 space-y-1.5 overflow-y-auto">
          {events.map((e) => (
            <li key={e.id} className="flex items-center justify-between gap-2 text-xs">
              <span className={cn(e.severity === 'strike' ? 'text-rose-300' : 'text-amber-200/90')}>{EVENT_TEXT[e.eventType] ?? humanize(e.eventType)}</span>
              <span className="shrink-0 text-white/35 tabular-nums">
                {new Date(e.clientTimestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

// ---------- Video call (LiveKit / WebRTC) ----------

// Reasons a call is over for good; anything else (network, server restart) is a drop the candidate can rejoin.
const ENDED = new Set([DisconnectReason.CLIENT_INITIATED, DisconnectReason.ROOM_DELETED, DisconnectReason.PARTICIPANT_REMOVED])

/**
 * Owns the LiveKit room, the way voicebot-frontend's LiveKitTransport does:
 * the mic + camera captured in the system check are published alongside connect()
 * (they ride the initial negotiation instead of a second one), a mic that disappears
 * is re-acquired, and a disconnect is classified as "ended" or "dropped".
 */
function CallRoom({
  url,
  token,
  media,
  onEnded,
  onDropped,
  children,
}: {
  url: string
  token: string
  media: MediaStream | null
  onEnded: () => void
  onDropped: () => void
  children: ReactNode
}) {
  const [room, setRoom] = useState<Room | null>(null)
  const handlers = useRef({ onEnded, onDropped })
  useEffect(() => {
    handlers.current = { onEnded, onDropped }
  })

  useEffect(() => {
    // A fresh Room per run: React's dev double-mount disconnects the first one, and its late
    // "client initiated" disconnect must not be mistaken for the candidate ending the call.
    const room = new Room({
      adaptiveStream: true,
      dynacast: true,
      audioCaptureDefaults: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
      // DTX skips silent packets; RED adds redundancy so a lossy link doesn't clip the candidate's words.
      publishDefaults: { dtx: true, red: true },
    })
    setRoom(room)
    let left = false
    const onDisconnected = (reason?: DisconnectReason) => {
      if (left) return
      if (reason !== undefined && ENDED.has(reason)) handlers.current.onEnded()
      else handlers.current.onDropped()
    }
    room.on(RoomEvent.Disconnected, onDisconnected)

    const connecting = room.connect(url, token)
    // Clones, because the room stops the tracks it published when it disconnects,
    // and the face check keeps watching the original camera stream.
    const mic = media?.getAudioTracks()[0]?.clone()
    const cam = media?.getVideoTracks()[0]?.clone()
    const publishes = [
      mic && room.localParticipant.publishTrack(mic, { source: Track.Source.Microphone, name: 'microphone' }),
      cam && room.localParticipant.publishTrack(cam, { source: Track.Source.Camera, name: 'camera' }),
    ]
    // Once this run is cleaned up, its aborted connect/publish is expected, not a failure.
    connecting.catch((e) => {
      if (left) return
      toast.error(`Couldn't connect the call: ${errMsg(e)}`)
      handlers.current.onDropped()
    })
    publishes.forEach((p, i) =>
      p?.catch((e) => {
        if (!left) toast.error(`Couldn't share your ${i === 0 ? 'microphone' : 'camera'}: ${errMsg(e)}`)
      }),
    )

    // An unplugged headset ends the mic track; pick up whatever the browser now defaults to.
    const reacquireMic = () => {
      const track = room.localParticipant.getTrackPublication(Track.Source.Microphone)?.track
      if (track instanceof LocalAudioTrack && track.mediaStreamTrack.readyState === 'ended') {
        void track.restartTrack().catch(() => toast.error('Your microphone was disconnected — plug it back in.'))
      }
    }
    navigator.mediaDevices.addEventListener('devicechange', reacquireMic)

    return () => {
      // Unmounting (or React's dev double-mount) is not the candidate ending the call.
      left = true
      navigator.mediaDevices.removeEventListener('devicechange', reacquireMic)
      room.off(RoomEvent.Disconnected, onDisconnected)
      void room.disconnect()
    }
  }, [url, token, media])

  if (!room) return null
  return <RoomContext.Provider value={room}>{children}</RoomContext.Provider>
}

const STATE_LABEL: Record<string, string> = {
  connecting: `${INTERVIEWER} is joining the call…`,
  initializing: `${INTERVIEWER} is joining the call…`,
  'pre-connect-buffering': `${INTERVIEWER} is joining the call…`,
  listening: 'Listening to you',
  thinking: 'Thinking…',
  speaking: 'Speaking',
  idle: 'Waiting',
  disconnected: `Waiting for ${INTERVIEWER} to join…`,
  failed: 'Connection failed',
}

function VideoCall({
  interviewId,
  camera,
  vision,
  events,
  forward,
  report,
}: {
  interviewId: string
  camera: MediaStream | null
  vision: VisionState
  events: LoggedEvent[]
  forward: MutableRefObject<((e: ProctorEvent) => void) | null>
  report: (e: Omit<ProctorEvent, 'clientTimestamp'>) => Promise<unknown>
}) {
  const room = useRoomContext()
  const connection = useConnectionState()
  const { localParticipant, isMicrophoneEnabled } = useLocalParticipant()
  const { state, audioTrack, agent } = useVoiceAssistant()
  const volume = useTrackVolume(audioTrack)
  const transcriptions = useTranscriptions()
  const [ending, setEnding] = useState(false)
  const [agentWaitHint, setAgentWaitHint] = useState(false)
  const [startedAt] = useState(() => Date.now())
  const now = useNow()

  useEffect(() => {
    if (agent || connection !== ConnectionState.Connected) {
      setAgentWaitHint(false)
      return
    }
    const t = setTimeout(() => setAgentWaitHint(true), 8_000)
    return () => clearTimeout(t)
  }, [agent, connection])

  // Re-dispatch Tovia if the worker restarted — do not refresh the token (that disconnects the room).
  useEffect(() => {
    if (agent || connection !== ConnectionState.Connected) return
    let attempts = 0
    const dispatch = () => {
      attempts += 1
      void api(`/sessions/${interviewId}/conversation/ensure-agent`, { method: 'POST', auth: 'candidate' }).catch(() => {})
    }
    dispatch()
    const interval = setInterval(() => {
      if (agent || attempts >= 8) {
        clearInterval(interval)
        return
      }
      dispatch()
    }, 4000)
    return () => clearInterval(interval)
  }, [agent, connection, interviewId])

  const speaking = useIsSpeaking(localParticipant)
  const { quality } = useConnectionQualityIndicator({ participant: localParticipant })

  // Tell Tovia first, so she completes the interview now rather than waiting for a rejoin.
  const endCall = async () => {
    await localParticipant
      .publishData(new TextEncoder().encode(JSON.stringify({ type: 'end_interview' })), { reliable: true, topic: 'control' })
      .catch(() => {})
    await room.disconnect()
  }

  // Integrity events go to the AI interviewer, which can react out loud.
  useEffect(() => {
    if (connection !== ConnectionState.Connected) return
    const encoder = new TextEncoder()
    forward.current = (e) => {
      void localParticipant.publishData(encoder.encode(JSON.stringify(e)), { reliable: true, topic: 'proctoring' }).catch(() => {})
    }
    return () => {
      forward.current = null
    }
  }, [connection, localParticipant, forward])

  // A mic left muted is logged (once per mute, after a grace period).
  useEffect(() => {
    if (isMicrophoneEnabled || connection !== ConnectionState.Connected) return
    const t = setTimeout(() => void report({ eventType: 'MIC_MUTED', severity: 'warning' }), 8000)
    return () => clearTimeout(t)
  }, [isMicrophoneEnabled, connection, report])

  const lines = useMemo(() => toTurns(transcriptions, localParticipant.identity), [transcriptions, localParticipant.identity])
  const caption = [...lines].reverse().find((l) => !l.mine)?.segments.at(-1)?.text
  const prompts = lines.filter((l) => !l.mine).length
  const scale = 1 + Math.min(0.35, volume * 1.6)

  return (
    <>
      <div className="grid gap-4 lg:h-[calc(100vh-190px)] lg:min-h-[560px] lg:grid-cols-[1fr_380px]">
        {/* Stage */}
        <div className="flex min-h-[520px] flex-col gap-3">
          <Card strong className="relative flex flex-1 flex-col items-center justify-center overflow-hidden">
            <ToviaVideo
              speaking={state === 'speaking'}
              volume={volume}
              nameTag={
                <span className="flex items-center gap-2 rounded-full bg-black/55 px-3 py-1.5 text-xs text-white backdrop-blur-md">
                  <span className={cn('size-2 rounded-full', state === 'speaking' ? 'animate-pulse bg-emerald-400' : 'bg-white/50')} />
                  <span className="font-medium">{INTERVIEWER}</span>
                  <span className="text-white/60">· {agent ? (STATE_LABEL[state] ?? state) : STATE_LABEL.disconnected}</span>
                </span>
              }
              fallback={
                <>
                  <div className="brand-gradient pointer-events-none absolute -top-40 left-1/2 size-[520px] -translate-x-1/2 rounded-full opacity-15 blur-3xl" />
                  <div className="relative grid size-44 place-items-center">
                    <span className="absolute inset-0 rounded-full bg-brand/20 transition-transform duration-100" style={{ transform: `scale(${scale * 1.15})` }} />
                    <span className="absolute inset-3 rounded-full bg-brand/25 transition-transform duration-100" style={{ transform: `scale(${scale})` }} />
                    <div className="relative grid size-32 place-items-center rounded-full bg-gradient-to-br from-[#1e1b4b] to-[#3b0764] shadow-[0_0_80px_-10px_var(--brand)] ring-1 ring-violet-400/40">
                      <AgentBot agent="tovia" className="size-28" />
                    </div>
                  </div>
                  <div className="relative mt-6 text-xl font-semibold text-white">{INTERVIEWER}</div>
                  <div className="relative mt-1 flex items-center gap-2 text-sm text-white/55">
                    {state === 'thinking' && <Loader2 className="size-3.5 animate-spin" />}
                    {agent ? (STATE_LABEL[state] ?? state) : STATE_LABEL.disconnected}
                  </div>
                </>
              }
            />
            <StartAudio label="Tap here to hear Tovia (required)" className="relative mt-4 rounded-xl bg-brand/80 px-5 py-2.5 text-sm font-medium text-white shadow-lg" />
            {!agent && connection === ConnectionState.Connected && (
              <p className="relative mt-2 text-center text-xs text-white/50">First join can take up to 15 seconds while Tovia starts.</p>
            )}
            {agentWaitHint && (
              <p className="relative mt-3 max-w-md text-center text-xs text-amber-200/90">
                Still waiting… Tap the button above to enable sound, then wait a few seconds. If it persists, run{' '}
                <code className="text-amber-100">npm run dev:stack</code> once and refresh.
              </p>
            )}

            {caption && (
              <div className="absolute inset-x-6 bottom-6 max-w-3xl rounded-2xl bg-black/55 px-5 py-3 text-center text-[15px] leading-relaxed text-white backdrop-blur-md sm:right-[260px]">
                {caption}
              </div>
            )}

            <div className="absolute right-4 bottom-4 w-36 sm:w-56">

              <SelfView camera={camera} vision={vision} className="aspect-[4/3]" />

            </div>
            <div className="absolute top-4 left-4 flex gap-2">
              <Badge tone="neutral">{countdown(now - startedAt)} elapsed</Badge>
              <Badge tone={connection === ConnectionState.Connected ? 'green' : 'amber'} dot>

                {connection === ConnectionState.Connected ? 'WebRTC connected' : humanize(connection)}

              </Badge>
              {prompts > 0 && <Badge tone="brand">{prompts} prompts</Badge>}
              {QUALITY[quality] && (
                <Badge tone={QUALITY[quality].tone} dot>
                  {QUALITY[quality].text}
                </Badge>
              )}
            </div>
            {connection === ConnectionState.Reconnecting && (
              <div className="absolute top-14 left-4 flex items-center gap-2 rounded-xl bg-amber-500/20 px-3 py-1.5 text-xs text-amber-100">
                <Loader2 className="size-3.5 animate-spin" /> Network hiccup — reconnecting…
              </div>
            )}
          </Card>

          <div className="glass flex items-center justify-center gap-3 rounded-2xl p-3">
            <TrackToggle
              source={Track.Source.Microphone}
              showIcon
              className={cn(
                'flex h-11 items-center gap-2 rounded-full px-5 text-sm font-medium transition-colors',
                isMicrophoneEnabled ? 'bg-white/10 text-white hover:bg-white/15' : 'bg-rose-500/80 text-white',
              )}
            >
              {isMicrophoneEnabled ? 'Mute' : 'Unmute'}
            </TrackToggle>
            <MicStatus enabled={isMicrophoneEnabled} speaking={speaking} />
            <Button variant="danger" className="h-11 rounded-full px-6" icon={<PhoneOff className="size-4" />} onClick={() => setEnding(true)}>
              End interview
            </Button>
          </div>
        </div>

        {/* Right rail */}
        <div className="flex min-h-0 flex-col gap-4">
          <Card className="flex min-h-[320px] flex-1 flex-col overflow-hidden">
            <div className="flex items-center gap-2 border-b border-white/10 px-5 py-3 text-sm font-medium text-white">
              <MessageSquareText className="size-4 text-white/50" /> Conversation transcript
            </div>
            <Transcript lines={lines} thinking={state === 'thinking'} />
          </Card>
          <IntegrityPanel events={events} />
        </div>
      </div>

      <Confirm
        open={ending}
        onClose={() => setEnding(false)}
        danger
        title="End the interview now?"
        description="Your answers so far will be submitted. You can't rejoin afterwards."
        confirmLabel="End interview"
        onConfirm={() => void endCall()}
      />
    </>
  )
}

const QUALITY: Partial<Record<ConnectionQuality, { text: string; tone: 'green' | 'amber' | 'red' }>> = {
  [ConnectionQuality.Excellent]: { text: 'Network good', tone: 'green' },
  [ConnectionQuality.Good]: { text: 'Network good', tone: 'green' },
  [ConnectionQuality.Poor]: { text: 'Weak network', tone: 'amber' },
  [ConnectionQuality.Lost]: { text: 'Network lost', tone: 'red' },
}

function MicStatus({ enabled, speaking }: { enabled: boolean; speaking: boolean }) {
  let look = { text: 'Mic on', chip: 'text-white/55', dot: 'bg-emerald-400' }
  if (!enabled) look = { text: 'Muted', chip: 'text-rose-200', dot: 'bg-rose-400' }
  else if (speaking) look = { text: "You're speaking", chip: 'bg-brand/20 text-white', dot: 'animate-pulse bg-brand' }
  return (
    <span className={cn('hidden h-11 items-center gap-2 rounded-full px-4 text-xs sm:flex', look.chip)} aria-live="polite">
      <span className={cn('size-2 rounded-full', look.dot)} />
      {look.text}
    </span>
  )
}

interface Segment {
  id: string
  text: string
  final: boolean
}
interface TurnBubble {
  id: string
  mine: boolean
  segments: Segment[]
}

/**
 * The agent sends one text stream per segment: Tovia's are synced to her audio, the
 * candidate's are updated while they talk and marked final at the end. A turn often spans
 * several segments, so consecutive ones from the same speaker are grouped into one bubble.
 */
function toTurns(streams: ReturnType<typeof useTranscriptions>, me: string): TurnBubble[] {
  const turns: TurnBubble[] = []
  for (const s of streams) {
    const text = s.text.trim()
    if (!text) continue
    const mine = s.participantInfo.identity === me
    const segment = { id: s.streamInfo.id, text, final: s.streamInfo.attributes?.['lk.transcription_final'] !== 'false' }
    const last = turns.at(-1)
    if (last && last.mine === mine) last.segments.push(segment)
    else turns.push({ id: segment.id, mine, segments: [segment] })
  }
  return turns
}

function Transcript({ lines, thinking }: { lines: TurnBubble[]; thinking: boolean }) {
  const bottom = useRef<HTMLDivElement>(null)
  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [lines, thinking])
  return (
    <div className="flex-1 space-y-3 overflow-y-auto p-4">
      {!lines.length && !thinking && <p className="text-sm text-white/40">The conversation will appear here as you talk.</p>}
      {lines.map((l) => (
        <TranscriptLine key={l.id} mine={l.mine}>
          {l.segments.map((s, i) => (
            // Words the speech recognizer may still revise are shown dimmed until they settle.
            <span key={s.id} className={cn(!s.final && 'text-white/50 italic')}>
              {i > 0 && ' '}
              {s.text}
            </span>
          ))}
        </TranscriptLine>
      ))}
      {thinking && (
        <TranscriptLine mine={false}>
          <span className="flex items-center gap-1 py-1" aria-label={`${INTERVIEWER} is thinking`}>
            {[0, 150, 300].map((d) => (
              <span key={d} className="size-1.5 animate-bounce rounded-full bg-white/50" style={{ animationDelay: `${d}ms` }} />
            ))}
          </span>
        </TranscriptLine>
      )}
      <div ref={bottom} />
    </div>
  )
}

function TranscriptLine({ mine, children }: { mine: boolean; children: ReactNode }) {
  return (
    <div className={cn('flex gap-2.5', mine && 'flex-row-reverse')}>
      <Avatar text={mine ? 'You' : 'M'} className="size-7 shrink-0 rounded-full text-[9px]" />
      <div
        className={cn(
          'max-w-[85%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed',
          mine ? 'rounded-tr-md bg-brand/25 text-white' : 'rounded-tl-md border border-white/10 bg-white/[0.05] text-white/85',
        )}
      >
        {children}
      </div>
    </div>
  )
}

// ---------- Chat mode (fallback when the voice agent isn't available) ----------

function ChatInterview({ interviewId, initial, onDone }: { interviewId: string; initial: Turn[]; onDone: () => void }) {
  const [turns, setTurns] = useState<Turn[]>(initial)
  const [draft, setDraft] = useState('')
  const [thinking, setThinking] = useState(false)
  const [done, setDone] = useState(false)
  const bottom = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [turns, thinking])

  async function send() {
    const message = draft.trim()
    if (!message || thinking) return
    setTurns((t) => [...t, { role: 'candidate', text: message }])
    setDraft('')
    setThinking(true)
    try {
      const res = await api<{ reply: string; done: boolean }>(`/sessions/${interviewId}/conversation/chat`, {
        body: { message },
        auth: 'candidate',
      })
      setTurns((t) => [...t, { role: 'interviewer', text: res.reply }])
      if (res.done) setDone(true)
    } catch (e) {
      // Put the message back so the candidate doesn't lose it.
      setTurns((t) => t.slice(0, -1))
      setDraft(message)
      toast.error(errMsg(e))
    } finally {
      setThinking(false)
    }
  }

  return (
    <div className="space-y-4">
      <Card strong className="flex h-[calc(100vh-330px)] min-h-[360px] flex-col overflow-hidden">
        <div className="flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
          {turns.map((t, i) => (
            <Bubble key={i} turn={t} />
          ))}
          {thinking && (
            <div className="flex items-end gap-2.5">
              <Avatar text="M" className="size-8 rounded-full" />
              <div className="flex gap-1 rounded-2xl rounded-bl-md border border-white/10 bg-white/[0.06] px-4 py-3.5">
                {[0, 1, 2].map((i) => (
                  <span key={i} className="size-1.5 animate-bounce rounded-full bg-white/60" style={{ animationDelay: `${i * 150}ms` }} />
                ))}
              </div>
            </div>
          )}
          <div ref={bottom} />
        </div>
      </Card>
      {done ? (
        <Card className="flex flex-col items-center gap-3 p-6 text-center sm:flex-row sm:text-left">
          <Sparkles className="size-6 shrink-0 text-brand" />
          <div className="flex-1 text-sm text-white/70">That's the end of the interview. Submit to send your responses to the hiring team.</div>
          <Button variant="primary" onClick={onDone}>
            Submit interview
          </Button>
        </Card>
      ) : (
        <AnswerBox value={draft} onChange={setDraft} onDictated={() => {}} onSubmit={send} busy={thinking} />
      )}
    </div>
  )
}

function Bubble({ turn }: { turn: Turn }) {
  const ai = turn.role === 'interviewer'
  return (
    <div className={cn('animate-in flex items-end gap-2.5', !ai && 'flex-row-reverse')}>
      {ai ? <Avatar text="M" className="size-8 rounded-full" /> : <Avatar text="You" className="size-8 rounded-full text-[9px]" />}
      <div
        className={cn(
          'max-w-[80%] rounded-2xl px-4 py-2.5 text-[15px] leading-relaxed whitespace-pre-wrap',
          ai ? 'rounded-bl-md border border-white/10 bg-white/[0.06] text-white' : 'brand-gradient rounded-br-md text-white',
        )}
      >
        {turn.text}
      </div>
    </div>
  )
}
