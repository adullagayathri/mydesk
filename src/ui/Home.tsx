import { useRef, useState, type ReactNode } from 'react'
import { ArrowRight, FileSpreadsheet, LockKeyhole, Upload } from 'lucide-react'
import { Landscape } from './Landscape'

type Props = {
  dateControl: ReactNode
  busy: boolean
  error: string
  load: (files: FileList) => void
  trySample: () => void
}

export function Home({ dateControl, busy, error, load, trySample }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [drag, setDrag] = useState(false)
  return <>
    <Landscape/>
    <main className="home">
      <h1>Your Monday, <em>handled.</em></h1>
      <p className="intro">Turn your Discovered export into a clear list of hiring<br className="wide"/> follow-ups and ready-to-send manager emails.</p>
      <section className="upload card" aria-label="Start a hiring review">
        <input hidden ref={input} type="file" accept=".csv,text/csv,.xlsx,.xls,.xlsm" onChange={e => {
          if (e.target.files) load(e.target.files)
          e.target.value = ''
        }}/>
        <button disabled={busy} className={'drop' + (drag ? ' drag' : '')}
          onClick={() => input.current?.click()}
          onDragOver={e => { e.preventDefault(); setDrag(true) }}
          onDragLeave={() => setDrag(false)}
          onDrop={e => { e.preventDefault(); setDrag(false); load(e.dataTransfer.files) }}>
          <span className="paper"><FileSpreadsheet/><b>CSV</b></span>
          <strong>{busy ? 'Reading your file…' : drag ? 'Release to review' : 'Drop your CSV or Excel file here'}</strong>
          <span>Include all active applications, even older ones.</span>
          <span className="primary"><Upload/>Choose file</span>
        </button>
        {error && <p role="alert">{error}</p>}
        <div className="uploadBottom">{dateControl}
          <button disabled={busy} className="quiet" onClick={trySample}>Try sample data <ArrowRight/></button>
        </div>
      </section>
      <p className="privacy"><LockKeyhole/>Your data stays in this browser. Nothing is uploaded or stored.</p>
    </main>
  </>
}
