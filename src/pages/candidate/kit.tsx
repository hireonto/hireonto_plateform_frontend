import { Mic, MicOff, Send } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import type { Socket } from 'socket.io-client'
import { toast } from 'sonner'
import { Button, Card, Textarea, cn } from '../../components/ui'
import { api } from '../../lib/api'
import { connectInterview } from '../../lib/socket'

export const MAX_STRIKES = 3

export function Centered({ children }: { children: ReactNode }) {
  return <div className="flex min-h-[calc(100vh-80px)] items-center justify-center p-4">{children}</div>
}

export function Notice({ icon, title, text, action }: { icon: ReactNode; title: string; text: string; action?: ReactNode }) {
  return (
    <Card strong className="animate-in w-full max-w-md p-8 text-center">
      <div className="mx-auto grid size-16 place-items-center rounded-2xl border border-white/10 bg-white/[0.05]">{icon}</div>
      <h1 className="mt-5 text-xl font-semibold text-white">{title}</h1>
      <p className="mt-2 text-sm leading-relaxed text-white/60">{text}</p>
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </Card>
  )
}

// ---------- Interview room ----------

export interface ProctorEvent {
  eventType: string
  severity: 'info' | 'warning' | 'strike'
  payload?: Record<string, unknown>
  clientTimestamp: string
}

export interface LoggedEvent extends ProctorEvent {
  id: number
}

/**
 * Sends integrity events to the backend (socket, REST fallback), keeps a local log for the UI,
 * and lets the call forward each event to the AI interviewer via `onEvent`.
 */
export function useProctoring(interviewId: string, onTerminated: () => void, onEvent?: (e: ProctorEvent) => void) {
  const socketRef = useRef<Socket | null>(null)
  const [strikes, setStrikes] = useState(0)
  const [events, setEvents] = useState<LoggedEvent[]>([])
  const onEventRef = useRef(onEvent)
  useEffect(() => {
    onEventRef.current = onEvent
  })
  const [connected, setConnected] = useState(false)
  const terminatedRef = useRef(onTerminated)
  useEffect(() => {
    terminatedRef.current = onTerminated
  })

  useEffect(() => {
    const s = connectInterview(interviewId)
    socketRef.current = s
    s.on('connect', () => setConnected(true))
    s.on('disconnect', () => setConnected(false))
    s.on('terminated', () => terminatedRef.current())
    s.on('warning', (w: { message?: string }) => toast.warning(w.message ?? 'Connection warning'))
    const hb = setInterval(() => s.connected && s.emit('heartbeat'), 5000)
    return () => {
      clearInterval(hb)
      s.removeAllListeners()
      if (s.connected) s.disconnect()
      else s.close()
    }
  }, [interviewId])

  const report = useCallback(
    async (e: Omit<ProctorEvent, 'clientTimestamp'>) => {
      const event: ProctorEvent = { ...e, clientTimestamp: new Date().toISOString() }
      setEvents((list) => [{ ...event, id: Date.now() + Math.random() }, ...list].slice(0, 50))
      onEventRef.current?.(event)
      try {
        const s = socketRef.current
        const res: { strikeCount: number; terminated: boolean } = s?.connected
          ? await s.timeout(4000).emitWithAck('proctoring_batch', { events: [event] })
          : await api(`/interviews/${interviewId}/proctoring/events`, { body: { events: [event] }, auth: 'none' })
        setStrikes(res.strikeCount)
        if (res.terminated) terminatedRef.current()
        return res
      } catch {
        return null
      }
    },
    [interviewId],
  )

  useEffect(() => {
    // DEBUG: tab / focus proctoring disabled while testing locally.
    // const onVisibility = () => {
    //   if (document.visibilityState === 'hidden') {
    //     void report({ eventType: 'TAB_SWITCH', severity: 'strike' }).then((r) => {
    //       if (r && !r.terminated) toast.error(`Strike ${r.strikeCount} of ${MAX_STRIKES}: you left the interview tab`)
    //     })
    //   }
    // }
    // const onBlur = () => {
    //   setTimeout(() => {
    //     if (document.visibilityState === 'visible' && !document.hasFocus()) void report({ eventType: 'FOCUS_LOST', severity: 'warning' })
    //   }, 300)
    // }
    const onFullscreen = () => {
      if (!document.fullscreenElement) void report({ eventType: 'FULLSCREEN_EXIT', severity: 'warning' })
    }
    const onPaste = (e: ClipboardEvent) => {
      void report({ eventType: 'PASTE', severity: 'warning', payload: { length: e.clipboardData?.getData('text').length ?? 0 } })
    }
    // document.addEventListener('visibilitychange', onVisibility)
    // window.addEventListener('blur', onBlur)
    document.addEventListener('fullscreenchange', onFullscreen)
    document.addEventListener('paste', onPaste)
    return () => {
      // document.removeEventListener('visibilitychange', onVisibility)
      // window.removeEventListener('blur', onBlur)
      document.removeEventListener('fullscreenchange', onFullscreen)
      document.removeEventListener('paste', onPaste)
    }
  }, [report])

  return { strikes, connected, events, report }
}

