import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Штаб сдачи объектов',
  description: 'Система управления финальными работами и сдачей строительных объектов',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className="dark">
      <body className="min-h-screen bg-background antialiased">
        {children}
      </body>
    </html>
  )
}
