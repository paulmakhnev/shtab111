'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { formatDate, daysOverdue, STATUS_COLORS, STATUS_LABELS, PRIORITY_COLORS, cn } from '@/lib/utils'

interface DashboardData {
  stats: { overdueCount: number; reviewCount: number; criticalCount: number; objectsCount: number }
  overdueTasks: any[]
  reviewTasks: any[]
  criticalTasks: any[]
  objectsWithRisk: any[]
  problemContractors: any[]
  problemEmployees: any[]
}

const RISK_COLORS = {
  LOW: 'text-green-400 bg-green-950/50 border-green-900',
  MEDIUM: 'text-amber-400 bg-amber-950/50 border-amber-900',
  HIGH: 'text-orange-400 bg-orange-950/50 border-orange-900',
  CRITICAL: 'text-red-400 bg-red-950/50 border-red-900',
}
const RISK_LABELS = { LOW: 'Норма', MEDIUM: 'Умеренный', HIGH: 'Высокий', CRITICAL: 'Критический' }

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/dashboard')
      .then((r) => r.json())
      .then((d) => { setData(d); setLoading(false) })
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full min-h-screen">
        <div className="text-zinc-600 font-mono text-sm animate-pulse">Загрузка данных...</div>
      </div>
    )
  }
  if (!data) return null

  return (
    <div className="p-6 space-y-8 max-w-7xl">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Дашборд</h1>
          <p className="text-sm text-zinc-500 mt-0.5">
            {new Date().toLocaleDateString('ru', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>
        <Link
          href="/api/export"
          className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-zinc-300 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 rounded-md transition-colors"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M7 1v8M4 6l3 3 3-3M2 10v1.5A1.5 1.5 0 003.5 13h7A1.5 1.5 0 0012 11.5V10"/>
          </svg>
          Экспорт CSV
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        <StatCard
          value={data.stats.overdueCount}
          label="Просрочено"
          color="text-red-400"
          bg="border-red-900/50 bg-red-950/20"
          pulse={data.stats.overdueCount > 0}
        />
        <StatCard
          value={data.stats.reviewCount}
          label="На проверке"
          color="text-amber-400"
          bg="border-amber-900/50 bg-amber-950/20"
        />
        <StatCard
          value={data.stats.criticalCount}
          label="Критических активных"
          color="text-orange-400"
          bg="border-orange-900/50 bg-orange-950/20"
        />
        <StatCard
          value={data.stats.objectsCount}
          label="Объектов"
          color="text-zinc-100"
          bg="border-zinc-800"
        />
      </div>

      {/* Object risk */}
      <Section title="Риск срыва объектов" href="/objects">
        <div className="grid grid-cols-3 gap-3">
          {data.objectsWithRisk.map((obj) => (
            <Link
              key={obj.id}
              href={`/objects/${obj.id}`}
              className="block p-4 bg-zinc-900 border border-zinc-800 rounded-lg hover:border-zinc-600 transition-colors"
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="font-semibold text-white text-sm">{obj.name}</div>
                  <div className="text-xs text-zinc-500 mt-0.5">{obj.city}</div>
                </div>
                <span className={cn('text-[10px] font-bold px-2 py-0.5 rounded border', RISK_COLORS[obj.risk as keyof typeof RISK_COLORS])}>
                  {RISK_LABELS[obj.risk as keyof typeof RISK_LABELS]}
                </span>
              </div>
              <div className="mb-2">
                <div className="flex justify-between text-xs text-zinc-500 mb-1">
                  <span>Готовность</span>
                  <span className="font-mono text-zinc-300">{obj.readiness}%</span>
                </div>
                <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                  <div
                    className={cn('h-full rounded-full transition-all', obj.readiness > 70 ? 'bg-green-500' : obj.readiness > 40 ? 'bg-amber-500' : 'bg-red-500')}
                    style={{ width: `${obj.readiness}%` }}
                  />
                </div>
              </div>
              <div className="flex gap-3 mt-3 text-xs">
                {obj.overdueCount > 0 && (
                  <span className="text-red-400 font-mono">просрочено: {obj.overdueCount}</span>
                )}
                <span className="text-zinc-500 font-mono">задач: {obj.total}</span>
              </div>
              {obj.deadline && (
                <div className="text-xs text-zinc-600 mt-1 font-mono">срок: {formatDate(obj.deadline)}</div>
              )}
            </Link>
          ))}
        </div>
      </Section>

      <div className="grid grid-cols-2 gap-8">
        {/* Overdue tasks */}
        <Section title={`Просроченные задачи (${data.overdueTasks.length})`} href="/tasks?status=OVERDUE">
          <div className="space-y-2">
            {data.overdueTasks.length === 0 ? (
              <EmptyState text="Просрочек нет" />
            ) : (
              data.overdueTasks.slice(0, 8).map((t) => (
                <TaskRow key={t.id} task={t} showOverdue />
              ))
            )}
          </div>
        </Section>

        {/* Review tasks */}
        <Section title={`На проверке (${data.reviewTasks.length})`} href="/tasks?status=READY_FOR_REVIEW">
          <div className="space-y-2">
            {data.reviewTasks.length === 0 ? (
              <EmptyState text="Задач на проверке нет" />
            ) : (
              data.reviewTasks.slice(0, 8).map((t) => (
                <TaskRow key={t.id} task={t} />
              ))
            )}
          </div>
        </Section>
      </div>

      <div className="grid grid-cols-2 gap-8">
        {/* Problem contractors */}
        <Section title="Проблемные подрядчики">
          <div className="space-y-2">
            {data.problemContractors.length === 0 ? (
              <EmptyState text="Проблемных подрядчиков нет" />
            ) : (
              data.problemContractors.map((c, i) => (
                <div key={i} className="flex items-center justify-between px-3 py-2.5 bg-zinc-900 rounded-md border border-zinc-800">
                  <span className="text-sm text-zinc-200 truncate mr-3">{c.name}</span>
                  <div className="flex gap-2 flex-shrink-0 text-xs font-mono">
                    {c.overdue > 0 && <span className="text-red-400">просрочено: {c.overdue}</span>}
                    {c.returned > 0 && <span className="text-orange-400">возвратов: {c.returned}</span>}
                  </div>
                </div>
              ))
            )}
          </div>
        </Section>

        {/* Problem employees */}
        <Section title="Проблемные сотрудники">
          <div className="space-y-2">
            {data.problemEmployees.length === 0 ? (
              <EmptyState text="Проблемных сотрудников нет" />
            ) : (
              data.problemEmployees.map((e) => (
                <Link
                  key={e.id}
                  href={`/tasks?assigneeId=${e.id}`}
                  className="flex items-center justify-between px-3 py-2.5 bg-zinc-900 rounded-md border border-zinc-800 hover:border-zinc-600 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-6 h-6 rounded-full bg-zinc-700 flex items-center justify-center text-[10px] font-bold text-zinc-300 flex-shrink-0">
                      {e.name.charAt(0)}
                    </div>
                    <span className="text-sm text-zinc-200 truncate">{e.name}</span>
                  </div>
                  <div className="flex gap-2 flex-shrink-0 text-xs font-mono">
                    {e.overdue > 0 && <span className="text-red-400">просрочено: {e.overdue}</span>}
                    {e.returned > 0 && <span className="text-orange-400">возвратов: {e.returned}</span>}
                  </div>
                </Link>
              ))
            )}
          </div>
        </Section>
      </div>

      {/* Critical tasks */}
      {data.criticalTasks.length > 0 && (
        <Section title={`Критические задачи в работе (${data.criticalTasks.length})`} href="/tasks?priority=CRITICAL">
          <div className="space-y-2">
            {data.criticalTasks.slice(0, 6).map((t) => (
              <TaskRow key={t.id} task={t} showPriority />
            ))}
          </div>
        </Section>
      )}
    </div>
  )
}

function StatCard({ value, label, color, bg, pulse }: any) {
  return (
    <div className={cn('stat-card border', bg)}>
      <div className={cn('text-4xl font-bold font-mono mb-1 tracking-tight', color, pulse && value > 0 && 'critical-indicator')}>
        {value}
      </div>
      <div className="text-xs text-zinc-500 uppercase tracking-wider">{label}</div>
    </div>
  )
}

function Section({ title, href, children }: { title: string; href?: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h2 className="section-title">{title}</h2>
        {href && (
          <Link href={href} className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors">
            Все →
          </Link>
        )}
      </div>
      {children}
    </div>
  )
}

function TaskRow({ task, showOverdue, showPriority }: { task: any; showOverdue?: boolean; showPriority?: boolean }) {
  const overdueDays = showOverdue ? daysOverdue(task.deadline) : 0
  return (
    <Link
      href={`/tasks/${task.id}`}
      className={cn(
        'flex items-center gap-3 px-3 py-2.5 bg-zinc-900 rounded-md border border-zinc-800 hover:border-zinc-600 transition-colors',
        showOverdue && 'border-l-2 border-l-red-500'
      )}
    >
      <div className="flex-1 min-w-0">
        <div className="text-sm text-zinc-200 truncate">{task.title}</div>
        <div className="text-xs text-zinc-500 mt-0.5 truncate">
          {task.workBlock?.object?.name} · {task.workBlock?.name}
        </div>
      </div>
      <div className="flex-shrink-0 text-right">
        {showOverdue && overdueDays > 0 ? (
          <span className="text-xs text-red-400 font-mono font-semibold">+{overdueDays}д</span>
        ) : (
          <span className="text-xs text-zinc-500 font-mono">{formatDate(task.deadline)}</span>
        )}
        {task.assignee && (
          <div className="text-[10px] text-zinc-600 mt-0.5 truncate max-w-[100px]">
            {task.assignee.name.split(' ')[0]}
          </div>
        )}
      </div>
    </Link>
  )
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="text-center py-6 text-zinc-600 text-sm">{text}</div>
  )
}
