import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { auth } from '@/lib/auth'

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth()
  const user = session?.user as any
  if (!user) return NextResponse.json({ error: 'Нет доступа' }, { status: 401 })

  try {
    const body = await req.json()
    if (!body.content?.trim()) return NextResponse.json({ error: 'Пустой комментарий' }, { status: 400 })

    const comment = await prisma.taskComment.create({
      data: {
        taskId: params.id,
        authorId: user.id,
        content: body.content.trim(),
      },
      include: { author: { select: { id: true, name: true, role: true } } },
    })
    return NextResponse.json(comment)
  } catch (e) {
    return NextResponse.json({ error: 'Ошибка' }, { status: 500 })
  }
}
