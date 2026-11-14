import { FaceDetector, FilesetResolver } from '@mediapipe/tasks-vision'
import { useEffect, useRef, useState } from 'react'

export type VisionState = 'loading' | 'ok' | 'camera_off' | 'camera_blocked' | 'no_face' | 'multiple_faces'

export interface VisionEvent {
  eventType: 'CAMERA_OFF' | 'CAMERA_BLOCKED' | 'NO_FACE' | 'MULTIPLE_FACES'
  severity: 'warning' | 'strike'
  payload?: Record<string, unknown>
}

const EVENT: Record<Exclude<VisionState, 'loading' | 'ok'>, VisionEvent> = {
  camera_off: { eventType: 'CAMERA_OFF', severity: 'strike' },
  camera_blocked: { eventType: 'CAMERA_BLOCKED', severity: 'strike' },
  no_face: { eventType: 'NO_FACE', severity: 'warning' },
  multiple_faces: { eventType: 'MULTIPLE_FACES', severity: 'strike' },
}

// How many consecutive 1s samples a state must hold before it counts (avoids blinks / glitches).
const CONFIRM: Record<string, number> = { camera_off: 2, camera_blocked: 3, no_face: 4, multiple_faces: 2 }
// While a bad state persists, report it again this often — repeated events escalate on the server.
const REPEAT_MS = 20_000

let detectorPromise: Promise<FaceDetector> | null = null
function loadDetector() {
  detectorPromise ??= FilesetResolver.forVisionTasks('/mediapipe/wasm').then((vision) =>
    FaceDetector.createFromOptions(vision, {
      baseOptions: { modelAssetPath: '/mediapipe/blaze_face_short_range.tflite', delegate: 'GPU' },
      runningMode: 'VIDEO',
      minDetectionConfidence: 0.55,
    }),
  )
  return detectorPromise
}

/** Watches the candidate's camera and reports integrity events. */
export function useVisionProctor(stream: MediaStream | null, report: (e: VisionEvent) => void, enabled = true) {
  const [state, setState] = useState<VisionState>(stream ? 'loading' : 'camera_off')
  const reportRef = useRef(report)
  useEffect(() => {
    reportRef.current = report
  })

  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    let detector: FaceDetector | null = null
    const video = document.createElement('video')
    video.muted = true
    video.playsInline = true
    const canvas = document.createElement('canvas')
    canvas.width = 32
    canvas.height = 24
    const ctx2d = canvas.getContext('2d', { willReadFrequently: true })
    const track = stream?.getVideoTracks()[0]
    if (stream) {
      video.srcObject = stream
      void video.play().catch(() => {})
    }

    let candidate: VisionState = 'loading'
    let streak = 0
    let confirmed: VisionState = 'loading'
    let lastReport = 0

    loadDetector()
      .then((d) => {
        detector = d
      })
      .catch(() => {
        /* face model unavailable — camera-off / blocked checks still run */
      })

    const sample = (): VisionState => {
      if (!track || track.readyState === 'ended' || !track.enabled || track.muted) return 'camera_off'
      if (video.readyState < 2 || !ctx2d) return confirmed
      ctx2d.drawImage(video, 0, 0, canvas.width, canvas.height)
      const px = ctx2d.getImageData(0, 0, canvas.width, canvas.height).data
      let sum = 0
      for (let i = 0; i < px.length; i += 4) sum += px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114
      if (sum / (px.length / 4) < 14) return 'camera_blocked'
      if (!detector) return 'ok'
      const faces = detector.detectForVideo(video, performance.now()).detections.length
      if (faces === 0) return 'no_face'
      if (faces > 1) return 'multiple_faces'
      return 'ok'
    }

    const timer = setInterval(() => {
      if (cancelled) return
      const now = sample()
      streak = now === candidate ? streak + 1 : 1
      candidate = now
      if (now === 'ok') {
        if (confirmed !== 'ok') {
          confirmed = 'ok'
          setState('ok')
        }
        return
      }
      if (streak < (CONFIRM[now] ?? 2)) return
      const t = Date.now()
      if (confirmed !== now || t - lastReport > REPEAT_MS) {
        const base = EVENT[now as keyof typeof EVENT]
        reportRef.current({ ...base, payload: { repeated: confirmed === now } })
        lastReport = t
      }
      if (confirmed !== now) {
        confirmed = now
        setState(now)
      }
    }, 1000)

    return () => {
      cancelled = true
      clearInterval(timer)
      video.srcObject = null
    }
  }, [stream, enabled])

  return state
}

export const VISION_LABEL: Record<VisionState, { text: string; ok: boolean }> = {
  loading: { text: 'Starting face check…', ok: true },
  ok: { text: 'Face detected', ok: true },
  camera_off: { text: 'Camera is off', ok: false },
  camera_blocked: { text: 'Camera is covered', ok: false },
  no_face: { text: 'Face not visible', ok: false },
  multiple_faces: { text: 'More than one person', ok: false },
}
