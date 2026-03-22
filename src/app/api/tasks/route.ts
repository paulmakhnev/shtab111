import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { auth } from '@/lib/auth'
import { TaskStatus } from '@prisma/client'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const status = searchParams.get('status')
  const priority = searchParams.get('priority')
  const objectId = searchParams.get('objectId')
  const assigneeId = searchParams.get('assigneeId')
  const search = searchParams.get('search')

  try {
    const tasks = await prisma.task.findMany({
      where: {
        ...(status && { status: status as TaskStatus }),
        ...(priority && { priority: priority as any }),
        ...(assigneeId && { assigneeId }),
        ...(objectId && { workBlock: { objectId } }),
        ...(search && {
          OR: [
            { title: { contains: search } },
            { contractor: { contains: search } },
          ],
        }),
      },
      include: {
        workBlock: {
          include: { object: { select: { id: true, name: true, city: true } } },
        },
        assignee: { select: { id: true, name: true } },
        _count: { select: { comments: true, reviews: true } },
      },
      orderBy: [{ status: 'asc' }, { deadline: 'asc' }],
    })
    return NextResponse.json(tasks)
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
    const task = await prisma.task.create({
      data: {
        workBlockId: body.workBlockId,
        title: body.title,
        description: body.description,
        priority: body.priority || 'MEDIUM',
        deadline: new Date(body.deadline),
        assigneeId: body.assigneeId,
        contractor: body.contractor,
      },
    })
    return NextResponse.json(task)
  } catch (e) {
    return NextResponse.json({ error: 'Ошибка создания' }, { status: 500 })
  }
}
