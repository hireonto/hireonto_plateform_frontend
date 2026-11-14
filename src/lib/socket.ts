import { useEffect, useState } from 'react'
import { io, type Socket } from 'socket.io-client'
import { tokens } from './api'

// Dev: point at the API (CORS enabled). Empty = same origin; Vite proxies /socket.io to the backend.
const SOCKET_URL = (import.meta.env.VITE_SOCKET_URL as string | undefined) ?? ''

const SOCKET_OPTS = {
  // Polling first avoids "closed before connection" under React StrictMode + Vite WS proxy.
  transports: ['polling', 'websocket'] as ('polling' | 'websocket')[],
  reconnection: true,
  reconnectionAttempts: 8,
}

export function connectRecruiter() {
  return io(`${SOCKET_URL}/recruiter`, {
    ...SOCKET_OPTS,
    auth: { token: tokens.staff()?.accessToken },
  })
}

export function connectInterview(interviewId: string) {
  return io(`${SOCKET_URL}/interview`, {
    ...SOCKET_OPTS,
    auth: { token: tokens.candidate()?.accessToken },
    query: { interviewId },
  })
}

/** Recruiter socket for the lifetime of the calling component. */
export function useRecruiterSocket() {
  const [socket, setSocket] = useState<Socket | null>(null)
  const [connected, setConnected] = useState(false)
  useEffect(() => {
    const s = connectRecruiter()
    setSocket(s)
    s.on('connect', () => setConnected(true))
    s.on('disconnect', () => setConnected(false))
    return () => {
      s.disconnect()
    }
  }, [])
  return { socket, connected }
}
