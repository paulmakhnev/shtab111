'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { formatDate, formatDateTime, STATUS_COLORS, STATUS_LABELS, PRIORITY_COLORS, PRIORITY_LABELS, daysOverdue, cn } from '@/lib/utils'
import { TaskStatus, Priority } from '@prisma/client'

export default function TaskPage() {
  const { id } = useParams() as { id: string }
  const [task, setTask] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [reviewMode, setReviewMode] = useState(false)
  const [review, setReview] = useState({ decision: '', comment: '', newDeadline: '' })
  const [reviewSubmitting, setReviewSubmitting] = useState(false)
  const [statusUpdating, setStatusUpdating] = useState(false)

  const loadTask = async () => {
    const data = await fetch(`/api/tasks/${id}`).then((r) => r.json())
    setTask(data)
    setLoading(false)
  }

  useEffect(() => { loadTask() }, [id])

  const addComment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!comment.trim()) return
    setSubmitting(true)
    await fetch(`/api/tasks/${id}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: comment }),
    })
    setComment('')
    await loadTask()
    setSubmitting(false)
  }

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!review.decision) return
    setReviewSubmitting(true)
    const res = await fetch(`/api/tasks/${id}/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(review),
    })
    if (res.ok) {
      setReviewMode(false)
      setReview({ decision: '', comment: '', newDeadline: '' })
      await loadTask()
    } else {
      const err = await res.json()
      alert(err.error)
    }
    setReviewSubmitting(false)
  }

  const updateStatus = async (status: TaskStatus) => {
    setStatusUpdating(true)
    await fetch(`/api/tasks/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
    await loadTask()
    setStatusUpdating(false)
  }

  if (loading) return <div className="flex items-center justify-center h-96"><div className="text-zinc-600 font-mono text-sm animate-pulse">Загрузка...</div></div>
  if (!task || task.error) return <div className="p-6 text-red-400">Задача не найдена</div>

  const isOverdue = task.status === TaskStatus.OVERDUE
  const overdueDays = isOverdue ? daysOverdue(task.deadline) : 0

  return (
    <div className="p-6 max-w-5xl space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-zinc-500">
        <Link href="/objects" className="hover:text-zinc-300">Объекты</Link>
        <span>/</span>
        <Link href={`/objects/${task.workBlock?.object?.id}`} className="hover:text-zinc-300">{task.workBlock?.object?.name}</Link>
        <span>/</span>
        <span className="text-zinc-300">Задача</span>
      </div>

      <div className="grid grid-cols-[1fr_320px] gap-6">
        {/* Main */}
        <div className="space-y-5">
          {/* Task header */}
          <div className={cn('bg-zinc-900 border border-zinc-800 rounded-lg p-5', isOverdue && 'border-l-4 border-l-red-500')}>
            <div className="flex items-start justify-between gap-4 mb-4">
              <h1 className={cn('text-xl font-bold leading-tight', isOverdue ? 'text-red-200' : 'text-white')}>
                {task.title}
              </h1>
              <span className={cn('status-badge flex-shrink-0', STATUS_COLORS[task.status as TaskStatus])}>
                {STATUS_LABELS[task.status as TaskStatus]}
              </span>
            </div>

            {isOverdue && (
              <div className="mb-4 p-3 bg-red-950/50 border border-red-900 rounded-md text-sm text-red-300 font-mono">
                ⚠ Просрочена на {overdueDays} {overdueDays === 1 ? 'день' : overdueDays < 5 ? 'дня' : 'дней'}
              </div>
            )}

            {task.status === TaskStatus.RETURNED && (
              <div className="mb-4 p-3 bg-orange-950/50 border border-orange-900 rounded-md text-sm text-orange-300">
                ↩ Задача возвращена на доработку. Новый срок: <span className="font-mono font-semibold">{formatDate(task.returnDeadline)}</span>
              </div>
            )}

            {task.description && (
              <p className="text-sm text-zinc-400 mb-4">{task.description}</p>
            )}

            {/* Quick status actions */}
            <div className="flex gap-2 flex-wrap">
              {task.status === TaskStatus.NOT_STARTED && (
                <ActionBtn onClick={() => updateStatus(TaskStatus.IN_PROGRESS)} disabled={statusUpdating} color="blue">
                  ▶ Взять в работу
                </ActionBtn>
              )}
              {task.status === TaskStatus.IN_PROGRESS && (
                <ActionBtn onClick={() => updateStatus(TaskStatus.READY_FOR_REVIEW)} disabled={statusUpdating} color="amber">
                  → Отправить на проверку
                </ActionBtn>
              )}
              {task.status === TaskStatus.RETURNED && (
                <ActionBtn onClick={() => updateStatus(TaskStatus.READY_FOR_REVIEW)} disabled={statusUpdating} color="amber">
                  → Повторно на проверку
                </ActionBtn>
              )}
              {task.status === TaskStatus.READY_FOR_REVIEW && !reviewMode && (
                <ActionBtn onClick={() => setReviewMode(true)} disabled={false} color="green">
                  ✓ Принять / вернуть
                </ActionBtn>
              )}
            </div>
          </div>

          {/* Review form */}
          {reviewMode && (
            <form onSubmit={submitReview} className="bg-zinc-900 border border-zinc-700 rounded-lg p-5 space-y-4">
              <h3 className="text-sm font-semibold text-white">Решение по задаче</h3>
              <div className="flex gap-3">
                <ReviewBtn active={review.decision === 'ACCEPTED'} onClick={() => setReview({ ...review, decision: 'ACCEPTED' })} color="green">
                  ✅ Принять
                </ReviewBtn>
                <ReviewBtn active={review.decision === 'RETURNED'} onClick={() => setReview({ ...review, decision: 'RETURNED' })} color="red">
                  ❌ Вернуть
                </ReviewBtn>
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1.5">
                  Комментарий {review.decision === 'RETURNED' ? '(обязателен)' : '(необязательно)'}
                </label>
                <textarea
                  value={review.comment}
                  onChange={(e) => setReview({ ...review, comment: e.target.value })}
                  rows={3}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-zinc-500 resize-none"
                  placeholder={review.decision === 'RETURNED' ? 'Укажите конкретные недостатки и требования...' : 'Необязательный комментарий...'}
                />
              </div>
              {review.decision === 'RETURNED' && (
                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">Новый срок (обязателен)</label>
                  <input
                    type="date"
                    value={review.newDeadline}
                    onChange={(e) => setReview({ ...review, newDeadline: e.target.value })}
                    className="bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-zinc-500"
                    required
                  />
                </div>
              )}
              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={reviewSubmitting || !review.decision || (review.decision === 'RETURNED' && (!review.comment || !review.newDeadline))}
                  className="px-5 py-2 bg-white text-black text-sm font-semibold rounded-md hover:bg-zinc-100 disabled:opacity-40 transition-colors"
                >
                  {reviewSubmitting ? 'Сохранение...' : 'Сохранить решение'}
                </button>
                <button type="button" onClick={() => setReviewMode(false)} className="px-5 py-2 text-sm text-zinc-400 hover:text-white transition-colors">
                  Отмена
                </button>
              </div>
            </form>
          )}

          {/* Comments */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-zinc-800">
              <h3 className="text-sm font-semibold text-white">
                Комментарии {task.comments?.length > 0 && <span className="text-zinc-500 font-normal">({task.comments.length})</span>}
              </h3>
            </div>
            <div className="divide-y divide-zinc-800/50">
              {(task.comments || []).length === 0 && (
                <div className="p-5 text-sm text-zinc-600">Комментариев пока нет</div>
              )}
              {(task.comments || []).map((c: any) => (
                <div key={c.id} className={cn('p-4', c.isSystem && 'bg-zinc-800/30')}>
                  <div className="flex items-center gap-2 mb-1.5">
                    <div className={cn('w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0',
                      c.isSystem ? 'bg-zinc-700 text-zinc-400' : 'bg-zinc-600 text-zinc-200')}>
                      {c.isSystem ? '⚙' : c.author?.name?.charAt(0)}
                    </div>
                    <span className="text-xs font-medium text-zinc-300">{c.isSystem ? 'Система' : c.author?.name}</span>
                    <span className="text-xs text-zinc-600">{formatDateTime(c.createdAt)}</span>
                  </div>
                  <p className={cn('text-sm pl-7', c.isSystem ? 'text-zinc-500 italic' : 'text-zinc-300')}>{c.content}</p>
                </div>
              ))}
            </div>
            <div className="p-4 border-t border-zinc-800">
              <form onSubmit={addComment} className="flex gap-3">
                <input
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Добавить комментарий..."
                  className="flex-1 bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-500 transition-colors"
                />
                <button
                  type="submit"
                  disabled={submitting || !comment.trim()}
                  className="px-4 py-2 bg-white text-black text-sm font-semibold rounded-md hover:bg-zinc-100 disabled:opacity-40 transition-colors"
                >
                  {submitting ? '...' : 'Отправить'}
                </button>
              </form>
            </div>
          </div>

          {/* Review history */}
          {task.reviews?.length > 0 && (
            <div className="bg-zinc-900 border border-zinc-800 rounded-lg overflow-hidden">
              <div className="px-5 py-4 border-b border-zinc-800">
                <h3 className="text-sm font-semibold text-white">История проверок ({task.reviews.length})</h3>
              </div>
              <div className="divide-y divide-zinc-800/50">
                {task.reviews.map((r: any) => (
                  <div key={r.id} className="p-4">
                    <div className="flex items-center gap-3 mb-2">
                      <span className={cn('text-xs font-bold px-2 py-0.5 rounded border',
                        r.decision === 'ACCEPTED' ? 'text-green-400 bg-green-950/50 border-green-900' : 'text-red-400 bg-red-950/50 border-red-900'
                      )}>
                        {r.decision === 'ACCEPTED' ? '✅ ПРИНЯТА' : '❌ ВОЗВРАЩЕНА'}
                      </span>
                      <span className="text-xs text-zinc-400">{r.reviewer?.name}</span>
                      <span className="text-xs text-zinc-600">{formatDateTime(r.createdAt)}</span>
                    </div>
                    {r.comment && <p className="text-sm text-zinc-300 ml-0 mb-1">{r.comment}</p>}
                    {r.newDeadline && (
                      <p className="text-xs text-amber-400 font-mono">Новый срок: {formatDate(r.newDeadline)}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar info */}
        <div className="space-y-4">
          <InfoCard title="Детали">
            <InfoRow label="Объект">
              <Link href={`/objects/${task.workBlock?.object?.id}`} className="text-zinc-300 hover:text-white transition-colors">
                {task.workBlock?.object?.name}
              </Link>
            </InfoRow>
            <InfoRow label="Блок работ">
              <span className="text-zinc-300">{task.workBlock?.name}</span>
            </InfoRow>
            <InfoRow label="Приоритет">
              <span className={cn('text-sm font-medium', PRIORITY_COLORS[task.priority as Priority])}>
                {PRIORITY_LABELS[task.priority as Priority]}
              </span>
            </InfoRow>
            <InfoRow label="Статус">
              <span className={cn('status-badge', STATUS_COLORS[task.status as TaskStatus])}>
                {STATUS_LABELS[task.status as TaskStatus]}
              </span>
            </InfoRow>
          </InfoCard>

          <InfoCard title="Сроки">
            <InfoRow label="Срок сдачи">
              <span className={cn('font-mono text-sm', isOverdue ? 'text-red-400 font-bold' : 'text-zinc-300')}>
                {formatDate(task.deadline)}
              </span>
            </InfoRow>
            {task.returnDeadline && (
              <InfoRow label="Повторный срок">
                <span className="font-mono text-sm text-amber-400">{formatDate(task.returnDeadline)}</span>
              </InfoRow>
            )}
            {task.returnedAt && (
              <InfoRow label="Дата возврата">
                <span className="font-mono text-sm text-zinc-400">{formatDate(task.returnedAt)}</span>
              </InfoRow>
            )}
            <InfoRow label="Создана">
              <span className="font-mono text-sm text-zinc-500">{formatDate(task.createdAt)}</span>
            </InfoRow>
          </InfoCard>

          <InfoCard title="Исполнение">
            {task.assignee ? (
              <>
                <InfoRow label="Ответственный">
                  <span className="text-zinc-300 text-sm">{task.assignee.name}</span>
                </InfoRow>
                {task.assignee.position && (
                  <InfoRow label="Должность">
                    <span className="text-zinc-500 text-xs">{task.assignee.position}</span>
                  </InfoRow>
                )}
                {task.assignee.phone && (
                  <InfoRow label="Телефон">
                    <a href={`tel:${task.assignee.phone}`} className="text-zinc-300 hover:text-white text-sm font-mono transition-colors">
                      {task.assignee.phone}
                    </a>
                  </InfoRow>
                )}
              </>
            ) : (
              <div className="text-xs text-zinc-600">Не назначен</div>
            )}
            {task.contractor && (
              <InfoRow label="Подрядчик">
                <span className="text-zinc-300 text-sm">{task.contractor}</span>
              </InfoRow>
            )}
          </InfoCard>
        </div>
      </div>
    </div>
  )
}

function InfoCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-4">
      <h4 className="section-title mb-3">{title}</h4>
      <div className="space-y-2.5">{children}</div>
    </div>
  )
}

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-[10px] text-zinc-600 uppercase tracking-wider mb-0.5">{label}</div>
      <div>{children}</div>
    </div>
  )
}

function ActionBtn({ onClick, disabled, children, color }: any) {
  const colors: Record<string, string> = {
    blue: 'bg-blue-950 text-blue-300 border-blue-800 hover:bg-blue-900',
    amber: 'bg-amber-950 text-amber-300 border-amber-800 hover:bg-amber-900',
    green: 'bg-green-950 text-green-300 border-green-800 hover:bg-green-900',
  }
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn('px-4 py-2 text-sm font-medium rounded-md border transition-colors disabled:opacity-50', colors[color])}
    >
      {children}
    </button>
  )
}

function ReviewBtn({ active, onClick, children, color }: any) {
  const colors: Record<string, string> = {
    green: active ? 'bg-green-900 border-green-600 text-green-200' : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:border-green-800 hover:text-green-400',
    red: active ? 'bg-red-900 border-red-600 text-red-200' : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:border-red-800 hover:text-red-400',
  }
  return (
    <button type="button" onClick={onClick} className={cn('flex-1 py-2.5 text-sm font-semibold rounded-md border transition-colors', colors[color])}>
      {children}
    </button>
  )
}
