'use client'

import { useEffect, useState } from 'react'
import { ROLE_LABELS, cn } from '@/lib/utils'

const ROLE_BADGE_COLORS: Record<string, string> = {
  ADMIN: 'bg-purple-950 text-purple-300 border-purple-800',
  MANAGER: 'bg-blue-950 text-blue-300 border-blue-800',
  REVIEWER: 'bg-amber-950 text-amber-300 border-amber-800',
  EMPLOYEE: 'bg-zinc-800 text-zinc-300 border-zinc-700',
}

export default function UsersPage() {
  const [users, setUsers] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'EMPLOYEE', position: '', phone: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('/api/users').then((r) => r.json()).then((d) => {
      setUsers(Array.isArray(d) ? d : [])
      setLoading(false)
    })
  }, [])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError('')
    const res = await fetch('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    const data = await res.json()
    if (!res.ok) {
      setError(data.error || 'Ошибка')
      setSaving(false)
      return
    }
    setUsers((prev) => [data, ...prev])
    setShowForm(false)
    setForm({ name: '', email: '', password: '', role: 'EMPLOYEE', position: '', phone: '' })
    setSaving(false)
  }

  return (
    <div className="p-6 max-w-5xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Сотрудники</h1>
          <p className="text-sm text-zinc-500 mt-0.5">{users.length} человек</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 bg-white text-black text-sm font-semibold rounded-md hover:bg-zinc-100 transition-colors"
        >
          + Добавить
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="bg-zinc-900 border border-zinc-700 rounded-lg p-5 space-y-4">
          <h3 className="text-sm font-semibold text-white">Новый пользователь</h3>
          {error && <div className="p-3 bg-red-950 border border-red-900 rounded text-sm text-red-400">{error}</div>}
          <div className="grid grid-cols-2 gap-4">
            <Field label="Имя *" value={form.name} onChange={(v) => setForm({ ...form, name: v })} required />
            <Field label="Email *" type="email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} required />
            <Field label="Пароль *" type="password" value={form.password} onChange={(v) => setForm({ ...form, password: v })} required />
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Роль</label>
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-zinc-500">
                {Object.entries(ROLE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <Field label="Должность" value={form.position} onChange={(v) => setForm({ ...form, position: v })} />
            <Field label="Телефон" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} />
          </div>
          <div className="flex gap-3">
            <button type="submit" disabled={saving} className="px-5 py-2 bg-white text-black text-sm font-semibold rounded-md hover:bg-zinc-100 disabled:opacity-50">
              {saving ? 'Создание...' : 'Создать'}
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="px-5 py-2 text-sm text-zinc-400 hover:text-white">Отмена</button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="text-center py-12 text-zinc-600 font-mono text-sm animate-pulse">Загрузка...</div>
      ) : (
        <div className="bg-zinc-900 border border-zinc-800 rounded-lg overflow-hidden">
          <div className="grid grid-cols-[2fr_2fr_1fr_1fr_1fr] px-5 py-3 border-b border-zinc-800 text-xs text-zinc-500 uppercase tracking-wider font-medium">
            <span>Сотрудник</span>
            <span>Email / Телефон</span>
            <span>Роль</span>
            <span>Задач</span>
            <span>Статус</span>
          </div>
          <div className="divide-y divide-zinc-800/50">
            {users.map((u) => (
              <div key={u.id} className="grid grid-cols-[2fr_2fr_1fr_1fr_1fr] px-5 py-4 items-center hover:bg-white/[0.02] transition-colors">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-zinc-700 flex items-center justify-center text-sm font-bold text-zinc-200 flex-shrink-0">
                    {u.name.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-zinc-200 truncate">{u.name}</div>
                    {u.position && <div className="text-xs text-zinc-600 truncate">{u.position}</div>}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-zinc-400 font-mono truncate">{u.email}</div>
                  {u.phone && <div className="text-xs text-zinc-600 font-mono">{u.phone}</div>}
                </div>
                <div>
                  <span className={cn('status-badge', ROLE_BADGE_COLORS[u.role] || 'bg-zinc-800 text-zinc-400 border-zinc-700')}>
                    {ROLE_LABELS[u.role] || u.role}
                  </span>
                </div>
                <div className="text-sm font-mono text-zinc-400">{u._count?.assignedTasks || 0}</div>
                <div>
                  <span className={cn('status-badge', u.isActive ? 'bg-green-950 text-green-400 border-green-900' : 'bg-zinc-800 text-zinc-500 border-zinc-700')}>
                    {u.isActive ? 'Активен' : 'Заблокирован'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function Field({ label, value, onChange, type = 'text', required }: any) {
  return (
    <div>
      <label className="block text-xs text-zinc-400 mb-1">{label}</label>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} required={required}
        className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-zinc-500 transition-colors" />
    </div>
  )
}
