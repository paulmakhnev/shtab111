'use client'

import { useEffect, useState } from 'react'
import { formatDate, cn } from '@/lib/utils'

export default function ReportsPage() {
  const [reports, setReports] = useState<any[]>([])
  const [objects, setObjects] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ objectId: '', weekStart: '', weekEnd: '', content: '', issues: '', nextSteps: '' })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    Promise.all([
      fetch('/api/reports').then((r) => r.json()),
      fetch('/api/objects').then((r) => r.json()),
    ]).then(([reps, objs]) => {
      setReports(Array.isArray(reps) ? reps : [])
      setObjects(Array.isArray(objs) ? objs : [])
      setLoading(false)
    })
  }, [])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    const res = await fetch('/api/reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    const rep = await res.json()
    setReports((prev) => [rep, ...prev])
    setShowForm(false)
    setForm({ objectId: '', weekStart: '', weekEnd: '', content: '', issues: '', nextSteps: '' })
    setSaving(false)
  }

  return (
    <div className="p-6 max-w-5xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Недельные отчёты</h1>
          <p className="text-sm text-zinc-500 mt-0.5">{reports.length} отчётов</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 bg-white text-black text-sm font-semibold rounded-md hover:bg-zinc-100 transition-colors"
        >
          + Новый отчёт
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="bg-zinc-900 border border-zinc-700 rounded-lg p-5 space-y-4">
          <h3 className="text-sm font-semibold text-white">Новый недельный отчёт</h3>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Объект *</label>
              <select
                value={form.objectId}
                onChange={(e) => setForm({ ...form, objectId: e.target.value })}
                required
                className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-zinc-500"
              >
                <option value="">Выберите объект</option>
                {objects.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Начало недели *</label>
              <input type="date" value={form.weekStart} onChange={(e) => setForm({ ...form, weekStart: e.target.value })} required
                className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-zinc-500" />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Конец недели *</label>
              <input type="date" value={form.weekEnd} onChange={(e) => setForm({ ...form, weekEnd: e.target.value })} required
                className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-zinc-500" />
            </div>
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Содержание отчёта *</label>
            <textarea value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} rows={4} required
              className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-zinc-500 resize-none"
              placeholder="Что выполнено за неделю..." />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Проблемы и риски</label>
            <textarea value={form.issues} onChange={(e) => setForm({ ...form, issues: e.target.value })} rows={2}
              className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-zinc-500 resize-none"
              placeholder="Выявленные проблемы, риски..." />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Следующие шаги</label>
            <textarea value={form.nextSteps} onChange={(e) => setForm({ ...form, nextSteps: e.target.value })} rows={2}
              className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-zinc-500 resize-none"
              placeholder="Планы на следующую неделю..." />
          </div>
          <div className="flex gap-3">
            <button type="submit" disabled={saving} className="px-5 py-2 bg-white text-black text-sm font-semibold rounded-md hover:bg-zinc-100 disabled:opacity-50">
              {saving ? 'Сохранение...' : 'Сохранить отчёт'}
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="px-5 py-2 text-sm text-zinc-400 hover:text-white">Отмена</button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="text-center py-12 text-zinc-600 font-mono text-sm animate-pulse">Загрузка...</div>
      ) : reports.length === 0 ? (
        <div className="text-center py-12 text-zinc-600 text-sm">Отчётов пока нет</div>
      ) : (
        <div className="space-y-4">
          {reports.map((r) => (
            <div key={r.id} className="bg-zinc-900 border border-zinc-800 rounded-lg p-5">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-white">{r.object?.name}</span>
                    <span className="text-xs text-zinc-500 font-mono">
                      {formatDate(r.weekStart)} — {formatDate(r.weekEnd)}
                    </span>
                  </div>
                  <div className="text-xs text-zinc-600 mt-0.5">Автор: {r.author?.name}</div>
                </div>
              </div>
              <p className="text-sm text-zinc-300 leading-relaxed mb-3">{r.content}</p>
              {r.issues && (
                <div className="mt-3 p-3 bg-red-950/30 border border-red-900/50 rounded-md">
                  <p className="text-xs font-semibold text-red-400 mb-1 uppercase tracking-wider">Проблемы</p>
                  <p className="text-sm text-red-300">{r.issues}</p>
                </div>
              )}
              {r.nextSteps && (
                <div className="mt-3 p-3 bg-blue-950/30 border border-blue-900/50 rounded-md">
                  <p className="text-xs font-semibold text-blue-400 mb-1 uppercase tracking-wider">Следующие шаги</p>
                  <p className="text-sm text-blue-300">{r.nextSteps}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
