import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { STATUS_LABELS, PRIORITY_LABELS, formatDate } from '@/lib/utils'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const objectId = searchParams.get('objectId')
  const status = searchParams.get('status')

  try {
    const tasks = await prisma.task.findMany({
      where: {
        ...(objectId && { workBlock: { objectId } }),
        ...(status && { status: status as any }),
      },
      include: {
        workBlock: { include: { object: true } },
        assignee: { select: { name: true } },
      },
      orderBy: [{ workBlock: { object: { name: 'asc' } } }, { deadline: 'asc' }],
    })

    const rows = [
      ['Объект', 'Блок работ', 'Задача', 'Статус', 'Приоритет', 'Срок', 'Ответственный', 'Подрядчик'].join(';'),
      ...tasks.map((t) =>
        [
          t.workBlock.object.name,
          t.workBlock.name,
          t.title,
          STATUS_LABELS[t.status],
          PRIORITY_LABELS[t.priority],
          formatDate(t.deadline),
          t.assignee?.name || '—',
          t.contractor || '—',
        ]
          .map((v) => `"${v}"`)
          .join(';')
      ),
    ].join('\n')

    const bom = '\uFEFF'
    return new NextResponse(bom + rows, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="tasks-${Date.now()}.csv"`,
      },
    })
  } catch (e) {
    return NextResponse.json({ error: 'Ошибка экспорта' }, { status: 500 })
  }
}
