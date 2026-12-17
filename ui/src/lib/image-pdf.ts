/** A pasted screenshot as a one-page PDF: the portal takes no pictures. The page is the picture's own size. */
export function buildPdf(jpeg: Uint8Array, width: number, height: number): Uint8Array<ArrayBuffer> {
  const w = Math.round(width * 0.75), h = Math.round(height * 0.75)   // screen pixels to PDF points
  const enc = new TextEncoder()
  const parts: Uint8Array[] = []
  const offsets: number[] = []
  let size = 0
  const push = (x: string | Uint8Array) => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); size += b.length }
  const object = (n: number, head: string, stream?: Uint8Array) => {
    offsets[n] = size
    push(`${n} 0 obj\n${head}\n`)
    if (stream) { push('stream\n'); push(stream); push('\nendstream\n') }
    push('endobj\n')
  }
  const draw = enc.encode(`q ${w} 0 0 ${h} 0 0 cm /Im Do Q`)
  push('%PDF-1.4\n')
  object(1, '<< /Type /Catalog /Pages 2 0 R >>')
  object(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>')
  object(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /Im 4 0 R >> >> /Contents 5 0 R >>`)
  object(4, `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>`, jpeg)
  object(5, `<< /Length ${draw.length} >>`, draw)
  const xref = size
  push(`xref\n0 6\n0000000000 65535 f \n${offsets.slice(1).map(o => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`)
  push(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`)
  const out = new Uint8Array(size)
  let at = 0
  for (const p of parts) { out.set(p, at); at += p.length }
  return out
}

export async function imageToPdf(image: Blob, name: string): Promise<File> {
  const bitmap = await createImageBitmap(image)
  const canvas = document.createElement('canvas')
  canvas.width = bitmap.width; canvas.height = bitmap.height
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height)   // JPEG has no transparency
  ctx.drawImage(bitmap, 0, 0)
  bitmap.close()
  const jpeg = await new Promise<Blob>((ok, bad) => canvas.toBlob(b => b ? ok(b) : bad(new Error('no image')), 'image/jpeg', 0.92))
  return new File([buildPdf(new Uint8Array(await jpeg.arrayBuffer()), canvas.width, canvas.height)], name, { type: 'application/pdf' })
}
