'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { signOut } from 'next-auth/react'
import { cn } from '@/lib/utils'

const NAV = [
  { href: '/dashboard', label: 'Дашборд', icon: GridIcon },
  { href: '/objects', label: 'Объекты', icon: BuildingIcon },
  { href: '/tasks', label: 'Задачи', icon: TaskIcon },
  { href: '/reports', label: 'Отчёты', icon: ReportIcon },
  { href: '/users', label: 'Сотрудники', icon: UsersIcon },
]

function GridIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="1" y="1" width="6" height="6" rx="1"/><rect x="9" y="1" width="6" height="6" rx="1"/>
      <rect x="1" y="9" width="6" height="6" rx="1"/><rect x="9" y="9" width="6" height="6" rx="1"/>
    </svg>
  )
}
function BuildingIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="2" y="3" width="12" height="11" rx="1"/><path d="M5 14V9h6v5"/><path d="M6 6h1m3 0h1M6 9h1"/>
    </svg>
  )
}
function TaskIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="2" y="2" width="12" height="12" rx="1.5"/>
      <path d="M5 8l2 2 4-4"/>
    </svg>
  )
}
function ReportIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M3 2h10v12H3z"/><path d="M5 5h6M5 8h6M5 11h4"/>
    </svg>
  )
}
function UsersIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="6" cy="5" r="2.5"/><path d="M1 14c0-2.76 2.24-5 5-5s5 2.24 5 5"/>
      <path d="M11 3.5a2.5 2.5 0 010 5M15 14c0-2.76-1.79-5-4-5"/>
    </svg>
  )
}

interface SidebarProps {
  userName: string
  userRole: string
}

export default function Sidebar({ userName, userRole }: SidebarProps) {
  const pathname = usePathname()

  return (
    <aside className="w-56 flex-shrink-0 bg-[#0a0a0a] border-r border-zinc-800/50 flex flex-col h-screen sticky top-0">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-zinc-800/50">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 bg-white rounded-sm flex items-center justify-center flex-shrink-0">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <rect x="1" y="1" width="5" height="5" fill="#0a0a0a"/>
              <rect x="8" y="1" width="5" height="5" fill="#0a0a0a"/>
              <rect x="1" y="8" width="5" height="5" fill="#0a0a0a"/>
              <rect x="8" y="8" width="2" height="5" fill="#0a0a0a"/>
              <rect x="11" y="8" width="2" height="2" fill="#0a0a0a"/>
            </svg>
          </div>
          <div>
            <div className="text-xs font-bold text-white tracking-tight leading-none">ШТАБ</div>
            <div className="text-[10px] text-zinc-500 font-mono tracking-widest">СДАЧИ</div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-0.5">
        <p className="section-title px-2 mb-3">Навигация</p>
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== '/dashboard' && pathname.startsWith(href))
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-all',
                active
                  ? 'bg-white text-black font-medium'
                  : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/50'
              )}
            >
              <Icon />
              <span>{label}</span>
            </Link>
          )
        })}
      </nav>

      {/* User info */}
      <div className="p-3 border-t border-zinc-800/50">
        <div className="flex items-center gap-3 px-2 py-2 mb-1">
          <div className="w-7 h-7 rounded-full bg-zinc-700 flex items-center justify-center text-xs font-bold text-zinc-200 flex-shrink-0">
            {userName.charAt(0)}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-zinc-200 truncate">{userName.split(' ')[0]}</div>
            <div className="text-[10px] text-zinc-500">{userRole}</div>
          </div>
        </div>
        <button
          onClick={() => signOut({ callbackUrl: '/login' })}
          className="w-full text-left px-3 py-2 text-xs text-zinc-500 hover:text-red-400 rounded-md hover:bg-red-950/30 transition-colors"
        >
          Выйти
        </button>
      </div>
    </aside>
  )
}
