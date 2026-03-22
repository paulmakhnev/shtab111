import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { TaskStatus } from '@prisma/client'

export async function GET() {
  try {
    const now = new Date()

    // Auto-update overdue tasks
    await prisma.task.updateMany({
      where: {
        status: { in: [TaskStatus.NOT_STARTED, TaskStatus.IN_PROGRESS, TaskStatus.RETURNED] },
        deadline: { lt: now },
      },
      data: { status: TaskStatus.OVERDUE, overdueSince: now },
    })

    const [overdueTasks, reviewTasks, criticalTasks, objects, allTasks] = await Promise.all([
      prisma.task.findMany({
        where: { status: TaskStatus.OVERDUE },
        include: {
          workBlock: { include: { object: true } },
          assignee: true,
        },
        orderBy: { deadline: 'asc' },
        take: 20,
      }),
      prisma.task.findMany({
        where: { status: TaskStatus.READY_FOR_REVIEW },
        include: {
          workBlock: { include: { object: true } },
          assignee: true,
        },
        orderBy: { deadline: 'asc' },
        take: 20,
      }),
      prisma.task.findMany({
        where: {
          priority: 'CRITICAL',
          status: { notIn: [TaskStatus.ACCEPTED] },
        },
        include: {
          workBlock: { include: { object: true } },
          assignee: true,
        },
        orderBy: { deadline: 'asc' },
        take: 20,
      }),
      prisma.object.findMany({
        include: {
          workBlocks: { include: { tasks: true } },
        },
      }),
      prisma.task.findMany({
        include: { assignee: true },
        where: { status: { notIn: [TaskStatus.ACCEPTED] } },
      }),
    ])

    // Problem contractors
    const contractorMap: Record<string, { name: string; overdue: number; returned: number; total: number }> = {}
    const overdueAndReturned = await prisma.task.findMany({
      where: { status: { in: [TaskStatus.OVERDUE, TaskStatus.RETURNED] }, contractor: { not: null } },
    })
    for (const t of overdueAndReturned) {
      if (!t.contractor) continue
      if (!contractorMap[t.contractor]) contractorMap[t.contractor] = { name: t.contractor, overdue: 0, returned: 0, total: 0 }
      if (t.status === TaskStatus.OVERDUE) contractorMap[t.contractor].overdue++
      if (t.status === TaskStatus.RETURNED) contractorMap[t.contractor].returned++
      contractorMap[t.contractor].total++
    }
    const problemContractors = Object.values(contractorMap)
      .sort((a, b) => b.total - a.total)
      .slice(0, 5)

    // Problem employees
    const employeeMap: Record<string, { id: string; name: string; overdue: number; returned: number; total: number }> = {}
    for (const t of allTasks) {
      if (!t.assigneeId || !t.assignee) continue
      if (t.status !== TaskStatus.OVERDUE && t.status !== TaskStatus.RETURNED) continue
      if (!employeeMap[t.assigneeId]) employeeMap[t.assigneeId] = { id: t.assigneeId, name: t.assignee.name, overdue: 0, returned: 0, total: 0 }
      if (t.status === TaskStatus.OVERDUE) employeeMap[t.assigneeId].overdue++
      if (t.status === TaskStatus.RETURNED) employeeMap[t.assigneeId].returned++
      employeeMap[t.assigneeId].total++
    }
    const problemEmployees = Object.values(employeeMap)
      .sort((a, b) => b.total - a.total)
      .slice(0, 5)

    // Object risk
    const objectsWithRisk = objects.map((obj) => {
      const tasks = obj.workBlocks.flatMap((b) => b.tasks)
      const total = tasks.length
      const overdueCount = tasks.filter((t) => t.status === TaskStatus.OVERDUE).length
      const returnedCount = tasks.filter((t) => t.status === TaskStatus.RETURNED).length
      const acceptedCount = tasks.filter((t) => t.status === TaskStatus.ACCEPTED).length
      const readiness = total > 0 ? Math.round((acceptedCount / total) * 100) : 0

      let risk: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' = 'LOW'
      const overdueRatio = total > 0 ? overdueCount / total : 0
      if (overdueRatio > 0.3 || overdueCount > 5) risk = 'CRITICAL'
      else if (overdueRatio > 0.15 || overdueCount > 2) risk = 'HIGH'
      else if (overdueRatio > 0.05 || overdueCount > 0) risk = 'MEDIUM'

      return {
        id: obj.id,
        name: obj.name,
        city: obj.city,
        deadline: obj.deadline,
        total,
        overdueCount,
        returnedCount,
        acceptedCount,
        readiness,
        risk,
      }
    })

    const stats = {
      overdueCount: overdueTasks.length,
      reviewCount: reviewTasks.length,
      criticalCount: criticalTasks.length,
      objectsCount: objects.length,
    }

    return NextResponse.json({
      stats,
      overdueTasks,
      reviewTasks,
      criticalTasks,
      objectsWithRisk,
      problemContractors,
      problemEmployees,
    })
  } catch (error) {
    console.error('Dashboard API error:', error)
    return NextResponse.json({ error: 'Ошибка сервера' }, { status: 500 })
  }
}
