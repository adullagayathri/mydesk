import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { describe, test, expect } from 'vitest'
import { buildReport } from '../src/processing/report'

// Private, opt-in acceptance check. Record numbers exclude the header.
const file = process.env.MYDESK_CSV
const output = process.env.MYDESK_PRIVATE_DIR
const csv = file && readFileSync(file, 'utf8')
const unassigned = [7,9,17,20,21,27,31,34,39]
const missing = [2,3,19,44,45]
const closed = [10,28,30,37]
const within = [11,15,16,18,22,29]
const owners = [
  [1,8,13,14,32,33,35,36,38,40,41,42,43],
  [4,6,12,25,26],
]
const sorted = a => [...a].sort((a,b) => a-b)

describe.skipIf(!file)('original export', () => {
  test('input identity', () => {
    expect(createHash('sha256').update(csv).digest('hex')).toBe(
      '2979749304a2b496d97b8d29f465f7c60d8818a4cd82e7e2b51e553189914151')
  })
  for (const date of ['2026-11-30','2026-12-18']) {
    test(date + ' all groups, draft entries and exceptions', () => {
      const later = date === '2026-12-18'
      const report = buildReport(csv, date)
      expect(report.ok).toBe(true)
      const { rows, reviews, drafts } = report
      const byRow = n => rows[n-1]
      const records = v => v.application.sources.map(s => s.sourceRow)
      expect(reviews).toHaveLength(44)
      expect(sorted(reviews.flatMap(records))).toEqual(Array.from({length:47}, (_,i)=>i+1))
      expect(reviews.map(records).filter(a=>a.length>1)).toEqual([[4,46],[5,47],[23,24]])
      expect(drafts).toHaveLength(2)
      const membership = later ? [[...owners[0],11,15,16,22],[...owners[1],18,29]] : owners
      for (const ids of membership) {
        const manager = byRow(ids[0]).original[3]
        const draft = drafts.find(d=>d.manager===manager)
        expect(sorted(draft.sourceRows)).toEqual(sorted(ids))
        const entries = draft.body.split(/\n\n\d+\. /).slice(1)
        expect(entries).toHaveLength(ids.length)
        entries.forEach((text,i)=>{
          const [name,,job,owner,status] = byRow(draft.sourceRows[i]).original
          expect(owner).toBe(manager)
          expect(text.startsWith(name+' — '+job+'\n'+status+' for ')).toBe(true)
        })
      }
      for (const v of reviews) {
        const n = records(v)[0]
        const a = v.application
        const verify = missing.includes(n) || [5,23].includes(n)
        const outcome = verify ? 'Verification' : closed.includes(n) ? 'Closed'
          : unassigned.includes(n) ? 'Unassigned' : !later && within.includes(n) ? 'Within' : 'Follow-up'
        expect(v.outcome, 'record '+n).toBe(outcome)
        expect(a.selected?.sourceRow ?? null).toBe(verify ? null : n)
        expect(a.warnings).toEqual([...unassigned,44].includes(n) ? ['Missing hiring manager.'] : [])
        if (verify) expect(a.reasons).toEqual([missing.includes(n) ? 'Missing status date.' : 'Status moved backward.'])
        if (n===4) expect(a.reasons).toEqual(['Equivalent records consolidated.'])
        const active = !verify && !closed.includes(n)
        const raw = byRow(n).original[5]
        const day = raw.includes('/') ? raw.split('/')[1] : raw.includes('-') ? raw.slice(-2) : raw.split(' ')[0]
        expect(v.days).toBe(active ? (later ? 48 : 30)-Number(day) : null)
        expect(v.needsFollowUp).toBe(outcome==='Follow-up' ||
          (outcome==='Unassigned' && (later || [9,17,20,21,31].includes(n))))
      }
      // A disputed history must not suppress the same person's other job.
      expect(byRow(5).email).toBe(byRow(6).email)
      expect(byRow(5).jobTitle).not.toBe(byRow(6).jobTitle)
      if (output) writeFileSync(join(output,date+'-actual.json'),JSON.stringify({reviews,drafts},
        (key,value)=>['email','original'].includes(key)?undefined:value,2),{flag:'wx',mode:0o600})
    })
  }
  // Move the report date only. No edits to the export.
  test.each([[13,2],[25,3],[16,8]])('record %i becomes due on day %i', (id,limit)=>{
    for (const age of [limit-1,limit]) {
      const day = new Date(Date.UTC(2026,10,id===25?15:28)+age*86400000).toISOString().slice(0,10)
      const report = buildReport(csv,day)
      const item = report.reviews.find(v=>v.application.selected?.sourceRow===id)
      expect(item.days).toBe(age)
      expect(report.drafts.flatMap(d=>d.sourceRows).includes(id)).toBe(age===limit)
    }
  })
})
