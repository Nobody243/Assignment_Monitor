import { Fragment, useMemo, useState, type ElementType } from 'react'
import { ChevronDown, Copy, Download, FileCheck, FileText, Filter as FilterIcon, Lightbulb, MoreHorizontal, PanelRight, Reply, Search, Upload } from 'lucide-react'
import type { Assignment, FileKind } from '@/api'
import { StatusBadge } from '@/components/assignments-table'
import { PageHeader } from '@/components/page-header'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuTrigger } from '@/components/ui/context-menu'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { dueParts } from '@/format'
import { SORTS, addedLabel, hasMarks, isNew, sortRows, type Sort } from '@/lib/assignments'
import { toast } from '@/lib/notify'
import { cn } from '@/lib/utils'

export type Filter = 'todo' | 'extended' | 'overdue' | 'submitted' | 'all'
export const isTodo = (a: Assignment) => !a.is_submitted && a.urgency !== 'missed'
export const isOverdue = (a: Assignment) => !a.is_submitted && a.urgency === 'missed'

export const FILE_LABELS: Record<string, string> = { brief: 'Assignment brief', submission: 'Your submission', returned: 'Returned work', solution: 'Solution' }
const FILE_ICONS = { brief: FileText, submission: FileCheck, returned: Reply, solution: Lightbulb } as const
export const fileKinds = (a: Assignment) => (['brief', 'submission', 'returned', 'solution'] as const).filter(k => a.files?.[k]?.href)

type Group = { title: string; items: Assignment[] }

function copyText(text: string) {
  navigator.clipboard.writeText(text).then(() => toast.success('Copied'), () => toast.error('Could not copy', { description: 'The clipboard is not available.' }))
}

