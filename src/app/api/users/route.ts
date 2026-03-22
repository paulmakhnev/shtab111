import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { auth } from '@/lib/auth'
import bcrypt from 'bcryptjs'

export async function GET() {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true, name: true, email: true, role: true,
        position: true, phone: true, isActive: true, createdAt: true,
        _count: { select: { assignedTasks: true } },
      },
      orderBy: { name: 'asc' },
    })
    return NextResponse.json(users)
  } catch (e) {
    return NextResponse.json({ error: 'Ошибка' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  const session = await auth()
  const user = session?.user as any
  if (!user || !['ADMIN', 'MANAGER'].includes(user.role)) {
    return NextResponse.json({ error: 'Нет доступа' }, { status: 403 })
  }
  try {
    const body = await req.json()
    if (!body.email || !body.password || !body.name) {
      return NextResponse.json({ error: 'Заполните все поля' }, { status: 400 })
    }
    const existing = await prisma.user.findUnique({ where: { email: body.email } })
    if (existing) return NextResponse.json({ error: 'Email уже занят' }, { status: 400 })

    const newUser = await prisma.user.create({
      data: {
        name: body.name,
        email: body.email,
        passwordHash: bcrypt.hashSync(body.password, 10),
        role: body.role || 'EMPLOYEE',
        position: body.position,
        phone: body.phone,
      },
    })
    const { passwordHash: _, ...safe } = newUser
    return NextResponse.json(safe)
  } catch (e) {
    return NextResponse.json({ error: 'Ошибка создания' }, { status: 500 })
  }
}
