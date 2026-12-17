import { Moon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

function untilTomorrowMorning(): number {
  const d = new Date()
  d.setDate(d.getDate() + 1); d.setHours(8, 0, 0, 0)
  return Math.round((d.getTime() - Date.now()) / 60000)
}

/** One switch for "leave me alone": no pop-ups, voice, phone or email from this PC until it ends. */
export function DoNotDisturb({ until, now, onSet }: { until: string | null; now: number; onSet: (minutes: number) => void }) {
  const on = !!until && new Date(until).getTime() > now
  const end = on ? new Date(until!).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : ''
  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button variant={on ? 'secondary' : 'ghost'} size={on ? 'sm' : 'icon'} className={on ? 'h-8 gap-1.5' : 'size-8'} aria-label={on ? `Do not disturb until ${end}` : 'Do not disturb'}>
              <Moon className={on ? 'text-primary' : ''} />{on && <span className="num text-xs max-sm:hidden">until {end}</span>}
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent>{on ? `Alerts are off until ${end}` : 'Pause alerts while you work'}</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>{on ? `Do not disturb until ${end}` : 'Pause all alerts from this PC'}</DropdownMenuLabel>
        {on && <><DropdownMenuItem onSelect={() => onSet(0)}>Turn alerts back on</DropdownMenuItem><DropdownMenuSeparator /></>}
        <DropdownMenuItem onSelect={() => onSet(30)}>For 30 minutes</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => onSet(60)}>For 1 hour</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => onSet(180)}>For 3 hours</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => onSet(untilTomorrowMorning())}>Until 8 AM tomorrow</DropdownMenuItem>
        <DropdownMenuSeparator />
        <p className="text-muted-foreground px-2 py-1.5 text-xs">Reminders for what is due are held, not lost: they come after it ends. Cloud checks on GitHub still send phone alerts.</p>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
