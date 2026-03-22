import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import Sidebar from '@/components/layout/Sidebar'
import { ROLE_LABELS } from '@/lib/utils'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth()
  if (!session?.user) redirect('/login')

  const user = session.user as any
  const roleLabel = ROLE_LABELS[user.role] || user.role

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar userName={user.name || 'Пользователь'} userRole={roleLabel} />
      <main className="flex-1 overflow-y-auto">
        {children}
      </main>
    </div>
  )
}
