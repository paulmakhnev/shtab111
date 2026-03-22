'use client'

import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const res = await signIn('credentials', {
      email,
      password,
      redirect: false,
    })

    if (res?.error) {
      setError('Неверный email или пароль')
      setLoading(false)
    } else {
      router.push('/dashboard')
    }
  }

  return (
    <div className="min-h-screen bg-[#080808] flex items-center justify-center p-4">
      {/* Grid background */}
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `linear-gradient(hsl(0 0% 100%) 1px, transparent 1px), linear-gradient(90deg, hsl(0 0% 100%) 1px, transparent 1px)`,
          backgroundSize: '40px 40px',
        }}
      />

      <div className="relative w-full max-w-sm">
        {/* Header */}
        <div className="mb-10">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-8 h-8 bg-white rounded-sm flex items-center justify-center">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <rect x="1" y="1" width="6" height="6" fill="#080808"/>
                <rect x="9" y="1" width="6" height="6" fill="#080808"/>
                <rect x="1" y="9" width="6" height="6" fill="#080808"/>
                <rect x="9" y="9" width="6" height="2" fill="#080808"/>
                <rect x="13" y="9" width="2" height="6" fill="#080808"/>
              </svg>
            </div>
            <span className="text-xs font-mono font-medium text-zinc-400 uppercase tracking-[0.2em]">
              Штаб сдачи
            </span>
          </div>

          <h1 className="text-2xl font-semibold text-white mb-1">Вход в систему</h1>
          <p className="text-sm text-zinc-500">Контроль финальных работ и сроков</p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5 uppercase tracking-wider">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-md px-4 py-3 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-600 focus:ring-1 focus:ring-zinc-600 transition-colors"
              placeholder="ivanov@shtab.ru"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5 uppercase tracking-wider">
              Пароль
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-md px-4 py-3 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-600 focus:ring-1 focus:ring-zinc-600 transition-colors"
              placeholder="••••••••"
              required
            />
          </div>

          {error && (
            <div className="bg-red-950 border border-red-900 rounded-md px-4 py-3 text-sm text-red-400">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-white text-black font-semibold text-sm rounded-md py-3 hover:bg-zinc-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed mt-2"
          >
            {loading ? 'Вход...' : 'Войти'}
          </button>
        </form>

        {/* Demo credentials */}
        <div className="mt-8 border border-zinc-800 rounded-md p-4">
          <p className="text-xs font-mono text-zinc-500 mb-3 uppercase tracking-wider">Демо-доступ</p>
          <div className="space-y-1.5">
            {[
              { role: 'Руководитель', email: 'ivanov@shtab.ru', pwd: 'manager123' },
              { role: 'Проверяющий', email: 'petrov@shtab.ru', pwd: 'reviewer123' },
              { role: 'Сотрудник', email: 'sidorov@shtab.ru', pwd: 'emp123' },
            ].map((u) => (
              <button
                key={u.email}
                type="button"
                onClick={() => { setEmail(u.email); setPassword(u.pwd) }}
                className="w-full text-left px-3 py-2 rounded hover:bg-zinc-800/50 transition-colors group"
              >
                <span className="text-xs text-zinc-400 font-mono">{u.role}: </span>
                <span className="text-xs text-zinc-300 font-mono group-hover:text-white transition-colors">{u.email}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
