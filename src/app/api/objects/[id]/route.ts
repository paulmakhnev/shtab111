import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const object = await prisma.object.findUnique({
      where: { id: params.id },
      include: {
        workBlocks: {
          include: {
            tasks: {
              include: {
                assignee: { select: { id: true, name: true, role: true } },
                reviews: {
                  include: { reviewer: { select: { id: true, name: true } } },
                  orderBy: { createdAt: 'desc' },
                },
                _count: { select: { comments: true, attachments: true } },
              },
              orderBy: { deadline: 'asc' },
            },
          },
          orderBy: { order: 'asc' },
        },
        reports: {
          include: { author: { select: { id: true, name: true } } },
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
      },
    })

    if (!object) return NextResponse.json({ error: 'Не найден' }, { status: 404 })
    return NextResponse.json(object)
  } catch (e) {
    return NextResponse.json({ error: 'Ошибка' }, { status: 500 })
  }
}
