import { describe, expect, it } from 'vitest'
import { notesFor } from './whats-new'

const LOG = '# Changelog\n\n## Unreleased\n\n- not yet\n\n## 1.9.14 - 2026-12-18\n\n- First thing.\n- Second thing.\n\n## 1.9.13 - 2026-12-17\n\n- Older.\n'

describe('notesFor', () => {
  it('returns only the bullets of that version', () => {
    expect(notesFor('1.9.14', LOG)).toEqual(['First thing.', 'Second thing.'])
    expect(notesFor('1.9.13', LOG)).toEqual(['Older.'])
    expect(notesFor('2.0.0', LOG)).toEqual([])
  })
})