export function useNow(interval = 1000) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), interval)
    return () => clearInterval(t)
  }, [interval])
  return now
}

// ---------- Answer inputs ----------

type SpeechRecognitionLike = {
  continuous: boolean
  interimResults: boolean
  lang: string
  start: () => void
  stop: () => void
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null
  onend: (() => void) | null
  onerror: ((e: { error: string }) => void) | null
}

function getRecognition(): SpeechRecognitionLike | null {
  const w = window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike }
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition
  return Ctor ? new Ctor() : null
}

export function AnswerBox({
  value,
  onChange,
  onDictated,
  onSubmit,
  busy,
}: {
  value: string
  onChange: (v: string) => void
  onDictated: () => void
  onSubmit: () => void
  busy?: boolean
}) {
  const [listening, setListening] = useState(false)
  const [interim, setInterim] = useState('')
  const rec = useRef<SpeechRecognitionLike | null>(null)
  const valueRef = useRef(value)
  useEffect(() => {
    valueRef.current = value
  })
  const supported = typeof window !== 'undefined' && !!getRecognition()

  const submit = () => {
    if (!value.trim() || busy) return
    rec.current?.stop()
    onSubmit()
  }

  const toggle = () => {
    if (listening) {
      rec.current?.stop()
      return
    }
    const r = getRecognition()
    if (!r) return
    r.continuous = true
    r.interimResults = true
    r.lang = navigator.language || 'en-US'
    r.onresult = (e) => {
      let finalText = ''
      let interimText = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i]
        if (res.isFinal) finalText += res[0].transcript
        else interimText += res[0].transcript
      }
      if (finalText) {
        const cur = valueRef.current
        onChange(`${cur}${cur && !cur.endsWith(' ') ? ' ' : ''}${finalText.trim()}`)
        onDictated()
      }
      setInterim(interimText)
    }
    r.onend = () => {
      setListening(false)
      setInterim('')
    }
    r.onerror = (e) => {
      if (e.error !== 'aborted') toast.error(`Microphone: ${e.error}`)
    }
    rec.current = r
    r.start()
    setListening(true)
  }

  useEffect(() => () => rec.current?.stop(), [])

  return (
    <Card className="p-4">
      <Textarea
        rows={4}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            submit()
          }
        }}
        placeholder="Type your answer (Enter to send, Shift+Enter for a new line), or tap the mic and speak…"
        className="border-0 bg-transparent text-[15px] focus:bg-transparent focus:shadow-none"
      />
      {interim && <p className="px-3.5 pb-2 text-sm text-white/40 italic">{interim}…</p>}
      <div className="flex items-center justify-between border-t border-white/10 px-1 pt-3">
        {supported ? (
          <button
            type="button"
            onClick={toggle}
            className={cn(
              'flex h-10 items-center gap-2 rounded-full px-4 text-sm font-medium transition-all',
              listening ? 'bg-rose-500/20 text-rose-200 ring-2 ring-rose-400/40' : 'bg-white/[0.07] text-white/80 hover:bg-white/[0.12]',
            )}
          >
            {listening ? (
              <>
                <span className="relative flex size-2.5">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-rose-400 opacity-75" />
                  <span className="relative inline-flex size-2.5 rounded-full bg-rose-400" />
                </span>
                Listening — tap to stop
              </>
            ) : (
              <>
                <Mic className="size-4" /> Speak answer
              </>
            )}
          </button>
        ) : (
          <span className="flex items-center gap-1.5 text-xs text-white/40">
            <MicOff className="size-3.5" /> Voice input isn't supported in this browser
          </span>
        )}
        <Button variant="primary" onClick={submit} disabled={!value.trim()} loading={busy} icon={<Send className="size-4" />}>
          Send
        </Button>
      </div>
    </Card>
  )
}
