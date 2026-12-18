import { useEffect, useState } from 'react'
import { Copy, Download, Mail, PenLine, RotateCcw } from 'lucide-react'
import { downloadText, mailLink, type Draft, type Dispatch, type Session } from '../workspace/session'

function download(drafts: Draft[], date: string) {
  const text = downloadText(drafts)
  if (!text) return
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
  link.download = 'MyDesk-drafts-' + date + '.txt'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

function Composer({ draft, dispatch }: { draft: Draft; dispatch: Dispatch }) {
  const [message, setMessage] = useState('')
  const { edit, subject, body, to, stale, baseline, generated, ready } = draft
  const link = mailLink(draft)
  useEffect(() => setMessage(''), [baseline])
  function update(next: Draft['edit']) {
    setMessage('')
    dispatch({ type: 'edit', key: draft.key, edit: { ...next, manager: generated.manager } })
  }
  function change(field: 'subject' | 'body', value: string) {
    const next = { ...edit, [field]: value === generated[field] ? undefined : value }
    next.baseline = next.body === undefined && next.subject === undefined ? undefined :
      stale ? 'pending-review' : baseline
    update(next)
  }
  async function copy(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value)
      setMessage(label + ' copied')
    } catch {
      setMessage('Copy unavailable. Select the text and copy it manually.')
    }
  }
  return <section className="preview">
    <div className="row"><b><PenLine/> Draft for {generated.manager}</b>
      <button className="quiet" disabled={!edit.baseline} onClick={() => {
        if (confirm('Replace your edits with the latest generated draft?')) update({ to })
      }}><RotateCcw/>Reset draft</button></div>
    {stale && <div className="notice" role="alert">Your edits are saved in this session. The application details changed. Compare the latest draft below and update your text before sharing. Replace any earlier copies or downloads.
      <details key={baseline}><summary>View latest draft</summary><div className="body">{generated.subject}{'\n\n'}{generated.body}</div>
        <button className="outline" onClick={() => update({ ...edit, baseline })}>I checked my edits</button>
      </details>
    </div>}
    <label>Manager email<input autoComplete="off" type="email" value={to} placeholder="Enter a recipient to open your email app" onChange={e => update({ ...edit, to: e.target.value })}/></label>
    {to && ready && !link && <p role="alert">Enter one valid manager email address.</p>}
    <label>Subject<input value={subject} onChange={e => change('subject', e.target.value)}/></label>
    <label>Email body<textarea rows={12} value={body} onChange={e => change('body', e.target.value)}/></label>
    {!body.trim() || !subject.trim() ? <p role="alert">Complete the subject and email before sharing.</p> : null}
    <div className="actions">
      <button disabled={!ready} className="outline" onClick={() => copy(subject, 'Subject')}><Copy/>Copy subject</button>
      <button disabled={!ready} className="outline" onClick={() => copy(body, 'Email')}><Copy/>Copy email</button>
      <button className="primary" disabled={!link || link.length > 2000} onClick={() => { window.location.href = link }}><Mail/>Open in email app</button>
    </div>
    <span role="status">{!stale && message}</span>
    <p>{link.length > 2000 ? 'This draft may be too long for your email app. Copy the text instead.' : 'If your email app does not open, copy the subject and email manually.'}</p>
  </section>
}

export function Briefings({ drafts, date, dispatch, edits }: { edits: Session['edits']; drafts: Draft[]; date: string; dispatch: Dispatch }) {
  const [key, setKey] = useState('')
  const selected = drafts.find(d => d.key === key) ?? drafts[0]
  const held = [...edits].filter(([id, edit]) => edit.baseline && !drafts.some(d => d.key === id))
  return <section id="briefings">
    <div className="row"><h2>Manager briefings</h2>
      {!!selected && <button className="outline" disabled={drafts.some(d => !d.ready)} onClick={() => download(drafts, date)}><Download/>Download all drafts</button>}
    </div>
    {held.map(([id, edit]) => <details key={id} className="notice">
      <summary>Saved edits for {edit.manager ?? id} · No pending reminders</summary>
      <p>Sharing is off. Your edits stay here for this session and return if this manager has a draft again.</p>
      <div className="body">{[edit.subject,edit.body].filter(Boolean).join('\n\n')}</div>
    </details>)}
    {!selected ? <p className="card empty"><Mail/>No pending manager reminders. Check unassigned applications and verification issues below.</p> :
      <div className="split card">
        <aside>
          <small>{drafts.length} {drafts.length === 1 ? 'manager' : 'managers'}</small>
          {drafts.map(({ key, generated: draft, ready }) => <button key={key} aria-pressed={selected.key === key} onClick={() => setKey(key)}>
            <span aria-hidden="true" className="avatar">{draft.manager.split(' ').slice(0,2).map(s => s[0]).join('')}</span>
            {draft.manager}{!ready && ' · Check draft'}<b>{draft.sourceRows.length}</b>
          </button>)}
          <p>Drafts only. You decide when to send in your email app.</p>
        </aside>
        <Composer key={selected.key} draft={selected} dispatch={dispatch}/>
      </div>}
  </section>
}
