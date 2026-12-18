import { useMemo, useState, type ReactNode } from 'react'
import { ChevronDown, FileCheck2, ShieldCheck } from 'lucide-react'
import { project, compose, type Report, type Session, type Dispatch, type Item, type Form } from '../workspace/session'
import type { Table } from '../processing/parseCsv'
import { Correction } from './Correction'
import { canConfirm } from '../workspace/corrections'
import { RecordActions } from './RecordActions'
import { Briefings } from './Briefings'

import { filters, labels, Navigation, Stats, Timeline } from './Overview'

const historyDate = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' })

function datedHistory(sources: Item['review']['application']['sources']) {
  // Same-day conflicts have no reliable order. Keep them together.
  const stages = new Map<string, Set<string>>()
  for (const { statusDate, status } of sources) {
    if (!statusDate || !status) continue
    const group = stages.get(statusDate) ?? new Set<string>()
    group.add(status)
    stages.set(statusDate, group)
  }
  return [...stages.keys()].sort().map(day =>
    historyDate.format(new Date(day)) + ' · ' + [...stages.get(day)!].join(' / ')
  ).join(' → ')
}

function draftGuidance({ review, completion }: Item) {
  const { application, outcome, needsFollowUp } = review
  if (completion) {
    const reason = completion.reason === 'Other' ? 'Reviewed this session' : completion.reason
    return reason + '. Reopen if follow-up is still needed.'
  }
  if (outcome === 'Follow-up') return null
  if (outcome === 'Closed') return application.selected?.status + '. No follow-up needed.'
  if (outcome === 'Verification') {
    if (!canConfirm(review)) return application.reasons.join(' ') + ' Check the source and upload a corrected export.'
    const { reasons, sources } = application
    const backward = reasons.includes('Status moved backward.')
    const action = backward
      ? 'Confirm the current stage and whether the application restarted'
      : sources.some(row => !row.statusDate)
        ? 'Confirm when the candidate entered this stage'
        : 'Check the flagged details against the original records'
    const missingManager = sources.some(row => !row.manager)
    const issues = missingManager ? [...reasons, 'Missing hiring manager.'] : reasons
    const owner = missingManager ? ' and confirm the hiring manager' : ''
    return <>{issues.join(' ')}{' '}
      {backward && <span className="stageHistory">{datedHistory(sources)}</span>}
      {action}{owner}. Expand to resolve only if you know the details.</>
  }
  const reassess = 'Recheck on day ' + review.firstDay + ' if the status is unchanged.'
  if (outcome === 'Unassigned') {
    return needsFollowUp
      ? 'Missing hiring manager. Follow-up due. Expand to assign a manager for this session.'
      : 'Missing hiring manager. Confirm ownership and assign a manager. ' + reassess
  }
  return application.selected?.status + ' is still within the follow-up window. ' + reassess
}

