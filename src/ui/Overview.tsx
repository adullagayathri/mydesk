import { Activity, Archive, ArrowUpRight, CircleCheckBig, Clock3, FileCheck2, LayoutGrid, ListChecks, Mail, ShieldQuestion, UserRoundSearch } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { Item } from '../workspace/session'

export const labels = {
  'Follow-up': 'Needs follow-up', Reviewed: 'Reviewed', Unassigned: 'Unassigned', Verification: 'Verification',
  Within: 'Within timeframe', Closed: 'Closed',
}
const explanations = {
  'Follow-up': 'Ready for a manager draft',
  Reviewed: 'Handled this session',
  Unassigned: 'Choose a hiring manager',
  Verification: 'Check missing or conflicting details first',
  Within: 'Follow-up not due yet',
  Closed: 'No reminder needed',
}
const icons = { 'Follow-up':Clock3, Reviewed:CircleCheckBig, Unassigned:UserRoundSearch, Verification:ShieldQuestion, Within:ListChecks, Closed:Archive }
export const filters = Object.keys(labels) as Item['category'][]
const links = [
  ['overview','Overview',LayoutGrid], ['briefings','Briefings',Mail], ['records','Applications',ListChecks],
  ['activity','Activity',Activity], ['receipt','Receipt',FileCheck2],
] as const

export function Navigation({ready, waiting, done}:{ ready:number; waiting:number; done:number }) {
  const total = ready + waiting + done
  const [active,setActive] = useState('overview')
  useEffect(() => {
    function update() {
      const sections = links.filter(([id]) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) < 130)
      setActive(sections.at(-1)?.[0] ?? 'overview')
    }
    window.addEventListener('scroll',update,{passive:true})
    return () => window.removeEventListener('scroll',update)
  },[])
  const percent = total ? Math.round(done * 100 / total) : 0
  return <div className="rail">
    <nav aria-label="Review sections">{links.map(([id,title,Icon]) =>
      <a key={id} href={'#'+id} aria-current={id === active ? 'location' : undefined}><Icon/>{title}</a>)}</nav>
    <div className="progress">
      <div className="ring" aria-hidden="true"><svg viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="44" stroke="#ffffff38"/>
        <circle cx="50" cy="50" r="44" pathLength="100" strokeDasharray="100" strokeDashoffset={100-percent} stroke="var(--yellow)"/>
      </svg><b>{total ? percent+'%' : '—'}</b></div>
      <div aria-live="polite" aria-atomic="true">
        <b>Review progress</b>
        <p>{total ? done + ' of ' + total + (total === 1 ? ' follow-up' : ' follow-ups') + ' reviewed' : 'No follow-ups identified'}</p>
        {total > 0 && <p>{ready} ready for drafts<br/>{waiting} awaiting a manager</p>}
      </div>
    </div>
  </div>
}

export function Stats({ items, show }: { items:Item[]; show:(key:Item['category'])=>void }) {
  return <div className="stats">{filters.map(key => {
    const Icon = icons[key]
    return <button className="card" key={key} onClick={() => show(key)}>
      <span className="row"><Icon/><ArrowUpRight/></span>
      <strong>{items.filter(r => r.category === key).length}</strong><b>{labels[key]}</b><span>{explanations[key]}</span>
    </button>
  })}</div>
}

export function Timeline({items}:{items:Item[]}) {
  const completed = items.filter(i => i.completion).sort((a,b) => b.completion!.at - a.completion!.at)
  return <section id="activity">
    <h2>Review activity</h2>
    {completed.length ? <ol className="timeline card">{completed.map(({id,review,completion}) =>
      <li key={id}><CircleCheckBig/><div><b>{review.application.selected?.name || 'Name missing'} · {review.application.selected?.jobTitle || 'Job missing'}</b>
        <p>{completion!.reason}</p></div><time dateTime={new Date(completion!.at).toISOString()}>{new Date(completion!.at).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})}</time></li>
    )}</ol> : <div className="empty card"><Activity/><div><b>No reviews yet</b><p>When you mark a follow-up reviewed, it will appear here for this session.</p></div></div>}
  </section>
}
