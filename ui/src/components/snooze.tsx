import { useState } from 'react'
import { AlarmClockOff, BellOff } from 'lucide-react'
import type { Assignment } from '@/api'
import { Alert } from '@/components/inline-alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

const clock = (ms: number) => new Date(ms).toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' })

function untilTomorrowMorning(now: number): number {
  const d = new Date(now)
  d.setDate(d.getDate() + 1); d.setHours(8, 0, 0, 0)
  return Math.round((d.getTime() - now) / 60000)
}

/** Quiet for one assignment while the student works on it. */
export function Snooze({ a, now, disabled, onSnooze }: { a: Assignment; now: number; disabled: boolean; onSnooze: (minutes: number) => void }) {
  const [hours, setHours] = useState('')
  const until = a.snoozed_until ? new Date(a.snoozed_until).getTime() : 0
  const custom = Math.round(Number(hours) * 60)
  const pastDue = !!a.due_at && until >= new Date(a.due_at).getTime()
  return (
    <section className="flex flex-col gap-2.5">
      <h4 className="text-sm font-medium">Reminders</h4>
      {until > now ? (
        <>
          <div className="flex items-center justify-between gap-3 rounded-lg border p-2.5 text-sm">
            <span className="flex items-center gap-2"><BellOff className="text-muted-foreground size-4" />Snoozed until <span className="num">{clock(until)}</span></span>
            <Button variant="outline" size="sm" className="h-7" disabled={disabled} onClick={() => onSnooze(0)}><AlarmClockOff />Resume</Button>
          </div>
          {pastDue && <Alert tone="warning">That is after the deadline, so nothing will remind you before it.</Alert>}
        </>
      ) : (
        <>
          <p className="text-muted-foreground text-xs">Working on it? Snooze the reminders for this one.</p>
          <div className="flex flex-wrap gap-1.5">
            {([['1 hour', 60], ['3 hours', 180], ['6 hours', 360]] as const).map(([label, m]) => (
              <Button key={m} variant="outline" size="sm" disabled={disabled} onClick={() => onSnooze(m)}>{label}</Button>
            ))}
            <Button variant="outline" size="sm" disabled={disabled} onClick={() => onSnooze(untilTomorrowMorning(Date.now()))}>Until 8 AM tomorrow</Button>
          </div>
          <form className="flex items-center gap-2" onSubmit={e => { e.preventDefault(); if (custom >= 5) { onSnooze(custom); setHours('') } }}>
            <Input type="number" inputMode="decimal" min="0.1" max="168" step="any" value={hours} onChange={e => setHours(e.target.value)}
              aria-label="Custom snooze in hours" placeholder="Hours" className="h-8 w-24" />
            <Button type="submit" variant="outline" size="sm" disabled={disabled || !(custom >= 5)}>Snooze</Button>
          </form>
        </>
      )}
    </section>
  )
}
