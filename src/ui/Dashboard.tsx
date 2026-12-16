import { useMemo, useState, type ReactNode } from 'react'
import { ChevronDown, FileCheck2, ShieldCheck } from 'lucide-react'
import { project, compose, type Report, type Session, type Dispatch, type Item, type Form } from '../workspace/session'
import type { Table } from '../processing/parseCsv'
import { RecordActions } from './RecordActions'
import { Briefings } from './Briefings'

const labels = {
  'Follow-up': 'Needs follow-up', Reviewed: 'Reviewed', Unassigned: 'Unassigned', Verification: 'Verification',
  Within: 'Within timeframe', Closed: 'Closed',
}
const filters = Object.keys(labels) as Item['category'][]

function RecordDetails({ entry, headers, dispatch, form }: { form?: Form; entry: Item; headers: string[]; dispatch: Dispatch }) {
  const { review, category } = entry
  const { application: item, outcome, needsFollowUp, days } = review
  const row = item.selected ?? item.sources[0]
  return <details>
    <summary><span>{row.name || 'Name missing'} · {row.jobTitle || 'Job missing'}</span>
      <span>{labels[category]}{days !== null && ' · ' + days + (days === 1 ? ' day' : ' days')}</span><ChevronDown/></summary>
    <div className="details">
      {item.selected && <p>{row.status} · {row.manager || 'No manager'} · Selected row {row.worksheet?.row ?? row.sourceRow}</p>}
      {outcome === 'Unassigned' && <p>{needsFollowUp ? 'Needs follow-up. ' : 'Within timeframe. '}No manager recorded.</p>}
      {!entry.completion && review.action && <p>{review.action}</p>}
      {item.reasons.map(reason => <p key={reason}>{reason}</p>)}
      {item.warnings.map(warning => <p className="warning" key={warning}>{warning}</p>)}
      <RecordActions form={form} item={entry} dispatch={dispatch}/>
      {item.sources.map(source => <div key={source.sourceRow} className="source">
        <b>{source.worksheet ? source.worksheet.name + ' · Excel row ' + source.worksheet.row : 'Source row ' + source.sourceRow}</b>
        {source.worksheet?.rawDate && <p>Original Excel date value · {source.worksheet.rawDate}</p>}
        <dl>{headers.map((h,i) => /^(candidate name|email|job title|hiring manager|status|status date)$/i.test(h.trim().replace(/\s+/g,' ')) &&
          <div key={i}><dt>{h}</dt><dd>{source.original[i]?.trim() || '—'}</dd></div>)}</dl>
      </div>)}
    </div>
  </details>
}

type Props = { report: Report; dateControl: ReactNode; file: string; sample: boolean
  sheet?: Table['sheet']; switchSheet?: () => void; session: Session; dispatch: Dispatch }
export function Dashboard({ report, dateControl, file, sample, sheet, switchSheet, session, dispatch }: Props) {
  const { reviews, rows, blankRows, headers } = report
  const { assignments, reviewed, edits } = session
  const workspace = useMemo(() => project(report, assignments, reviewed), [report, assignments, reviewed])
  const { items, managers } = workspace
  const drafts = compose(workspace.drafts, edits)
  const [filter, setFilter] = useState<Item['category'] | 'All' | 'Warnings'>('All')
  const [page, setPage] = useState(0)
  const warnings = items.filter(r => r.original.application.warnings.length)
  const visible = filter === 'All' ? items : filter === 'Warnings' ? warnings : items.filter(r => r.category === filter)
  const current = Math.min(page, Math.max(0, Math.ceil(visible.length / 25) - 1))
  function show(value: typeof filter, next = 0) {
    setFilter(value)
    setPage(next)
    document.getElementById('records')?.scrollIntoView()
  }
  return <main className="dashboard">
    <div className="row"><div><small>MyDesk · {sample ? 'Sample review' : file}{sheet && ' · ' + sheet.name}</small><h1>Hiring review</h1></div>{dateControl}</div>
    {switchSheet && <button className="quiet" onClick={switchSheet}>Choose another worksheet</button>}
    <p className="coverage">Changes last until you refresh or start over. Your file and Discovered stay unchanged.</p>
    <p className="coverage">Only applications in this {sheet ? 'worksheet' : 'file'} were checked. Include older active applications in your export.</p>
    {report.warnings.map(w => <p key={w} className="notice">{w}</p>)}
    {!reviews.some(r => r.needsFollowUp) && <p className="notice">No follow-ups identified in this file. Check any unresolved records below.</p>}
    <div className="stats">
      {filters.map(key => <button className="card" key={key} onClick={() => show(key)}>
        <span>{labels[key]}</span><strong>{items.filter(r => r.category === key).length}</strong>
      </button>)}
    </div>
    {!!warnings.length && <button className="notice" onClick={() => show('Warnings')}>Source file warnings for {warnings.length} {warnings.length === 1 ? 'case' : 'cases'} →</button>}
    <Briefings drafts={drafts} date={report.reportDate} dispatch={dispatch}/>
    <datalist id="managerNames">{managers.map(name => <option key={name} value={name}/>)}</datalist>
    <section id="records">
      <div className="row"><h2>Application details</h2>
        <select aria-label="Filter applications" value={filter} onChange={e => show(e.target.value as typeof filter)}>
          <option value="All">All applications</option>
          {filters.map(key => <option key={key} value={key}>{labels[key]}</option>)}
          <option>Warnings</option>
        </select>
      </div>
      <p>Expand a record to assign a manager, review a reminder or see its history. Make corrections in Discovered and upload a fresh export.</p>
      <div className="card records">
        {!visible.length && <p className="empty">No applications in this view.</p>}
        {visible.slice(current*25, current*25+25).map(entry => <RecordDetails key={entry.id} entry={entry} form={session.forms.get(entry.id)} headers={headers} dispatch={dispatch}/>)}
      </div>
      {visible.length > 25 && <div className="row pagination">
        <button className="outline" disabled={!current} onClick={() => show(filter,current-1)}>Previous</button>
        Page {current+1} of {Math.ceil(visible.length/25)}
        <button className="outline" disabled={(current+1)*25>=visible.length} onClick={() => show(filter,current+1)}>Next</button>
      </div>}
    </section>
    <section className="receipt card">
      <h2><FileCheck2/> Processing receipt</h2>
      <b>Original results · {file}{sheet && ' · ' + sheet.name}</b>
      <p>{filters.filter(key => key !== 'Reviewed').map(key => labels[key] + ' ' + reviews.filter(r => r.outcome === key).length).join(' · ')}</p>
      <p>{rows.length} source {rows.length === 1 ? 'row' : 'rows'} · {reviews.length} application {reviews.length === 1 ? 'group' : 'groups'} · {rows.length - reviews.length} additional rows retained in group histories</p>
      <p>Blank rows skipped: {blankRows.length}{!!blankRows.length && ' (' + blankRows.map(r => r + (sheet?.headerRow ?? 0)).join(', ') + ')'}. {sheet ? 'Excel header row ' + sheet.headerRow + '.' : 'Row 1 is the first record after the header.'}</p>
      <b>Current session</b>
      <p>{assignments.size} assigned here · {reviewed.size} reviewed · {items.filter(i => i.review.needsFollowUp && !i.completion).length} pending including unassigned</p>
      <p><ShieldCheck/> Processed in this browser. No email sent. Start over to clear this review.</p>
    </section>
  </main>
}
