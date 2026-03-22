'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { formatDate, calcObjectReadiness, STATUS_LABELS, cn } from '@/lib/utils'
import { TaskStatus } from '@prisma/client'

export default function ObjectsPage() {
  const [objects, setObjects] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', city: '', address: '', deadline: '', description: '' })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetch('/api/objects').then((r) => r.json()).then((d) => { setObjects(d); setLoading(false) })
  }, [])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    const res = await fetch('/api/objects', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
    const obj = await res.json()
    setObjects((prev) => [obj, ...prev])
    setShowForm(false)
    setForm({ name: '', city: '', address: '', deadline: '', description: '' })
    setSaving(false)
  }

  if (loading) return <PageLoader />

  return (
    <div className="p-6 max-w-7xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Объекты</h1>
          <p className="text-sm text-zinc-500 mt-0.5">{objects.length} объектов</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 bg-white text-black text-sm font-semibold rounded-md hover:bg-zinc-100 transition-colors"
        >
          + Новый объект
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="bg-zinc-900 border border-zinc-700 rounded-lg p-5 space-y-4">
          <h3 className="text-sm font-semibold text-white">Новый объект</h3>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Название *" value={form.name} onChange={(v) => setForm({ ...form, name: v })} required />
            <Field label="Город" value={form.city} onChange={(v) => setForm({ ...form, city: v })} />
            <Field label="Адрес" value={form.address} onChange={(v) => setForm({ ...form, address: v })} />
            <Field label="Срок сдачи" type="date" value={form.deadline} onChange={(v) => setForm({ ...form, deadline: v })} />
          </div>
          <Field label="Описание" value={form.description} onChange={(v) => setForm({ ...form, description: v })} />
          <div className="flex gap-3">
            <button type="submit" disabled={saving || !form.name} className="px-5 py-2 bg-white text-black text-sm font-semibold rounded-md hover:bg-zinc-100 disabled:opacity-50 transition-colors">
              {saving ? 'Создание...' : 'Создать'}
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="px-5 py-2 text-sm text-zinc-400 hover:text-white transition-colors">
              Отмена
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-3 gap-4">
        {objects.map((obj) => {
          const tasks = obj.workBlocks?.flatMap((b: any) => b.tasks) || []
          const readiness = calcObjectReadiness(tasks)
          const overdueCount = tasks.filter((t: any) => t.status === TaskStatus.OVERDUE).length
          const reviewCount = tasks.filter((t: any) => t.status === TaskStatus.READY_FOR_REVIEW).length
          const daysLeft = obj.deadline ? Math.ceil((new Date(obj.deadline).getTime() - Date.now()) / 86400000) : null

          return (
            <Link
              key={obj.id}
              href={`/objects/${obj.id}`}
              className="block bg-zinc-900 border border-zinc-800 rounded-lg p-5 hover:border-zinc-600 transition-all group"
            >
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="font-bold text-white group-hover:text-zinc-100 transition-colors">{obj.name}</h3>
                  {obj.city && <p className="text-xs text-zinc-500 mt-0.5">{obj.city}</p>}
                  {obj.address && <p className="text-xs text-zinc-600 mt-0.5 truncate max-w-[200px]">{obj.address}</p>}
                </div>
                {overdueCount > 0 && (
                  <span className="text-xs font-bold text-red-400 bg-red-950/50 border border-red-900 px-2 py-0.5 rounded critical-indicator">
                    {overdueCount} просрочено
                  </span>
                )}
              </div>

              <div className="mb-4">
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-zinc-500">Готовность</span>
                  <span className={cn('font-mono font-semibold', readiness === 100 ? 'text-green-400' : readiness > 60 ? 'text-amber-400' : 'text-zinc-300')}>
                    {readiness}%
                  </span>
                </div>
                <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                  <div
                    className={cn('h-full rounded-full transition-all duration-500', readiness === 100 ? 'bg-green-500' : readiness > 60 ? 'bg-amber-500' : 'bg-zinc-400')}
                    style={{ width: `${readiness}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="text-center">
                  <div className="font-mono font-bold text-white">{tasks.length}</div>
                  <div className="text-zinc-600">задач</div>
                </div>
                <div className="text-center">
                  <div className={cn('font-mono font-bold', overdueCount > 0 ? 'text-red-400' : 'text-zinc-600')}>{overdueCount}</div>
                  <div className="text-zinc-600">просрочено</div>
                </div>
                <div className="text-center">
                  <div className={cn('font-mono font-bold', reviewCount > 0 ? 'text-amber-400' : 'text-zinc-600')}>{reviewCount}</div>
                  <div className="text-zinc-600">проверке</div>
                </div>
              </div>

              {obj.deadline && (
                <div className={cn('mt-3 pt-3 border-t border-zinc-800 text-xs font-mono', daysLeft !== null && daysLeft < 0 ? 'text-red-400' : daysLeft !== null && daysLeft < 7 ? 'text-amber-400' : 'text-zinc-500')}>
                  {daysLeft !== null && daysLeft < 0
                    ? `⚠ Просрочен на ${Math.abs(daysLeft)} дн.`
                    : daysLeft !== null && daysLeft === 0
                    ? '⚠ Срок сегодня'
                    : `Срок: ${formatDate(obj.deadline)}`}
                </div>
              )}
            </Link>
          )
        })}
      </div>
    </div>
  )
}

function Field({ label, value, onChange, type = 'text', required }: any) {
  return (
    <div>
      <label className="block text-xs text-zinc-400 mb-1">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-zinc-500 transition-colors"
      />
    </div>
  )
}

function PageLoader() {
  return (
    <div className="flex items-center justify-center h-96">
      <div className="text-zinc-600 font-mono text-sm animate-pulse">Загрузка...</div>
    </div>
  )
}
