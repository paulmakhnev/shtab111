import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { TaskStatus, Priority } from '@prisma/client'
import { format, isAfter, isBefore, differenceInDays } from 'date-fns'
import { ru } from 'date-fns/locale'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return '—'
  return format(new Date(date), 'dd.MM.yyyy', { locale: ru })
}

export function formatDateTime(date: Date | string | null | undefined): string {
  if (!date) return '—'
  return format(new Date(date), 'dd.MM.yyyy HH:mm', { locale: ru })
}

export function isOverdue(deadline: Date | string, status: TaskStatus): boolean {
  if (status === TaskStatus.ACCEPTED) return false
  return isBefore(new Date(deadline), new Date())
}

export function daysOverdue(deadline: Date | string): number {
  const diff = differenceInDays(new Date(), new Date(deadline))
  return Math.max(0, diff)
}

export function daysUntil(deadline: Date | string): number {
  return differenceInDays(new Date(deadline), new Date())
}

export const STATUS_LABELS: Record<TaskStatus, string> = {
  NOT_STARTED: 'Не начата',
  IN_PROGRESS: 'В работе',
  READY_FOR_REVIEW: 'На проверке',
  ACCEPTED: 'Принята',
  RETURNED: 'Возвращена',
  OVERDUE: 'Просрочена',
}

export const STATUS_COLORS: Record<TaskStatus, string> = {
  NOT_STARTED: 'bg-zinc-800 text-zinc-300 border-zinc-700',
  IN_PROGRESS: 'bg-blue-950 text-blue-300 border-blue-800',
  READY_FOR_REVIEW: 'bg-amber-950 text-amber-300 border-amber-800',
  ACCEPTED: 'bg-green-950 text-green-300 border-green-800',
  RETURNED: 'bg-orange-950 text-orange-300 border-orange-800',
  OVERDUE: 'bg-red-950 text-red-300 border-red-800',
}

export const STATUS_DOT: Record<TaskStatus, string> = {
  NOT_STARTED: 'bg-zinc-500',
  IN_PROGRESS: 'bg-blue-400',
  READY_FOR_REVIEW: 'bg-amber-400',
  ACCEPTED: 'bg-green-400',
  RETURNED: 'bg-orange-400',
  OVERDUE: 'bg-red-500',
}

export const PRIORITY_LABELS: Record<Priority, string> = {
  LOW: 'Низкий',
  MEDIUM: 'Средний',
  HIGH: 'Высокий',
  CRITICAL: 'Критический',
}

export const PRIORITY_COLORS: Record<Priority, string> = {
  LOW: 'text-zinc-400',
  MEDIUM: 'text-zinc-200',
  HIGH: 'text-amber-400',
  CRITICAL: 'text-red-400',
}

export function getTaskCompletion(status: TaskStatus): number {
  const map: Record<TaskStatus, number> = {
    NOT_STARTED: 0,
    IN_PROGRESS: 50,
    RETURNED: 40,
    READY_FOR_REVIEW: 90,
    ACCEPTED: 100,
    OVERDUE: 0,
  }
  return map[status]
}

export function calcObjectReadiness(tasks: { status: TaskStatus }[]): number {
  if (tasks.length === 0) return 0
  const total = tasks.reduce((sum, t) => sum + getTaskCompletion(t.status), 0)
  return Math.round(total / tasks.length)
}

export const ROLE_LABELS: Record<string, string> = {
  ADMIN: 'Администратор',
  MANAGER: 'Руководитель',
  EMPLOYEE: 'Сотрудник',
  REVIEWER: 'Проверяющий',
}
