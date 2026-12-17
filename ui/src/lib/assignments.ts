import type { Assignment } from '@/api'
import { byDue } from '@/format'

export type Sort = 'newest' | 'oldest' | 'due' | 'due-desc'
export const SORTS: [Sort, string][] = [['newest', 'Newest first'], ['oldest', 'Oldest first'], ['due', 'Due soonest'], ['due-desc', 'Due latest']]

export const hasMarks = (a: Assignment) => !!a.marks && !/not marked/i.test(a.marks)
const time = (iso?: string | null) => (iso ? new Date(iso).getTime() : 0)
const number = (a: Assignment) => Number.parseInt(a.assign_no, 10) || 0

/** Which the teacher posted first: when it appeared, then the deadline first set, then its number. */
export const byAdded = (a: Assignment, b: Assignment) =>
  time(a.added_at) - time(b.added_at) || time(a.original_due_at ?? a.due_at) - time(b.original_due_at ?? b.due_at) || number(a) - number(b)

export function sortRows(rows: Assignment[], sort: Sort, byCourse = false): Assignment[] {
  if (sort === 'due') return [...rows].sort(byDue)
  if (sort === 'due-desc') return [...rows].sort((a, b) => byDue(b, a))
  // inside one course the portal's own number is the true order
  const older = byCourse ? (a: Assignment, b: Assignment) => number(a) - number(b) || byAdded(a, b) : byAdded
  return [...rows].sort((a, b) => (sort === 'oldest' ? older(a, b) : older(b, a)))
}

const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

export function addedLabel(a: Assignment): string {
  if (a.added_known && a.added_at) return day(a.added_at)
  return a.first_sync ? `before ${day(a.first_sync + 'T00:00:00')}` : '–'
}

export const isNew = (a: Assignment, now: number) => !!a.added_known && now - time(a.added_at) < 7 * 864e5
