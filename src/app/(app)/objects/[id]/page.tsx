'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { formatDate, calcObjectReadiness, STATUS_COLORS, STATUS_LABELS, PRIORITY_COLORS, PRIORITY_LABELS, daysOverdue, cn } from '@/lib/utils'
import { TaskStatus, Priority } from '@prisma/client'

export default function ObjectPage() {
  const { id } = useParams() as { id: string }
  const [obj, setObj] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [activeBlock, setActiveBlock] = useState<string | null>(null)

  useEffect(() => {
    fetch(`/api/objects/${id}`).then((r) => r.json()).then((d) => {
      setObj(d)
      if (d.workBlocks?.length > 0) setActiveBlock(d.workBlocks[0].id)
      setLoading(false)
    })
  }, [id])

  if (loading) return <div className="flex items-center justify-center h-96"><div className="text-zinc-600 font-mono text-sm animate-pulse">Загрузка...</div></div>
  if (!obj) return <div className="p-6 text-red-400">Объект не найден</div>

  const allTasks = obj.workBlocks?.flatMap((b: any) => b.tasks) || []
  const readiness = calcObjectReadiness(allTasks)
  const overdueCount = allTasks.filter((t: any) => t.status === TaskStatus.OVERDUE).length
  const activeBlockData = obj.workBlocks?.find((b: any) => b.id === activeBlock)

  const statusStats = Object.values(TaskStatus).map((s) => ({
    status: s,
    count: allTasks.filter((t: any) => t.status === s).length,
  })).filter((s) => s.count > 0)

  return (
    <div className="p-6 max-w-7xl space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-zinc-500">
        <Link href="/objects" className="hover:text-zinc-300 transition-colors">Объекты</Link>
        <span>/</span>
        <span className="text-zinc-300">{obj.name}</span>
      </div>

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">{obj.name}</h1>
          <p className="text-sm text-zinc-500 mt-0.5">{obj.city}{obj.address ? ` · ${obj.address}` : ''}</p>
          {obj.description && <p className="text-sm text-zinc-400 mt-2 max-w-xl">{obj.description}</p>}
        </div>
        <div className="text-right">
          {obj.deadline && (
            <div className="text-sm font-mono text-zinc-400">Срок: {formatDate(obj.deadline)}</div>
          )}
          <Link
            href={`/api/export?objectId=${obj.id}`}
            className="inline-flex items-center gap-2 mt-2 px-3 py-1.5 text-xs font-medium text-zinc-300 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 rounded-md transition-colors"
          >
            Экспорт CSV
          </Link>
        </div>
      </div>

      {/* Progress */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-4">
            <div>
              <div className="text-3xl font-bold font-mono text-white">{readiness}%</div>
              <div className="text-xs text-zinc-500 mt-0.5">готовность</div>
            </div>
            {overdueCount > 0 && (
              <div className="px-3 py-1.5 bg-red-950/50 border border-red-900 rounded-md">
                <div className="text-2xl font-bold font-mono text-red-400 critical-indicator">{overdueCount}</div>
                <div className="text-xs text-red-600">просрочено</div>
              </div>
            )}
          </div>
          <div className="flex gap-2 flex-wrap justify-end">
            {statusStats.map(({ status, count }) => (
              <div key={status} className={cn('status-badge', STATUS_COLORS[status as TaskStatus])}>
                <span className="font-mono">{count}</span>
                <span>{STATUS_LABELS[status as TaskStatus]}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
          <div
            className={cn('h-full rounded-full transition-all duration-700', readiness === 100 ? 'bg-green-500' : readiness > 60 ? 'bg-amber-500' : 'bg-zinc-400')}
            style={{ width: `${readiness}%` }}
          />
        </div>
      </div>

      {/* Work blocks tabs */}
      <div className="flex gap-1 overflow-x-auto pb-1">
        {obj.workBlocks?.map((block: any) => {
          const blockTasks = block.tasks || []
          const blockOverdue = blockTasks.filter((t: any) => t.status === TaskStatus.OVERDUE).length
          return (
            <button
              key={block.id}
              onClick={() => setActiveBlock(block.id)}
              className={cn(
                'flex-shrink-0 px-4 py-2 rounded-md text-sm transition-colors flex items-center gap-2',
                activeBlock === block.id
                  ? 'bg-white text-black font-semibold'
                  : 'bg-zinc-900 text-zinc-400 border border-zinc-800 hover:text-zinc-200 hover:border-zinc-700'
              )}
            >
              {block.name}
              {blockOverdue > 0 && (
                <span className={cn('text-xs font-mono font-bold', activeBlock === block.id ? 'text-red-600' : 'text-red-400')}>
                  !{blockOverdue}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* Tasks in block */}
      {activeBlockData && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-zinc-800 flex items-center justify-between">
            <h3 className="font-semibold text-white">{activeBlockData.name}</h3>
            <span className="text-xs text-zinc-500 font-mono">{activeBlockData.tasks?.length || 0} задач</span>
          </div>
          <div className="divide-y divide-zinc-800">
            {(activeBlockData.tasks || []).length === 0 ? (
              <div className="p-6 text-center text-zinc-600 text-sm">Задач нет</div>
            ) : (
              (activeBlockData.tasks || []).map((task: any) => (
                <TaskItem key={task.id} task={task} />
              ))
            )}
          </div>
        </div>
      )}

      {/* Reports */}
      {obj.reports?.length > 0 && (
        <div>
          <h2 className="section-title mb-3">Последние отчёты</h2>
          <div className="space-y-3">
            {obj.reports.map((r: any) => (
              <div key={r.id} className="bg-zinc-900 border border-zinc-800 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-white">
                    Неделя {formatDate(r.weekStart)} — {formatDate(r.weekEnd)}
                  </span>
                  <span className="text-xs text-zinc-500">{r.author.name}</span>
                </div>
                <p className="text-sm text-zinc-400 mb-2">{r.content}</p>
                {r.issues && (
                  <div className="mt-2 p-3 bg-red-950/30 border border-red-900/50 rounded text-xs text-red-300">
                    <span className="font-semibold">Проблемы: </span>{r.issues}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function TaskItem({ task }: { task: any }) {
  const isOverdue = task.status === TaskStatus.OVERDUE
  const overdueDays = isOverdue ? daysOverdue(task.deadline) : 0

  return (
    <Link
      href={`/tasks/${task.id}`}
      className={cn('flex items-center gap-4 px-5 py-3.5 table-row-hover', isOverdue && 'bg-red-950/10')}
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5">
          {task.priority === Priority.CRITICAL && (
            <span className="text-[10px] font-bold text-red-400 bg-red-950/50 border border-red-900 px-1.5 py-0.5 rounded uppercase tracking-wider">
              КРИТ
            </span>
          )}
          <span className={cn('text-sm', isOverdue ? 'text-red-200' : 'text-zinc-200')}>{task.title}</span>
        </div>
        {task.contractor && (
          <div className="text-xs text-zinc-500 truncate">{task.contractor}</div>
        )}
      </div>
      <div className="flex items-center gap-3 flex-shrink-0">
        {task.assignee && (
          <span className="text-xs text-zinc-500 hidden sm:block">{task.assignee.name.split(' ').slice(0, 2).join(' ')}</span>
        )}
        <span className={cn('status-badge', STATUS_COLORS[task.status as TaskStatus])}>
          {STATUS_LABELS[task.status as TaskStatus]}
        </span>
        <span className={cn('text-xs font-mono', isOverdue ? 'text-red-400 font-bold' : 'text-zinc-500')}>
          {isOverdue ? `+${overdueDays}д` : formatDate(task.deadline)}
        </span>
        {(task._count?.comments > 0 || task._count?.reviews > 0) && (
          <div className="flex gap-2 text-[10px] text-zinc-600">
            {task._count?.comments > 0 && <span>💬{task._count.comments}</span>}
            {task._count?.reviews > 0 && <span>✓{task._count.reviews}</span>}
          </div>
        )}
      </div>
    </Link>
  )
}
