import { BarChart3, Briefcase, ChevronDown, LayoutDashboard, LogOut, Menu, PhoneCall, ScrollText, Settings, Users, Video, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { fullName, initials } from '../lib/format'
import { RoleBadge } from './status'
import { Avatar, cn } from './ui'

interface NavItem {
  to: string
  label: string
  icon: typeof LayoutDashboard
  show?: (a: ReturnType<typeof useAuth>) => boolean
}

const NAV: Array<{ section: string; items: NavItem[] }> = [
  {
    section: 'Hiring',
    items: [
      { to: '/', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/jobs', label: 'Jobs', icon: Briefcase },
      { to: '/campaigns', label: 'Call campaigns', icon: PhoneCall },
      { to: '/interviews', label: 'Interviews', icon: Video },
      { to: '/analytics', label: 'Analytics', icon: BarChart3, show: (a) => a.canEdit },
    ],
  },
  {
    section: 'Workspace',
    items: [
      { to: '/team', label: 'Team', icon: Users, show: (a) => a.canEdit },
      { to: '/audit', label: 'Audit log', icon: ScrollText, show: (a) => a.canEdit },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
]

export function BrandMark({ name, logo, className }: { name?: string; logo?: string | null; className?: string }) {
  if (logo) return <img src={logo} alt="" className={cn('size-9 rounded-lg object-cover grayscale', className)} />
  return (
    <div
      className={cn('brand-gradient grid size-9 place-items-center rounded-lg text-sm font-bold shadow-[0_0_24px_-6px_rgba(255,255,255,0.6)]', className)}
    >
      {name?.[0]?.toUpperCase() ?? 'H'}
    </div>
  )
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const auth = useAuth()
  const company = auth.me?.company
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center gap-3 border-b border-white/10 px-5">
        <BrandMark name={company?.name} logo={company?.logoUrl} />
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-white">{company?.name ?? 'HireOnto'}</div>
          <div className="font-mono text-[10px] tracking-[0.16em] text-white/40 uppercase">AI hiring studio</div>
        </div>
      </div>
      <nav className="flex-1 space-y-7 overflow-y-auto px-3 pt-6">
        {NAV.map((group) => {
          const items = group.items.filter((i) => !i.show || i.show(auth))
          if (!items.length) return null
          return (
            <div key={group.section}>
              <div className="mb-2 flex items-center gap-2 px-3 font-mono text-[10px] tracking-[0.18em] text-white/35 uppercase">
                {group.section}
                <span className="h-px flex-1 bg-gradient-to-r from-white/15 to-transparent" />
              </div>
              <div className="space-y-0.5">
                {items.map(({ to, label, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={to === '/'}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      cn(
                        'group relative flex h-9 items-center gap-3 rounded-md px-3 text-sm font-medium transition-all duration-200',
                        isActive ? 'bg-white/[0.08] text-white' : 'text-white/50 hover:translate-x-0.5 hover:bg-white/[0.03] hover:text-white',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && <span className="absolute top-1.5 bottom-1.5 -left-3 w-px bg-white shadow-[0_0_10px_1px_rgba(255,255,255,0.7)]" />}
                        <Icon className={cn('size-[17px]', isActive ? 'text-white' : 'text-white/40 group-hover:text-white/80')} />
                        {label}
                      </>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
          )
        })}
      </nav>
      <UserMenu />
    </div>
  )
}

function UserMenu() {
  const { me, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])
  if (!me) return null
  return (
    <div ref={ref} className="relative border-t border-white/10 p-3">
      {open && (
        <div className="glass-strong animate-in absolute right-3 bottom-[72px] left-3 rounded-xl p-1.5">
          <div className="px-3 py-2">
            <div className="truncate text-xs text-white/50">{me.email}</div>
          </div>
          <button onClick={logout} className="flex h-9 w-full items-center gap-2 rounded-lg px-3 text-sm text-rose-300 hover:bg-rose-500/10">
            <LogOut className="size-4" /> Sign out
          </button>
        </div>
      )}
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center gap-3 rounded-lg p-2 text-left transition-colors hover:bg-white/[0.05]">
        <Avatar text={initials(me)} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium text-white">{fullName(me)}</div>
          <div className="mt-0.5">
            <RoleBadge role={me.role} />
          </div>
        </div>
        <ChevronDown className={cn('size-4 text-white/40 transition-transform', open && 'rotate-180')} />
      </button>
    </div>
  )
}

export function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const { me } = useAuth()
  const location = useLocation()

  return (
    <div className="relative min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] border-r border-white/10 bg-black/70 backdrop-blur-xl lg:block">
        <Sidebar />
      </aside>

      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-white/10 bg-black/80 px-4 backdrop-blur-xl lg:hidden">
        <div className="flex items-center gap-2.5">
          <BrandMark name={me?.company.name} logo={me?.company.logoUrl} className="size-8" />
          <span className="text-sm font-semibold text-white">{me?.company.name ?? 'HireOnto'}</span>
        </div>
        <button
          onClick={() => setMobileOpen(true)}
          className="grid size-9 place-items-center rounded-xl text-white/70 hover:bg-white/10"
          aria-label="Open menu"
        >
          <Menu className="size-5" />
        </button>
      </header>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className="animate-in absolute inset-y-0 left-0 w-[280px] border-r border-white/15 bg-black">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute top-5 right-4 grid size-8 place-items-center rounded-lg text-white/60 hover:bg-white/10"
              aria-label="Close menu"
            >
              <X className="size-4" />
            </button>
            <Sidebar onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      <main className="relative z-10 lg:pl-[248px]">
        <div className="relative mx-auto min-h-[calc(100vh-56px)] max-w-[1400px] px-4 py-8 sm:px-10 lg:min-h-screen lg:py-12">
          <div className="rails" aria-hidden>
            <span />
            <span />
            <span />
            <span />
          </div>
          <div className="page-enter relative" key={location.pathname}>
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  )
}
