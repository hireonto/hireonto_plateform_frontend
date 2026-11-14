import { useEffect, useRef, useState, type ReactNode } from 'react'
import { cn } from '../../components/ui'

// Two looping clips of the interviewer: one listening, one talking. Drop them in frontend/public/tovia/.
const LISTENING_SRC = '/tovia/listening.mp4'
const TALKING_SRC = '/tovia/talking.mp4'
// Voice level that counts as "talking"; held briefly so the clip doesn't flicker between words.
const TALK_LEVEL = 0.04
const HOLD_MS = 350

/**
 * Plays the talking clip while Tovia speaks and the listening clip otherwise, crossfading
 * between them. Falls back to `fallback` (the animated orb) until both clips have loaded.
 */
export function ToviaVideo({
  speaking,
  volume,
  fallback,
  nameTag,
}: {
  speaking: boolean
  volume: number
  fallback: ReactNode
  /** Shown over the video once it plays (the fallback carries its own name and status). */
  nameTag: ReactNode
}) {
  const [ready, setReady] = useState({ listening: false, talking: false })
  const [failed, setFailed] = useState(false)
  const [talking, setTalking] = useState(false)
  const lastLoud = useRef(0)

  // Agent state says when a reply is playing; the audio level adds the pauses between sentences.
  useEffect(() => {
    if (!speaking) {
      setTalking(false)
      return
    }
    const now = performance.now()
    if (volume > TALK_LEVEL) {
      lastLoud.current = now
      setTalking(true)
      return
    }
    const t = setTimeout(() => setTalking(false), Math.max(0, HOLD_MS - (now - lastLoud.current)))
    return () => clearTimeout(t)
  }, [speaking, volume])

  if (failed) return <>{fallback}</>
  const loaded = ready.listening && ready.talking

  return (
    <>
      {!loaded && fallback}
      <div className={cn('absolute inset-0 transition-opacity duration-500', loaded ? 'opacity-100' : 'opacity-0')}>
        <Clip src={LISTENING_SRC} visible={!talking} onReady={() => setReady((r) => ({ ...r, listening: true }))} onFail={() => setFailed(true)} />
        <Clip src={TALKING_SRC} visible={talking} onReady={() => setReady((r) => ({ ...r, talking: true }))} onFail={() => setFailed(true)} />
        {/* Darken the bottom so captions and badges stay readable over the video. */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/30" />
        <div className="absolute top-4 right-4">{nameTag}</div>
      </div>
    </>
  )
}

function Clip({ src, visible, onReady, onFail }: { src: string; visible: boolean; onReady: () => void; onFail: () => void }) {
  return (
    <video
      src={src}
      autoPlay
      loop
      muted
      playsInline
      preload="auto"
      onCanPlay={onReady}
      onError={onFail}
      className={cn('absolute inset-0 size-full object-cover transition-opacity duration-200', visible ? 'opacity-100' : 'opacity-0')}
    />
  )
}
