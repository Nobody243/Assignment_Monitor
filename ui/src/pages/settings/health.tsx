import { useCallback, useEffect, useState } from 'react'
import { CircleAlert, CircleCheck, CircleX, Minus, RefreshCw } from 'lucide-react'
import { getHealth, type HealthCheck } from '@/api'
import { Alert } from '@/components/inline-alert'
import { LoadingButton } from '@/components/feedback'
import { cn } from '@/lib/utils'
import { Section } from './parts'

const LOOK = {
  ok: { Icon: CircleCheck, tone: 'text-success', label: 'Good' },
  warn: { Icon: CircleAlert, tone: 'text-warning', label: 'Look at this' },
  bad: { Icon: CircleX, tone: 'text-destructive', label: 'Needs fixing' },
  off: { Icon: Minus, tone: 'text-muted-foreground', label: 'Off' },
} as const

export function HealthSection({ demo }: { demo: boolean }) {
  const [data, setData] = useState<{ overall: 'ok' | 'warn' | 'bad'; checks: HealthCheck[]; at: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const load = useCallback(async () => {
    setBusy(true); setError('')
    try { setData(await getHealth()) } catch (e) { setError(e instanceof Error ? e.message : 'Could not run the check.') }
    setBusy(false)
  }, [])
  useEffect(() => { if (!demo) void load() }, [demo, load])
  const summary = data?.overall === 'ok' ? 'Everything is in place.' : data?.overall === 'warn' ? 'Working, with something worth a look.' : data ? 'Something needs fixing.' : ''
  return (
    <Section id="health" title="Setup check" description="Reads your setup and reports what it finds. It changes nothing.">
      {demo && <Alert tone="info">Sample data: start the engine to check your real setup.</Alert>}
      {error && <Alert tone="danger">{error}</Alert>}
      {data && <Alert tone={data.overall === 'ok' ? 'success' : data.overall === 'warn' ? 'warning' : 'danger'}>{summary}</Alert>}
      <ul className="divide-y">
        {(data?.checks ?? []).map(c => {
          const { Icon, tone, label } = LOOK[c.status]
          return (
            <li key={c.id} className="flex items-start gap-3 py-3">
              <Icon className={cn('mt-0.5 size-5 shrink-0', tone)} aria-label={label} />
              <div className="min-w-0">
                <div className="text-sm font-medium">{c.label}</div>
                <div className="text-muted-foreground text-sm text-pretty">{c.detail}</div>
              </div>
            </li>
          )
        })}
      </ul>
      <div className="flex items-center gap-3 pt-3">
        <LoadingButton variant="outline" size="sm" loading={busy} disabled={demo} onClick={() => void load()}><RefreshCw />Check again</LoadingButton>
        {data && <span className="text-muted-foreground num text-xs">Checked {new Date(data.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span>}
      </div>
    </Section>
  )
}
