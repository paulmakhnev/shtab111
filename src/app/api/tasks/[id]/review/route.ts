import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { auth } from '@/lib/auth'
import { ReviewDecision, TaskStatus } from '@prisma/client'

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth()
  const user = session?.user as any
  if (!user || !['REVIEWER', 'MANAGER', 'ADMIN'].includes(user.role)) {
    return NextResponse.json({ error: 'Только проверяющий может принимать задачи' }, { status: 403 })
  }

  try {
    const body = await req.json()
    const { decision, comment, newDeadline } = body

    if (!decision) return NextResponse.json({ error: 'Укажите решение' }, { status: 400 })
    if (decision === ReviewDecision.RETURNED && !comment?.trim()) {
      return NextResponse.json({ error: 'При возврате обязателен комментарий' }, { status: 400 })
    }
    if (decision === ReviewDecision.RETURNED && !newDeadline) {
      return NextResponse.json({ error: 'При возврате обязателен новый срок' }, { status: 400 })
    }

    const task = await prisma.task.findUnique({ where: { id: params.id } })
    if (!task) return NextResponse.json({ error: 'Задача не найдена' }, { status: 404 })
    if (task.status !== TaskStatus.READY_FOR_REVIEW) {
      return NextResponse.json({ error: 'Задача не отправлена на проверку' }, { status: 400 })
    }

    const [review] = await prisma.$transaction([
      prisma.taskReview.create({
        data: {
          taskId: params.id,
          reviewerId: user.id,
          decision: decision as ReviewDecision,
          comment: comment?.trim(),
          newDeadline: newDeadline ? new Date(newDeadline) : undefined,
        },
      }),
      prisma.task.update({
        where: { id: params.id },
        data: {
          status: decision === ReviewDecision.ACCEPTED ? TaskStatus.ACCEPTED : TaskStatus.RETURNED,
          ...(decision === ReviewDecision.RETURNED && {
            returnedAt: new Date(),
            returnDeadline: new Date(newDeadline),
            deadline: new Date(newDeadline),
          }),
        },
      }),
      prisma.taskComment.create({
        data: {
          taskId: params.id,
          authorId: user.id,
          content:
            decision === ReviewDecision.ACCEPTED
              ? '✅ Задача принята проверяющим'
              : `❌ Задача возвращена: ${comment}. Новый срок: ${new Date(newDeadline).toLocaleDateString('ru')}`,
          isSystem: true,
        },
      }),
    ])

    return NextResponse.json(review)
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: 'Ошибка' }, { status: 500 })
  }
}
