import { expect, test } from 'vitest'
import { buildReport } from '../processing/report'
import { canConfirm, confirmedReview, type Confirmation } from './corrections'
import { fresh, reducer, project, compose, downloadText, mailLink, type Session } from './session'

const date = '2026-11-30'
const input = [
  'Candidate Name,Email,Job Title,Hiring Manager,Status,Status Date',
  'A,a@example.org,Driver,,Interview Requested,',
  'B,b@example.org,Clerk,Pat,New candidate,2026-11-29',
  'B,b@example.org,Clerk,Pat,Offer Sent,2026-11-15',
  'B,b@example.org,Driver,Sam,Assessment Completed,2026-11-28',
  'C,c@example.org,Clerk,Pat,New candidate,2026-11-01',
  'D,c@example.org,Clerk,Pat,Offer Sent,2026-11-02',
  'E,e@example.org,Driver,Pat,New candidate,2026-11-01,extra',
].join('\n')
const report = buildReport(input,date)
if (!report.ok) throw Error()
const snapshot = JSON.stringify(report)
const value = {status:'Interview Requested',date:'2026-11-27',manager:'Pat',at:1,reason:'Confirmed'}
const correct = (s:Session, patch:Partial<Confirmation>={}, id=1) =>
  reducer(s,{type:'correct',id,value:{...value,...patch}})
function view(s:Session) {
  if (!report.ok) throw Error()
  const w = project(report,s.assignments,s.reviewed,s.corrections)
  return { ...w, drafts: compose(w.drafts,s.edits) }
}

test('missing manager can wait, later edits undo one at a time and reset restores the export',()=>{
  const partial = correct(fresh(),{manager:''})
  expect(view(partial).items[0].category).toBe('Unassigned')
  const assigned = correct(partial)
  expect(view(assigned).items[0].category).toBe('Follow-up')
  expect(view(assigned).drafts[0].generated.sourceRows).toEqual([1])
  const undo = reducer(assigned,{type:'undoCorrection',id:1})
  expect(view(undo)).toEqual(view(partial))
  expect(view(reducer(undo,{type:'undoCorrection',id:1}))).toEqual(view(fresh()))
  expect(reducer(assigned,{type:'reset'})).toEqual(fresh())
  expect(JSON.stringify(report)).toBe(snapshot)
})

test('explicit history confirmation controls one job only, including closed and within outcomes',()=>{
  const latest = correct(fresh(),{status:'New candidate',date:'2026-11-29'},2)
  expect(view(latest).items[1].category).toBe('Within')
  const previous = correct(latest,{status:'Offer Sent',date:'2026-11-15'},2)
  const work = view(previous)
  expect(work.items[1].review.days).toBe(15)
  expect(work.items[1].review.application.sources.map(r=>r.sourceRow)).toEqual([2,3])
  expect(work.drafts.map(d=>d.generated.sourceRows)).toEqual([[2],[4]])
  expect(view(correct(previous,{status:'Hired'},2)).items[1].category).toBe('Closed')
  expect(JSON.stringify(report)).toBe(snapshot)
})

test('invalid inputs, identity conflicts and malformed rows cannot be confirmed',()=>{
  for(const patch of [{date:''},{date:'2026-11-31'},{date:'2026-12-01'},{status:'Unknown'},{reason:' '}])
    expect(confirmedReview(report.reviews[0],{...value,...patch},date)).toBeUndefined()
  expect(report.reviews.map(canConfirm)).toEqual([true,true,false,false,false])
})

test('same row with changed timing blocks edited text, preserves recipient and leaves other drafts alone',()=>{
  const s = correct(fresh())
  const [pat,sam] = view(s).drafts
  const edit = {baseline:pat.baseline,body:'Edited body',subject:'Custom',to:'pat@example.org'}
  const edited = reducer(s,{type:'edit',key:pat.key,edit})
  const changed = correct(edited,{date:'2026-11-26'})
  const work = view(changed)
  expect(work.drafts[0]).toMatchObject({...edit,baseline:expect.any(String),ready:false,stale:true})
  expect(work.drafts[0].generated.body).toContain('4 days')
  expect(work.drafts[1]).toEqual(sam)
  expect(mailLink(work.drafts[0])).toBe('')
  expect(downloadText(work.drafts)).toBe('')
  const transferred = correct(changed,{manager:'Sam'})
  expect(view(transferred).drafts).toHaveLength(1)
  expect(view(transferred).drafts[0].body).not.toContain('Edited body')
  expect(transferred.edits.get(pat.key)).toEqual(edit)
  expect(view(reducer(changed,{type:'undoCorrection',id:1}))).toEqual(view(edited))
})
