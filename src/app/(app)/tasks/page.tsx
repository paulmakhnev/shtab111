'use client'

import { useEffect, useState, useCallback } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { formatDate, STATUS_COLORS, STATUS_LABELS, PRIORITY_COLORS, PRIORITY_LABELS, daysOverdue, cn } from '@/lib/utils'
import { TaskStatus, Priority } from '@prisma/client'

const STATUSES = Object.values(TaskStatus)
const PRIORITIES = Object.values(Priority)

export default function TasksPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [tasks, setTasks] = useState<any[]>([])
  const [objects, setObjects] = useState<any[]>([])
  const [users, setUsers] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const [filters, setFilters] = useState({
    status: searchParams.get('status') || '',
    priority: searchParams.get('priority') || '',
    objectId: searchParams.get('objectId') || '',
    assigneeId: searchParams.get('assigneeId') || '',
    search: searchParams.get('search') || '',
  })

  const loadTasks = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams()
    Object.entries(filters).forEach(([k, v]) => { if (v) params.set(k, v) })
    const data = await fetch(`/api/tasks?${params}`).then((r) => r.json())
    setTasks(Array.isArray(data) ? data : [])
    setLoading(false)
  }, [filters])

  useEffect(() => {
    fetch('/api/objects').then((r) => r.json()).then((d) => setObjects(Array.isArray(d) ? d : []))
    fetch('/api/users').then((r) => r.json()).then((d) => setUsers(Array.isArray(d) ? d : []))
  }, [])

  useEffect(() => { loadTasks() }, [loadTasks])

  const setFilter = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }))
  }

  const clearFilters = () => {
    setFilters({ status: '', priority: '', objectId: '', assigneeId: '', search: '' })
  }

  const hasFilters = Object.values(filters).some(Boolean)
  const overdueCount = tasks.filter((t) => t.status === TaskStatus.OVERDUE).length

  return (
    <div className="p-6 max-w-7xl space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Задачи</h1>
          <p className="text-sm text-zinc-500 mt-0.5">
            {tasks.length} задач
            {overdueCount > 0 && <span className="ml-2 text-red-400 font-semibold critical-indicator">· {overdueCount} просрочено</span>}
          </p>
        </div>
        <Link
          href={`/api/export?${new URLSearchParams(Object.fromEntries(Object.entries(filters).filter(([, v]) => v)))}`}
          className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-zinc-300 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 rounded-md transition-colors"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M7 1v8M4 6l3 3 3-3M2 10v1.5A1.5 1.5 0 003.5 13h7A1.5 1.5 0 0012 11.5V10"/>
          </svg>
          Экспорт CSV
        </Link>
      </div>

      {/* Filters */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-4">
        <div className="grid grid-cols-5 gap-3 mb-3">
          <input
            placeholder="Поиск по названию или подрядчику..."
            value={filters.search}
            onChange={(e) => setFilter('search', e.target.value)}
            className="col-span-2 bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-500 transition-colors"
          />
          <FilterSelect
            value={filters.status}
            onChange={(v) => setFilter('status', v)}
            placeholder="Все статусы"
            options={STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] }))}
          />
          <FilterSelect
            value={filters.priority}
            onChange={(v) => setFilter('priority', v)}
            placeholder="Все приоритеты"
            options={PRIORITIES.map((p) => ({ value: p, label: PRIORITY_LABELS[p] }))}
          />
          <FilterSelect
            value={filters.objectId}
            onChange={(v) => setFilter('objectId', v)}
            placeholder="Все объекты"
            options={objects.map((o) => ({ value: o.id, label: o.name }))}
          />
        </div>
        <div className="flex items-center justify-between">
          <FilterSelect
            value={filters.assigneeId}
            onChange={(v) => setFilter('assigneeId', v)}
            placeholder="Все сотрудники"
            options={users.map((u) => ({ value: u.id, label: u.name }))}
          />
          {hasFilters && (
            <button onClick={clearFilters} className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors ml-3">
              Сбросить фильтры ×
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-lg overflow-hidden">
        <div className="grid grid-cols-[2fr_1fr_1fr_1fr_1fr_1fr] px-5 py-3 border-b border-zinc-800 text-xs text-zinc-500 uppercase tracking-wider font-medium">
          <span>Задача</span>
          <span>Объект</span>
          <span>Статус</span>
          <span>Приоритет</span>
          <span>Срок</span>
          <span>Ответственный</span>
        </div>
        {loading ? (
          <div className="p-8 text-center text-zinc-600 font-mono text-sm animate-pulse">Загрузка...</div>
        ) : tasks.length === 0 ? (
          <div className="p-8 text-center text-zinc-600 text-sm">Задачи не найдены</div>
        ) : (
          <div className="divide-y divide-zinc-800/50">
            {tasks.map((task) => {
              const isOverdue = task.status === TaskStatus.OVERDUE
              const days = isOverdue ? daysOverdue(task.deadline) : null
              return (
                <Link
                  key={task.id}
                  href={`/tasks/${task.id}`}
                  className={cn(
                    'grid grid-cols-[2fr_1fr_1fr_1fr_1fr_1fr] px-5 py-3.5 table-row-hover items-center',
                    isOverdue && 'border-l-2 border-l-red-500 bg-red-950/5'
                  )}
                >
                  <div className="min-w-0 pr-3">
                    <div className="flex items-center gap-2">
                      {task.priority === Priority.CRITICAL && (
                        <span className="text-[9px] font-bold text-red-400 bg-red-950/50 border border-red-900 px-1 py-0.5 rounded uppercase tracking-wider flex-shrink-0">
                          КРИТ
                        </span>
                      )}
                      <span className={cn('text-sm truncate', isOverdue ? 'text-red-200' : 'text-zinc-200')}>{task.title}</span>
                    </div>
                    {task.contractor && (
                      <div className="text-xs text-zinc-600 truncate mt-0.5">{task.contractor}</div>
                    )}
                  </div>
                  <div className="min-w-0 pr-3">
                    <div className="text-xs text-zinc-400 truncate">{task.workBlock?.object?.name}</div>
                    <div className="text-[10px] text-zinc-600 truncate">{task.workBlock?.name}</div>
                  </div>
                  <div>
                    <span className={cn('status-badge', STATUS_COLORS[task.status as TaskStatus])}>
                      {STATUS_LABELS[task.status as TaskStatus]}
                    </span>
                  </div>
                  <div className={cn('text-xs font-medium', PRIORITY_COLORS[task.priority as Priority])}>
                    {PRIORITY_LABELS[task.priority as Priority]}
                  </div>
                  <div className={cn('text-xs font-mono', isOverdue ? 'text-red-400 font-bold' : 'text-zinc-400')}>
                    {isOverdue ? `Просрочена ${days}д` : formatDate(task.deadline)}
                  </div>
                  <div className="text-xs text-zinc-500 truncate">
                    {task.assignee?.name.split(' ').slice(0, 2).join(' ') || '—'}
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

function FilterSelect({ value, onChange, placeholder, options }: {
  value: string; onChange: (v: string) => void; placeholder: string; options: { value: string; label: string }[]
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-zinc-500 transition-colors"
    >
      <option value="">{placeholder}</option>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  )
}
