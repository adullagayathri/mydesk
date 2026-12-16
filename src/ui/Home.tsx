import { useRef, useState, type ReactNode } from 'react'
import { ArrowUpRight, ShieldCheck, Upload } from 'lucide-react'
import { Fan, Flight, Folder } from './Artwork'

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
  return <main className="home">
      <div className="hero">
        <div>
          <h1>Your Monday, <em>handled.<svg aria-hidden="true" viewBox="0 0 290 22" preserveAspectRatio="none"><path fill="#F8DE85" d="M3 18Q97 -10 282 7Q300 12 277 14Q132 8 4 22Z"/></svg></em></h1>
      <p className="intro">Turn your Discovered export into a clear list of hiring follow-ups and ready-to-send manager emails.</p>
        </div>
        <Flight/>
      </div>
      <div className="bento">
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
          <Folder/>
          <strong>{busy ? 'Reading your file…' : drag ? 'Release to review' : 'Drop your CSV or Excel file here'}</strong>
          <span>Include all active applications, even older ones.</span>
          <span className="primary"><Upload/>Choose file</span>
        </button>
        {error && <p role="alert">{error}</p>}
      </section>
      <div className="dateTile tile">{dateControl}
        <svg className="rays" viewBox="0 0 160 155" aria-hidden="true">
          {Array.from({length:24},(_,i) => <path key={i} d="M100 105V0" stroke="currentColor" strokeWidth="6" transform={'rotate('+i*15+' 100 105)'}/>)}
        </svg>
      </div>
      <div className="sampleTile tile">
        <button disabled={busy} onClick={trySample} aria-describedby="sample-info">Try sample data <ArrowUpRight/></button>
        <span id="sample-info">Explore a fictional hiring review.</span><Fan/>
      </div>
      <div className="privacy tile"><ShieldCheck/><div><strong>Private by design</strong>
        <p>Your file stays in this browser. Nothing is uploaded or saved by MyDesk.</p></div>
      </div>
      </div>
    </main>
}
