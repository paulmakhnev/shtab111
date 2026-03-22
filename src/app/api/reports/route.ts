import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { auth } from '@/lib/auth'

export async function GET() {
  try {
    const reports = await prisma.weeklyReport.findMany({
      include: {
        object: { select: { id: true, name: true, city: true } },
        author: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json(reports)
  } catch (e) {
    return NextResponse.json({ error: 'Ошибка' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  const session = await auth()
  const user = session?.user as any
  if (!user) return NextResponse.json({ error: 'Нет доступа' }, { status: 401 })

  try {
    const body = await req.json()
    const report = await prisma.weeklyReport.create({
      data: {
        objectId: body.objectId,
        authorId: user.id,
        weekStart: new Date(body.weekStart),
        weekEnd: new Date(body.weekEnd),
        content: body.content,
        issues: body.issues,
        nextSteps: body.nextSteps,
      },
      include: {
        object: { select: { id: true, name: true, city: true } },
        author: { select: { id: true, name: true } },
      },
    })
    return NextResponse.json(report)
  } catch (e) {
    return NextResponse.json({ error: 'Ошибка создания' }, { status: 500 })
  }
}