function RecordDetails({ entry, headers, dispatch, form, date }: { date: string; form?: Form; entry: Item; headers: string[]; dispatch: Dispatch }) {
  const { review, category } = entry
  const { application: item, outcome, needsFollowUp, days } = review
  const row = item.selected ?? item.sources[0]
  const guidance = draftGuidance(entry)
  const hints = item.warnings.filter(warning =>
    warning !== 'Missing hiring manager.' || (category !== 'Verification' && category !== 'Unassigned'))
  return <details>
    <summary><span>{row.name || 'Name missing'} · {row.jobTitle || 'Job missing'}</span>
      <span>{labels[category]}{days !== null && ' · ' + days + (days === 1 ? ' day' : ' days')}</span><ChevronDown/>
      {!!entry.history.length && <span className="corrected">Corrected this session · {row.status} · {row.statusDate} · {row.manager || 'No manager'}</span>}
      {guidance && <span className="draftGuidance"><strong>Outside drafts</strong> · {guidance}</span>}
      {hints.length > 0 && <span className="sourceHint">Original file · {hints.join(' ')}</span>}
    </summary>
    <div className="details">
      {item.selected && !entry.history.length && <p>{row.status} · {row.manager || 'No manager'} · Selected row {row.worksheet?.row ?? row.sourceRow}</p>}
      {outcome === 'Unassigned' && <p>{needsFollowUp ? 'Needs follow-up. ' : 'Within timeframe. '}No manager recorded.</p>}
      {!entry.completion && review.action && <p>{review.action}</p>}
      {item.reasons.map(reason => <p key={reason}>{reason}</p>)}
      <Correction item={entry} draft={form?.correction} date={date} dispatch={dispatch}/>
      <RecordActions form={form} item={entry} dispatch={dispatch}/>
      {!!entry.history.length && <b>Original export · {entry.original.application.reasons.join(' ')}</b>}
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
  const { assignments, reviewed, edits, corrections } = session
  const workspace = useMemo(() => project(report, assignments, reviewed, corrections), [report, assignments, reviewed, corrections])
  const { items, managers } = workspace
  const drafts = compose(workspace.drafts, edits)
  const staleManagers = drafts.filter(d => d.stale).map(d => d.generated.manager)
  const [filter, setFilter] = useState<Item['category'] | 'All' | 'Warnings' | 'Corrected'>('All')
  const [changed, setChanged] = useState<number>()
  const recent = items.find(item => item.id === changed)
  const recordDispatch: Dispatch = action => {
    if (action.type === 'correct' || action.type === 'undoCorrection') setChanged(action.id)
    dispatch(action)
  }
  const [page, setPage] = useState(0)
  const warnings = items.filter(r => r.original.application.warnings.length)
  const warningGroups = filters.map(key => ({
    key, count: warnings.filter(item => item.category === key).length,
  })).filter(group => group.count)
  const ready = items.filter(item => item.category === 'Follow-up').length
  const dueWithoutManager = items.filter(item => item.category === 'Unassigned' && item.review.needsFollowUp).length
  const visible = filter === 'All' ? items : filter === 'Warnings' ? warnings :
    filter === 'Corrected' ? items.filter(item => item.history.length) : items.filter(r => r.category === filter)
  const current = Math.min(page, Math.max(0, Math.ceil(visible.length / 25) - 1))
  function show(value: typeof filter, next = 0) {
    setFilter(value)
    setPage(next)
    const records = document.getElementById('records')
    records?.focus({ preventScroll: true })
    records?.scrollIntoView()
  }
  return <main className="dashboard" id="overview">
    <Navigation ready={ready} waiting={dueWithoutManager} done={reviewed.size}/>
    <div className="desk">
    <div className="row"><div><small>MyDesk · {sample ? 'Sample review' : file}{sheet && ' · ' + sheet.name}</small><h1>Hiring review</h1></div>{dateControl}</div>
    {switchSheet && <button className="quiet" onClick={switchSheet}>Choose another worksheet</button>}
    <p className="coverage">Changes last until you refresh or start over. Your file and Discovered stay unchanged.</p>
    <p className="coverage">Only applications in this {sheet ? 'worksheet' : 'file'} were checked. Include older active applications in your export.</p>
    {report.warnings.map(w => <p key={w} className="notice">{w}</p>)}
    {!items.some(item => item.review.needsFollowUp) && <p className="notice">No follow-ups identified in this file. Check any unresolved records below.</p>}
    <section className="applicationCounts" aria-label="Application counts">
      <p><strong>{items.length} {items.length === 1 ? 'application' : 'applications'}</strong> · Each application appears in one group below.</p>
      <Stats items={items} show={show}/>
      {!!warnings.length && <div className="notice warningSummary">
        <div>
          <strong>Warnings in the original file</strong>
          <p>These are details to double-check on applications already counted above. A warning alone doesn’t block a draft.</p>
          <div aria-live="polite">{warningGroups.map(({ key, count }) =>
            <span key={key}>{labels[key]} {count}</span>)}</div>
        </div>
        <button className="outline" onClick={() => show('Warnings')}>
          View {warnings.length} {warnings.length === 1 ? 'application' : 'applications'} with warnings →
        </button>
      </div>}
    </section>
    <Briefings edits={edits} drafts={drafts} date={report.reportDate} dispatch={dispatch}/>
    <datalist id="managerNames">{managers.map(name => <option key={name} value={name}/>)}</datalist>
    <section id="records" tabIndex={-1}>
      <div className="row"><h2>Application details</h2>
        <select aria-label="Filter applications" value={filter} onChange={e => show(e.target.value as typeof filter)}>
          <option value="All">All applications</option>
          {filters.map(key => <option key={key} value={key}>{labels[key]}</option>)}
          <option value="Corrected">Corrected this session ({corrections.size})</option>
          <option value="Warnings">Warnings in original file</option>
        </select>
      </div>
      {recent && <div className="notice" role="status">
        {recent.original.application.sources[0].name} · {recent.original.application.sources[0].jobTitle} · {labels[recent.category]}{' '}
        <button className="outline" onClick={() => show(recent.history.length ? 'Corrected' : 'Verification')}>
          {recent.history.length ? 'View corrections' : 'View verification'}
        </button>
      </div>}
      {!!staleManagers.length && <p role="alert">Review saved email edits before sharing · <a href="#briefings">{staleManagers.join(', ')}</a></p>}
      {filter === 'Verification' && <p>Confirm only what you know. Leave uncertain details here until you can check them.</p>}
      {filter === 'Unassigned' && <p>These applications have enough information to check timing. Choose a manager here for this session. Only due reminders enter drafts.</p>}
      {filter === 'Warnings' && <p>These applications also appear in their current groups. Warnings stay visible because assigning someone here leaves the original file unchanged.</p>}
      <p>Expand a record to resolve an issue, assign a manager or see its history. Update Discovered separately for future reviews.</p>
      <div className="card records">
        {!visible.length && <p className="empty">No applications in this view.</p>}
        {visible.slice(current*25, current*25+25).map(entry => <RecordDetails key={entry.id} entry={entry} form={session.forms.get(entry.id)} date={report.reportDate} headers={headers} dispatch={recordDispatch}/>)}
      </div>
      {visible.length > 25 && <div className="row pagination">
        <button className="outline" disabled={!current} onClick={() => show(filter,current-1)}>Previous</button>
        Page {current+1} of {Math.ceil(visible.length/25)}
        <button className="outline" disabled={(current+1)*25>=visible.length} onClick={() => show(filter,current+1)}>Next</button>
      </div>}
    </section>
    <Timeline items={items}/>
    <section id="receipt" className="receipt card">
      <h2><FileCheck2/> Processing receipt</h2>
      <b>Original results · {file}{sheet && ' · ' + sheet.name}</b>
      <p>{filters.filter(key => key !== 'Reviewed').map(key => labels[key] + ' ' + reviews.filter(r => r.outcome === key).length).join(' · ')}</p>
      <p>{rows.length} source {rows.length === 1 ? 'row' : 'rows'} · {reviews.length} application {reviews.length === 1 ? 'group' : 'groups'} · {rows.length - reviews.length} additional rows retained in group histories</p>
      <p>Blank rows skipped: {blankRows.length}{!!blankRows.length && ' (' + blankRows.map(r => r + (sheet?.headerRow ?? 0)).join(', ') + ')'}. {sheet ? 'Excel header row ' + sheet.headerRow + '.' : 'Row 1 is the first record after the header.'}</p>
      <b>Current session</b>
      <p>{corrections.size} corrected here · {assignments.size} assigned here · {reviewed.size} reviewed · {ready + dueWithoutManager} pending ({dueWithoutManager} without a manager)</p>
      <p><ShieldCheck/> Processed in this browser. No email sent. Start over to clear this review.</p>
    </section>
    </div>
  </main>
}
