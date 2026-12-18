import { canConfirm, confirmedReview, stages, type Confirmation } from '../workspace/corrections'
import type { CorrectionDraft, Dispatch, Item } from '../workspace/session'
import { labels } from './Overview'

type Props = { item: Item; date: string; dispatch: Dispatch; draft?: CorrectionDraft }

function initialDraft(item: Item, date: string): CorrectionDraft {
  const rows = item.original.application.sources
  const last = item.history.at(-1)
  const single = rows.length === 1 ? rows[0] : undefined
  return {
    status: last?.status ?? single?.status ?? '',
    day: last?.date ?? (single?.statusDate && single.statusDate <= date ? single.statusDate : ''),
    manager: last?.manager ?? single?.manager ?? '',
    choice: last ? 'custom' : '',
    basis: '',
  }
}

function Editor({ item, date, dispatch, draft, save }: Props & {
  draft: CorrectionDraft; save: (draft?: CorrectionDraft) => void
}) {
  const rows = item.original.application.sources
  const last = item.history.at(-1)
  const single = rows.length === 1
  const { status, day, manager, choice, basis } = draft
  function change(patch: Partial<CorrectionDraft>) {
    save({ ...draft, choice: 'custom', ...patch, basis: '' })
  }
  const reason = single ? 'Confirmed current details' : basis && (choice === 'custom' ? basis : basis + ' · ' + choice)
  const value: Confirmation = { status, date: day, manager: manager.trim().replace(/\s+/g,' '), reason, at: 0 }
  const preview = confirmedReview(item.original, value, date)
  const unchanged = last && last.status === status && last.date === day && last.manager === value.manager
  return <form className="reviewBox" onSubmit={event => {
    event.preventDefault()
    if (!preview || unchanged) return
    dispatch({ type: 'correct', id: item.id, value: { ...value, at: Date.now() } })
  }}>
    <b>What can you confirm?</b>
    <p>Use only details you know. If you’re unsure of the current stage or date, leave this in Verification.</p>
    {!single && <label>Current entry
      <select value={choice} required onChange={e => {
        const key = e.target.value
        const row = rows.find(r => key === 'Row ' + (r.worksheet?.row ?? r.sourceRow))
        change({
          choice: key, status: row?.status ?? '', manager: row?.manager ?? '',
          day: row?.statusDate && row.statusDate <= date ? row.statusDate : '',
        })
      }}>
        <option value="">Choose a confirmed entry</option>
        {rows.map(row => {
          const ref = 'Row ' + (row.worksheet?.row ?? row.sourceRow)
          return <option key={ref} value={ref}>{ref} · {row.status || 'Unknown stage'} · {row.statusDate || 'Unknown date'} · {row.manager || 'No manager'}</option>
        })}
        <option value="custom">Enter different details</option>
      </select>
    </label>}
    {(single || choice) && <>
      <label>Current status<select required value={status} onChange={e => change({ status: e.target.value, day: '' })}>
        <option value="">Choose status</option>
        {stages.map(stage => <option key={stage}>{stage}</option>)}
      </select></label>
      <label>Date this status began<input type="date" required min="0001-01-01" max={date} value={day}
        onChange={e => change({ day: e.target.value })}/></label>
      {day && day > date && <p role="alert">Choose a date on or before {date}.</p>}
      <label>Hiring manager (leave blank if unknown)<input list="managerNames" value={manager}
        onChange={e => change({ manager: e.target.value })}/></label>
    </>}
    {!single && choice && <label>Why is this entry current?
      <select required value={basis} onChange={e => save({ ...draft, basis: e.target.value })}>
        <option value="">Choose a reason</option>
        <option>Checked in Discovered</option>
        <option>Confirmed with the hiring team</option>
        <option>Confirmed a restart</option>
        <option>Confirmed a recording error</option>
      </select>
    </label>}
    <p aria-live="polite">{preview && <>After confirmation · {labels[preview.outcome]}
      {preview.outcome === 'Follow-up' && ' for ' + value.manager}
      {preview.days !== null && ' · ' + preview.days + (preview.days === 1 ? ' day' : ' days')}</>}</p>
    <p>Only for this session. The original export and Discovered stay unchanged.</p>
    <div className="row">
      <button className="primary" disabled={!preview || unchanged}>Confirm correction</button>
      <button type="button" className="outline" onClick={() => save()}>Cancel</button>
    </div>
  </form>
}

export function Correction(props: Props) {
  const { item, dispatch, draft } = props
  function save(correction?: CorrectionDraft) {
    dispatch({ type: 'form', id: item.id, patch: { correction } })
  }
  if (item.original.outcome !== 'Verification') return null
  if (!canConfirm(item.original)) return <p>Check the identity or column layout in Discovered and upload a corrected export.</p>
  const corrected = item.history.length > 0
  return <>
    {corrected && <div className="correctionHistory">
      <b>Confirmed in MyDesk only</b>
      {item.history.map((v,i) => <p key={i}>{new Date(v.at).toLocaleString()} · {v.reason} · {v.status} · {v.date} · {v.manager || 'No manager'}</p>)}
    </div>}
    {item.completion ? <p>Reopen this follow-up to change or undo its correction.</p> :
      draft ? <Editor {...props} draft={draft} save={save}/> :
        <div className="row correctionActions">
          <button className="primary" onClick={() => save(initialDraft(item, props.date))}>
            {!corrected ? 'Resolve issue' : item.category === 'Unassigned' ? 'Assign manager or edit correction' : 'Edit correction'}
          </button>
          {corrected && <button className="outline" onClick={() => dispatch({type:'undoCorrection',id:item.id})}>Undo correction</button>}
        </div>}
  </>
}
