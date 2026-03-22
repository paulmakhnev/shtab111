import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { auth } from '@/lib/auth'
import { TaskStatus } from '@prisma/client'

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const task = await prisma.task.findUnique({
      where: { id: params.id },
      include: {
        workBlock: { include: { object: true } },
        assignee: { select: { id: true, name: true, email: true, phone: true, position: true } },
        comments: {
          include: { author: { select: { id: true, name: true, role: true } } },
          orderBy: { createdAt: 'asc' },
        },
        attachments: true,
        reviews: {
          include: { reviewer: { select: { id: true, name: true } } },
          orderBy: { createdAt: 'desc' },
        },
      },
    })
    if (!task) return NextResponse.json({ error: 'Не найдена' }, { status: 404 })
    return NextResponse.json(task)
  } catch (e) {
    return NextResponse.json({ error: 'Ошибка' }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth()
  const user = session?.user as any
  if (!user) return NextResponse.json({ error: 'Нет доступа' }, { status: 401 })

  try {
    const body = await req.json()

    // Employee can only set READY_FOR_REVIEW or IN_PROGRESS
    if (user.role === 'EMPLOYEE') {
      const allowed = [TaskStatus.IN_PROGRESS, TaskStatus.READY_FOR_REVIEW]
      if (body.status && !allowed.includes(body.status)) {
        return NextResponse.json({ error: 'Нет прав' }, { status: 403 })
      }
    }

    const task = await prisma.task.update({
      where: { id: params.id },
      data: {
        ...(body.status && { status: body.status }),
        ...(body.title && { title: body.title }),
        ...(body.description !== undefined && { description: body.description }),
        ...(body.deadline && { deadline: new Date(body.deadline) }),
        ...(body.assigneeId !== undefined && { assigneeId: body.assigneeId }),
        ...(body.contractor !== undefined && { contractor: body.contractor }),
        ...(body.priority && { priority: body.priority }),
      },
    })

    // Auto system comment on status change
    if (body.status) {
      const labels: Record<string, string> = {
        IN_PROGRESS: 'взята в работу',
        READY_FOR_REVIEW: 'отправлена на проверку',
        OVERDUE: 'переведена в статус «Просрочена»',
      }
      if (labels[body.status]) {
        await prisma.taskComment.create({
          data: {
            taskId: params.id,
            authorId: user.id,
            content: `Задача ${labels[body.status]}`,
            isSystem: true,
          },
        })
      }
    }

    return NextResponse.json(task)
  } catch (e) {
    return NextResponse.json({ error: 'Ошибка обновления' }, { status: 500 })
  }
}