export function AssignmentsPage({ all, colors, now, tab, setTab, course, setCourse, selectedId, onSelect, onDownload, onDropFile, busy, demo }: {
  onDropFile: (a: Assignment, file: File) => void
  all: Assignment[]; now: number; colors: Record<string, string>; tab: Filter; setTab: (t: Filter) => void; course: string; setCourse: (c: string) => void
  selectedId: string | null; onSelect: (id: string | null) => void; onDownload: (a: Assignment[], kind: FileKind) => void; busy: boolean; demo: boolean
}) {
  const [query, setQuery] = useState('')
  const [dropId, setDropId] = useState<string | null>(null)       // the row a file is being dragged over
  // To do is about deadlines; everywhere else the question is which came first. Each remembers the last choice.
  const [sorts, setSorts] = useState(() => ({
    todo: (localStorage.getItem('am:sort:todo') as Sort | null) ?? 'due',
    other: (localStorage.getItem('am:sort:other') as Sort | null) ?? 'newest',
  }))
  const kind = tab === 'todo' || tab === 'extended' ? 'todo' : 'other'
  const sort = sorts[kind]
  const setSort = (s: Sort) => { localStorage.setItem(`am:sort:${kind}`, s); setSorts({ ...sorts, [kind]: s }) }
  const [view, setView] = useState<'date' | 'course'>(() => (localStorage.getItem('am:view') === 'course' ? 'course' : 'date'))
  const chooseView = (v: 'date' | 'course') => { localStorage.setItem('am:view', v); setView(v) }
  const [closed, setClosed] = useState<string[]>([])            // collapsed course sections
  const courses = useMemo(() => [...new Set(all.map(a => a.course))].sort(), [all])
  const counts = { todo: all.filter(isTodo).length, extended: all.filter(a => a.is_extended && !a.is_submitted && a.open).length, overdue: all.filter(isOverdue).length, submitted: all.filter(a => a.is_submitted).length, all: all.length }
  const week = all.filter(a => a.open && !a.is_submitted && a.due_at && new Date(a.due_at).getTime() - now < 7 * 864e5).length

  const rows = useMemo(() => {
    const pick = ({ todo: isTodo, extended: (a: Assignment) => a.is_extended && !a.is_submitted && a.open, overdue: isOverdue, submitted: (a: Assignment) => a.is_submitted, all: () => true })[tab]
    const q = query.trim().toLowerCase()
    return sortRows(all.filter(a => pick(a) && (course === 'all' || a.course === course) && (!q || `${a.title} ${a.course}`.toLowerCase().includes(q))), sort, view === 'course')
  }, [all, tab, course, query, sort, view])

  const groups: Group[] = useMemo(() => {
    if (view === 'course') return [...new Set(rows.map(a => a.course))].sort().map(c => ({ title: c, items: rows.filter(a => a.course === c) }))
    if (sort === 'newest' || sort === 'oldest') return [{ title: '', items: rows }]       // one line of time, no sections
    const g: Group[] = []
    const add = (title: string, items: Assignment[]) => { if (items.length) g.push({ title, items }) }
    add('Due today', rows.filter(a => !a.is_submitted && a.urgency === 'today'))
    add('Coming up', rows.filter(a => !a.is_submitted && (a.urgency === 'soon' || a.urgency === 'week')))
    add('Later', rows.filter(a => !a.is_submitted && (a.urgency === 'later' || a.urgency === 'unknown')))
    add('Overdue', rows.filter(isOverdue))
    add('Submitted', rows.filter(a => a.is_submitted))
    return g
  }, [rows, sort, view])

  const menuItems = (a: Assignment, Item: ElementType, Separator: ElementType) => (
    <>
      <Item onSelect={() => onSelect(a.id)}><PanelRight />Open details</Item>
      {(a.can_upload || a.can_replace) && <Item onSelect={() => onSelect(a.id)}><Upload />{a.can_replace ? 'Replace submission' : 'Upload'}</Item>}
      {fileKinds(a).map(k => { const Icon = FILE_ICONS[k]; return <Item key={k} disabled={busy || demo} onSelect={() => onDownload([a], k)}><Icon />Download {FILE_LABELS[k].toLowerCase()}</Item> })}
      <Separator />
      <Item onSelect={() => copyText(`${a.course}: ${a.title}`)}><Copy />Copy course and title</Item>
      <Item disabled={course === a.course} onSelect={() => setCourse(a.course)}><FilterIcon />Show only this course</Item>
    </>
  )

  const withBriefs = rows.filter(a => a.files?.brief?.href)

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Assignments" description={`${week} due in the next 7 days · ${counts.submitted} of ${counts.all} submitted · ${all.filter(hasMarks).length} marked`}
        actions={<Button variant="outline" size="sm" disabled={busy || demo || !withBriefs.length} onClick={() => onDownload(withBriefs, 'brief')}>
          <Download />Download briefs{withBriefs.length ? ` (${withBriefs.length})` : ''}</Button>} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex max-w-full items-center gap-2 overflow-x-auto">
          <Tabs value={tab} onValueChange={v => setTab(v as Filter)}>
            <TabsList>
              {([['todo', 'To do'], ['submitted', 'Submitted'], ['overdue', 'Overdue'], ['all', 'All']] as const).map(([k, l]) => (
                <TabsTrigger key={k} value={k}>{l}<span className="num text-muted-foreground ml-1.5 text-xs">{counts[k]}</span></TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          {(counts.extended > 0 || tab === 'extended') && (
            <Button variant={tab === 'extended' ? 'secondary' : 'outline'} size="sm" aria-pressed={tab === 'extended'} onClick={() => setTab(tab === 'extended' ? 'todo' : 'extended')}>
              Extended<span className="num text-muted-foreground text-xs">{counts.extended}</span>
            </Button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="text-muted-foreground absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
            <Input value={query} onChange={e => setQuery(e.target.value)} placeholder="Filter by title or course" aria-label="Filter assignments" className="h-8 w-56 pl-8" />
          </div>
          <Select value={course} onValueChange={setCourse}>
            <SelectTrigger size="sm" className="w-52" aria-label="Course"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="all">All courses</SelectItem>{courses.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={sort} onValueChange={v => setSort(v as Sort)}>
            <SelectTrigger size="sm" className="w-36" aria-label="Sort"><SelectValue /></SelectTrigger>
            <SelectContent>{SORTS.map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}</SelectContent>
          </Select>
          <Tabs value={view} onValueChange={v => chooseView(v as 'date' | 'course')}>
            <TabsList className="group-data-horizontal/tabs:h-11">
              <TabsTrigger value="date" className="px-5 text-base">List</TabsTrigger>
              <TabsTrigger value="course" className="px-5 text-base">By course</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </div>

      {rows.length === 0 ? (
        <Empty className="border border-dashed"><EmptyHeader><EmptyTitle>Nothing here</EmptyTitle><EmptyDescription>{query ? `No assignment matches “${query}”.` : 'No assignments match this view.'}</EmptyDescription></EmptyHeader></Empty>
      ) : (
        <div className="bg-card overflow-hidden rounded-2xl border">
          <Table>
            <TableHeader className="bg-muted/40">
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-4">Assignment</TableHead>
                <TableHead className="hidden w-32 xl:table-cell">Added</TableHead>
                <TableHead className="hidden w-48 lg:table-cell">Due</TableHead>
                <TableHead className="w-36">Status</TableHead>
                <TableHead className="w-12"><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {groups.map(g => {
                const shut = view === 'course' && closed.includes(g.title)
                return (
                <Fragment key={g.title}>
                  {g.title && (
                    <TableRow className="bg-muted/30 hover:bg-muted/30">
                      <TableCell colSpan={5} className="text-muted-foreground py-1.5 pl-4 text-xs font-semibold">
                        {view === 'course' ? (
                          <button type="button" className="flex w-full items-center gap-1.5 text-left" aria-expanded={!shut}
                            onClick={() => setClosed(shut ? closed.filter(c => c !== g.title) : [...closed, g.title])}>
                            <ChevronDown className={cn('size-3.5 transition-transform', shut && '-rotate-90')} />
                            <span className="size-2 rounded-full" style={{ backgroundColor: colors[g.title] }} aria-hidden />{g.title}
                            <span className="num text-muted-foreground/70 font-normal">{g.items.length}</span>
                          </button>
                        ) : <>{g.title}<span className="num text-muted-foreground/70 ml-2 font-normal">{g.items.length}</span></>}
                      </TableCell>
                    </TableRow>
                  )}
                  {!shut && g.items.map(a => {
                    const d = dueParts(a.due_at)
                    return (
                      <ContextMenu key={a.id}>
                      <ContextMenuTrigger asChild>
                      <TableRow id={`row-${a.id}`} tabIndex={0} data-state={a.id === selectedId ? 'selected' : undefined} className={cn('cursor-pointer', dropId === a.id && 'bg-primary/10 outline-primary outline-2 -outline-offset-2')}
                        onDragOver={e => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); e.dataTransfer.dropEffect = (a.can_upload || a.can_replace) && !demo && !busy ? 'copy' : 'none'; setDropId(a.id) } }}
                        onDragLeave={() => setDropId(cur => (cur === a.id ? null : cur))}
                        onDrop={e => {
                          e.preventDefault(); setDropId(null)
                          const file = e.dataTransfer.files[0]
                          if (!file) return
                          if (demo || busy) return void toast.info(demo ? 'Sample data: start the engine to upload.' : 'Another action is still running.')
                          if (!a.can_upload && !a.can_replace) return void toast.error(`${a.title} cannot be submitted now`, { description: 'The portal is not accepting a submission for it (deadline passed or already closed).' })
                          onDropFile(a, file)
                        }}
                        onClick={() => onSelect(a.id === selectedId ? null : a.id)} onKeyDown={e => { if (e.key === 'Enter' && e.target === e.currentTarget) onSelect(a.id) }}>
                        <TableCell className="max-w-0 py-3 pl-4">
                          <div className="flex items-center gap-2.5">
                            <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: colors[a.course] }} aria-hidden />
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="num text-muted-foreground shrink-0 text-xs">#{a.assign_no}</span>
                                <span className="truncate font-medium" title={a.title}>{a.title}</span>
                                {isNew(a, now) && <Badge className="shrink-0 px-1.5 py-0 text-[10px]">New</Badge>}
                              </div>
                              <div className="text-muted-foreground truncate text-xs">{view !== 'course' && a.course}<span className="num lg:hidden">{view !== 'course' && ' · '}{d.day}</span></div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="num text-muted-foreground hidden text-xs xl:table-cell">{addedLabel(a)}</TableCell>
                        <TableCell className="hidden lg:table-cell">
                          <div className="num text-sm">{d.day}{d.time && <span className="text-muted-foreground ml-2 text-xs">{d.time}</span>}</div>
                          {a.is_extended && a.original_due_date && <div className="text-warning text-xs">extended from {a.original_due_date.split(/[ -]/).slice(0, 3).join(' ')}</div>}
                        </TableCell>
                        <TableCell><StatusBadge a={a} /></TableCell>
                        <TableCell className="pr-3 text-right" onClick={e => e.stopPropagation()}>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="size-7" aria-label={`Actions for ${a.title}`}><MoreHorizontal className="size-4" /></Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">{menuItems(a, DropdownMenuItem, DropdownMenuSeparator)}</DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                      </ContextMenuTrigger>
                      <ContextMenuContent>{menuItems(a, ContextMenuItem, ContextMenuSeparator)}</ContextMenuContent>
                      </ContextMenu>
                    )
                  })}
                </Fragment>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
