import { useState } from 'react'
import { AlarmClockOff, BellOff, ChevronDown, CircleCheck } from 'lucide-react'
import type { Assignment } from '@/api'
import { Alert } from '@/components/inline-alert'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'

const clock = (ms: number) => new Date(ms).toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' })

function untilTomorrowMorning(now: number): number {
  const d = new Date(now)
  d.setDate(d.getDate() + 1); d.setHours(8, 0, 0, 0)
  return Math.round((d.getTime() - now) / 60000)
}

/** Quiet for one assignment while the student works on it. */
export function Snooze({ a, now, disabled, onSnooze, onDone }: { a: Assignment; now: number; disabled: boolean; onSnooze: (minutes: number) => void; onDone: (on: boolean) => void }) {
  const [hours, setHours] = useState('')
  const [typing, setTyping] = useState(false)
  const until = a.snoozed_until ? new Date(a.snoozed_until).getTime() : 0
  const custom = Math.round(Number(hours) * 60)
  const pastDue = !!a.due_at && until >= new Date(a.due_at).getTime()
  return (
    <section className="flex flex-col items-start gap-2.5">
      {a.reminders_off ? (
        <div className="flex w-full items-center justify-between gap-3 rounded-lg border p-2.5 text-sm">
          <span className="flex items-center gap-2"><CircleCheck className="text-success size-4" />Marked done: no more reminders for this deadline</span>
          <Button variant="outline" size="sm" className="h-7" disabled={disabled} onClick={() => onDone(false)}>Turn back on</Button>
        </div>
      ) : until > now ? (
        <>
          <div className="flex w-full items-center justify-between gap-3 rounded-lg border p-2.5 text-sm">
            <span className="flex items-center gap-2"><BellOff className="text-muted-foreground size-4" />Snoozed until <span className="num">{clock(until)}</span></span>
            <Button variant="outline" size="sm" className="h-7" disabled={disabled} onClick={() => onSnooze(0)}><AlarmClockOff />Resume</Button>
          </div>
          {pastDue && <Alert tone="warning">That is after the deadline, so nothing will remind you before it.</Alert>}
        </>
      ) : (
        <>
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button variant="outline" size="sm" disabled={disabled}><BellOff />Snooze reminders<ChevronDown /></Button></DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              {([['1 hour', 60], ['3 hours', 180], ['6 hours', 360]] as const).map(([label, m]) => (
                <DropdownMenuItem key={m} onSelect={() => onSnooze(m)}>{label}</DropdownMenuItem>
              ))}
              <DropdownMenuItem onSelect={() => onSnooze(untilTomorrowMorning(Date.now()))}>Until 8 AM tomorrow</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => setTyping(true)}>Custom…</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => onDone(true)}><CircleCheck />Done: stop reminding me</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          {typing && (
            <form className="flex items-center gap-2" onSubmit={e => { e.preventDefault(); if (custom >= 5) { onSnooze(custom); setHours(''); setTyping(false) } }}>
              <Input type="number" inputMode="decimal" min="0.1" max="168" step="any" value={hours} onChange={e => setHours(e.target.value)}
                aria-label="Custom snooze in hours" placeholder="Hours" className="h-8 w-24" />
              <Button type="submit" variant="outline" size="sm" disabled={disabled || !(custom >= 5)}>Snooze</Button>
            </form>
          )}
        </>
      )}
    </section>
  )
}
