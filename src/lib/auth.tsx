import { useQuery, useQueryClient } from '@tanstack/react-query'
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, authEvents, tokens } from './api'
import { applyBrand } from './format'
import type { AuthTokens, Me, UserRole } from './types'

interface AuthState {
  me: Me | undefined
  loading: boolean
  signedIn: boolean
  login: (email: string, password: string) => Promise<void>
  adoptTokens: (t: AuthTokens) => void
  logout: () => void
  role: UserRole | undefined
  canEdit: boolean
  isAdmin: boolean
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient()
  const [signedIn, setSignedIn] = useState(() => tokens.staff() != null)

  const meQuery = useQuery({
    queryKey: ['me'],
    queryFn: () => api<Me>('/users/me'),
    enabled: signedIn,
    staleTime: 5 * 60_000,
  })

  const logout = useCallback(() => {
    tokens.setStaff(null)
    setSignedIn(false)
    qc.clear()
    applyBrand()
  }, [qc])

  useEffect(() => {
    const onLogout = () => logout()
    authEvents.addEventListener('logout', onLogout)
    return () => authEvents.removeEventListener('logout', onLogout)
  }, [logout])

  useEffect(() => {
    if (meQuery.data) applyBrand(meQuery.data.company.primaryColor, meQuery.data.company.secondaryColor)
  }, [meQuery.data])

  const adoptTokens = useCallback(
    (t: AuthTokens) => {
      tokens.setStaff({ accessToken: t.accessToken, refreshToken: t.refreshToken })
      qc.removeQueries({ queryKey: ['me'] })
      setSignedIn(true)
    },
    [qc],
  )

  const login = useCallback(
    async (email: string, password: string) => {
      const t = await api<AuthTokens>('/auth/staff/login', { body: { email, password }, auth: 'none' })
      adoptTokens(t)
    },
    [adoptTokens],
  )

  const value = useMemo<AuthState>(() => {
    const role = meQuery.data?.role
    return {
      me: meQuery.data,
      loading: signedIn && meQuery.isPending,
      signedIn,
      login,
      adoptTokens,
      logout,
      role,
      canEdit: role === 'ADMIN' || role === 'RECRUITER',
      isAdmin: role === 'ADMIN',
    }
  }, [meQuery.data, meQuery.isPending, signedIn, login, adoptTokens, logout])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
