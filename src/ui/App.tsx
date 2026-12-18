import { useMemo, useReducer, useRef, useState } from 'react'
import { CircleHelp, RotateCcw, X } from 'lucide-react'
import sample from '../../fixtures/synthetic.csv?raw'
import { todayLocal } from '../processing/dates'
import { buildReport } from '../processing/report'
import { Mark } from './Artwork'
import { Home } from './Home'
import { Dashboard } from './Dashboard'
import './style.css'

import { fresh, reducer } from '../workspace/session'
import { loadExcel } from '../processing/loadExcel'
import type { SheetChoice } from '../processing/excel'
import type { Table } from '../processing/parseCsv'
type Upload = { csv: string | Table; name: string; sample: boolean }

export function App() {
  const [session, dispatch] = useReducer(reducer, undefined, fresh)
  const [book, setBook] = useState<{ name: string; sheets: SheetChoice[] }>()
  function allowReset() {
    if ((session.corrections.size || session.forms.size || session.assignments.size || session.reviewed.size || session.edits.size) &&
        !window.confirm('Continuing resets this review and clears your corrections, assignments, reviews, notes and draft edits. Continue?')) return false
    dispatch({ type: 'reset' })
    return true
  }
  const [upload, setUpload] = useState<Upload>()
  const [date, setDate] = useState(() => todayLocal())
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const help = useRef<HTMLDialogElement>(null)
  const report = useMemo(() => upload && buildReport(upload.csv, date), [upload, date])

  function reset() {
    if (!allowReset()) return
    setBook(undefined)
    setUpload(undefined)
    setError('')
    setDate(todayLocal())
    window.scrollTo(0, 0)
  }

  async function load(files: FileList) {
    if (busy || !files.length) return
    setError('')
    setBook(undefined)
    setUpload(undefined)
    if (files.length !== 1 || !/\.(csv|xlsx|xls|xlsm)$/i.test(files[0].name)) {
      setError('Choose one CSV or Excel file (.xlsx, .xls or .xlsm).')
      return
    }
    setBusy(true)
    try {
      const file = files[0]
      if (!/\.csv$/i.test(file.name)) {
        const sheets = await loadExcel(file)
        if (sheets.length === 1 && sheets[0].table) setUpload({ csv: sheets[0].table, name: file.name, sample: false })
        else setBook({ name: file.name, sheets })
        window.scrollTo(0, 0)
        return
      }
      const csv = await file.text()
      setUpload({ csv, name: file.name, sample: false })
      window.scrollTo(0, 0)
    } catch (e) {
      setError(e instanceof Error && /^(Unable to read|This workbook)/.test(e.message) ? e.message : 'We could not read that file. Try a fresh export.')
    } finally {
      setBusy(false)
    }
  }

  const dateControl = <label className="date">Review date
    <input type="date" value={date} onChange={e => {
      const next = e.target.value || todayLocal()
      if (next !== date && allowReset()) setDate(next)
    }}/>
  </label>
  return <div className={report?.ok ? 'workspace' : 'landing'}>
    <header><div className="bar">
      <span className="logo"><Mark/>mydesk<span>.</span></span>
      {report?.ok || book ? <button className="outline" onClick={reset}><RotateCcw/>Start over</button>
        : <button className="outline" onClick={() => help.current?.showModal()}><CircleHelp/>How it works</button>}
    </div></header>
    <dialog ref={help} aria-labelledby="guide">
      <button className="quiet close" aria-label="Close" onClick={() => help.current?.close()}><X/></button>
      <Mark/><h2 id="guide">How it works</h2>
      <p>1. Export all active applications from Discovered, including older ones. MyDesk can only check rows in the CSV or chosen Excel worksheet.</p>
      <p>2. Choose a review date. MyDesk checks for 2 days in Assessment Completed, 3 in Interview Requested and more than 7 in other active stages.</p>
      <p>3. In Verification, confirm only details you know. Session corrections leave Discovered unchanged. Choose managers under Unassigned. Warnings flag details in the original file and can appear in any group. Copy drafts into your email app when ready. Nothing is sent automatically.</p>
      <p>Start over or close the tab to clear the review. Downloads stay on your device.</p>
    </dialog>
    {report?.ok && upload ?
      <Dashboard key={date} session={session} dispatch={dispatch} report={report}
        sheet={typeof upload.csv === 'string' ? undefined : upload.csv.sheet}
        switchSheet={book ? () => { if (allowReset()) setUpload(undefined) } : undefined} file={upload.name} sample={upload.sample} dateControl={dateControl}/> :
      book ? <main className="picker card">
        <Mark/><h1>Choose a worksheet</h1>
        <p>{book.name} · Choose the sheet containing all active applications.</p>
        {book.sheets.map(sheet => <div className="sheet" key={sheet.name}>
          <div><b>{sheet.name}</b>
            {sheet.table && <p>Required columns found in row {sheet.table.sheet?.headerRow}.</p>}
            {sheet.messages.map(msg => <p key={msg}>{msg}</p>)}
          </div>
          {sheet.table && <button className="primary" onClick={() => {
            if (sheet.table) setUpload({ csv: sheet.table, name: book.name, sample: false })
            window.scrollTo(0,0)
          }}>Review sheet</button>}
        </div>)}
        <button className="outline" onClick={reset}>Choose another file</button>
      </main> :
      <Home dateControl={dateControl} load={load} busy={busy}
        error={error || (report && !report.ok ? report.errors.join(' ') : '')}
        trySample={() => { setError(''); setDate('2026-11-15'); setUpload({ csv: sample, name: 'Sample data', sample: true }); window.scrollTo(0,0) }}/>}
  </div>
}
