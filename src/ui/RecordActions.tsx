import type { Dispatch, Item, Form } from '../workspace/session'

const reasons = ['Candidate already contacted', 'Interview already scheduled', 'Waiting for candidate response',
  'Hiring manager already handling it', 'Application intentionally on hold', 'No further action required', 'Other']

export function RecordActions({ item, dispatch, form = {} }: { item: Item; form?: Form; dispatch: Dispatch }) {
  const { id, review, original, completion } = item
  const manager = review.application.selected?.manager
  const { name = manager ?? '', reason = '', notes = '' } = form
  const update = (patch: Form) => dispatch({type:'form', id, patch})
  if (completion) return <div className="reviewBox">
    <b>Reviewed · {completion.reason}</b>
    <p>{new Date(completion.at).toLocaleString()}</p>
    {completion.notes && <p>Private note · {completion.notes}</p>}
    <button className="outline" onClick={() => dispatch({ type: 'review', id })}>Reopen follow-up</button>
  </div>
  return <>
    {original.outcome === 'Unassigned' && <div className="reviewBox">
      {manager && <p>Assigned in MyDesk only. The original manager is blank.</p>}
      <label>Manager<input list="managerNames" placeholder="Choose a manager or type a new name" value={name} onChange={e => update({ name: e.target.value })}/></label>
      <div className="row">
        <button className="primary" disabled={!name.trim() || name.trim() === manager} onClick={() => dispatch({ type: 'assign', id, manager: name })}>{manager ? 'Change manager' : 'Assign manager'}</button>
        {manager && <button className="outline" onClick={() => { dispatch({ type: 'assign', id, manager: '' }) }}>Undo assignment</button>}
      </div>
    </div>}
    {review.needsFollowUp && <form className="reviewBox" onSubmit={e => {
      e.preventDefault()
      dispatch({ type: 'review', id, completion: { reason, notes: notes.trim(), at: Date.now() } })
    }}>
      <label>Review reason<select required value={reason} onChange={e => update({ reason: e.target.value })}>
        <option value="">Choose a reason</option>
        {reasons.map(value => <option key={value}>{value}</option>)}
      </select></label>
      <label>Private notes {reason === 'Other' ? '(required)' : '(optional)'}
        <textarea rows={2} value={notes} required={reason === 'Other'} onChange={e => update({ notes: e.target.value })}/>
      </label>
      <button className="primary" disabled={!reason || (reason === 'Other' && !notes.trim())}>Mark reviewed</button>
      <p>Removes this reminder from pending drafts for this session only.</p>
    </form>}
  </>
}
