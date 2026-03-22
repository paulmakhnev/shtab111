import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { auth } from '@/lib/auth'

export async function GET() {
  try {
    const objects = await prisma.object.findMany({
      include: {
        workBlocks: {
          include: {
            tasks: {
              select: { id: true, status: true, priority: true, deadline: true },
            },
          },
          orderBy: { order: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json(objects)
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
    const object = await prisma.object.create({
      data: {
        name: body.name,
        address: body.address,
        city: body.city,
        description: body.description,
        deadline: body.deadline ? new Date(body.deadline) : undefined,
      },
    })
    return NextResponse.json(object)
  } catch (e) {
    return NextResponse.json({ error: 'Ошибка создания' }, { status: 500 })
  }
}
