import { describe, expect, it } from 'vitest'
import { buildPdf } from './image-pdf'

describe('buildPdf', () => {
  it('points every xref entry at its object and keeps the picture bytes', () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 1, 2, 3, 0xff, 0xd9])
    const pdf = buildPdf(jpeg, 800, 600)
    const text = new TextDecoder('latin1').decode(pdf)
    expect(text.startsWith('%PDF-1.4')).toBe(true)
    expect(text).toContain('/MediaBox [0 0 600 450]')
    const start = Number(/startxref\n(\d+)/.exec(text)![1])
    expect(text.slice(start, start + 4)).toBe('xref')
    const offsets = [...text.matchAll(/(\d{10}) 00000 n /g)].map(m => Number(m[1]))
    expect(offsets).toHaveLength(5)
    offsets.forEach((o, i) => expect(text.slice(o).startsWith(`${i + 1} 0 obj`)).toBe(true))
    const at = text.indexOf('stream\n') + 7
    expect([...pdf.slice(at, at + jpeg.length)]).toEqual([...jpeg])
  })
})
