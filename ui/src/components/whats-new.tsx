import { useEffect, useState } from 'react'
import changelog from '../../../CHANGELOG.md?raw'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'

/** The bullet points of one version in the changelog, or [] when it has none. */
export function notesFor(version: string, text: string = changelog): string[] {
  const start = text.split(/\r?\n/).findIndex(l => l.startsWith(`## ${version} `) || l.trim() === `## ${version}`)
  if (start < 0) return []
  const out: string[] = []
  for (const l of text.split(/\r?\n/).slice(start + 1)) {
    if (l.startsWith('## ')) break
    if (l.startsWith('- ')) out.push(l.slice(2).trim())
  }
  return out
}

const KEY = 'am:seen-version'

/** Once after each update: what changed. A first install only records the version. */
export function WhatsNew({ version }: { version?: string }) {
  const [open, setOpen] = useState(false)
  const notes = version ? notesFor(version) : []
  useEffect(() => {
    if (!version) return
    const seen = localStorage.getItem(KEY)
    localStorage.setItem(KEY, version)
    if (seen && seen !== version && notes.length) setOpen(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version])
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>What's new in {version}</DialogTitle>
          <DialogDescription>You just updated. Here is what changed.</DialogDescription>
        </DialogHeader>
        <ul className="flex max-h-80 flex-col gap-2.5 overflow-y-auto text-sm">
          {notes.map(n => <li key={n} className="flex gap-2"><span className="bg-primary mt-2 size-1.5 shrink-0 rounded-full" aria-hidden /><span className="text-pretty">{n}</span></li>)}
        </ul>
        <DialogFooter><Button onClick={() => setOpen(false)}>Got it</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
