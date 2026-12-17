import { describe, expect, it } from 'vitest'
import type { Assignment } from '@/api'
import { addedLabel, isNew, sortRows } from './assignments'

const a = (assign_no: string, over: Partial<Assignment>) => ({ id: assign_no, assign_no, course: 'C', ...over }) as Assignment
const older = a('9', { added_at: '2026-11-10T10:00:00', original_due_at: '2026-11-10T23:55:00', due_at: '2026-12-30T23:55:00' })
const sameTime = a('10', { added_at: '2026-11-10T10:00:00', original_due_at: '2026-11-10T23:55:00', due_at: '2026-12-01T23:55:00' })
const newer = a('11', { added_at: '2026-12-14T09:00:00', added_known: true, due_at: '2026-12-20T23:55:00', first_sync: '2026-11-28' })
const ids = (rows: Assignment[]) => rows.map(r => r.id)

describe('assignment order', () => {
  it('puts the newest posted first, by number when nothing else differs', () => {
    expect(ids(sortRows([older, newer, sameTime], 'newest'))).toEqual(['11', '10', '9'])
    expect(ids(sortRows([newer, sameTime, older], 'oldest'))).toEqual(['9', '10', '11'])
    expect(ids(sortRows([older, newer, sameTime], 'due'))).toEqual(['10', '11', '9'])
  })
  it('follows the portal number inside a course', () => {
    const odd = a('12', { added_at: '2026-01-01T00:00:00' })
    expect(ids(sortRows([older, odd, sameTime], 'newest', true))).toEqual(['12', '10', '9'])
  })
  it('says honestly when the posting day is not known', () => {
    expect(addedLabel(newer)).toBe('14 Dec')
    expect(addedLabel({ ...older, first_sync: '2026-11-28' })).toBe('before 28 Nov')
    expect(isNew(newer, new Date('2026-12-18').getTime())).toBe(true)
    expect(isNew(older, new Date('2026-11-12').getTime())).toBe(false)
  })
})
