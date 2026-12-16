import { expect, test } from 'vitest'
import { buildReport } from '../processing/report'
import { compose, downloadText, fresh, mailLink, project, reducer, type Session } from './session'
import sample from '../../fixtures/synthetic.csv?raw'

const report = buildReport(sample, '2026-11-15')
if (!report.ok) throw Error()
const original = JSON.stringify(report)
function view(state: Session) {
  if (!report.ok) throw Error()
  const work = project(report, state.assignments, state.reviewed)
  return { ...work, drafts: compose(work.drafts,state.edits) }
}
const done = { reason:'Other', notes:'private note', at:1 }

test('assignment, reassignment and undo keep the original intact', () => {
  let s = reducer(fresh(), { type:'assign', id:7, manager:' Sam Bell ' })
  expect(view(s).drafts[1].generated.sourceRows).toContain(7)
  s = reducer(s,{type:'assign',id:7,manager:'New manager'})
  expect(view(s).drafts).toHaveLength(3)
  const reviewed = reducer(s,{type:'review', id:7, completion:done})
  expect(view(reviewed).drafts).toHaveLength(2)
  expect(view(reviewed).items[6].category).toBe('Reviewed')
  expect(view(reducer(reviewed,{type:'review',id:7}))).toEqual(view(s))
  expect(view(reducer(s,{type:'assign',id:7,manager:''}))).toEqual(view(fresh()))
  expect(JSON.stringify(report)).toBe(original)
})

test('Other needs a note and notes stay private', () => {
  const s = fresh()
  expect(reducer(s,{type:'review',id:2,completion:{...done,notes:'  '}})).toBe(s)
  expect(reducer(s,{type:'review',id:2,completion:{...done,reason:''}})).toBe(s)
  const drafts = view(reducer(s,{type:'review',id:2,completion:done})).drafts
  expect(downloadText(drafts)).not.toMatch(/private note|Ben Fox/)
})

test('protect edits, isolate recipients, block stale exports and reset', () => {
  const before = view(fresh()).drafts
  const { key, baseline } = before[0]
  const edit = { to:'jo@example.org', subject:'A & B', body:'Review #2', baseline }
  const s = reducer(fresh(),{type:'edit',key,edit})
  const drafts = view(s).drafts
  expect(drafts[1]).toEqual(before[1])
  expect(downloadText(drafts)).toContain(edit.body)
  expect(mailLink(drafts[0])).toBe('mailto:jo@example.org?subject=A%20%26%20B&body=Review%20%232')
  expect(mailLink({...drafts[0],to:'bad?bcc=x@example.org'})).toBe('')
  const changed = reducer(s,{ type:'review',id:2,completion:done })
  const stale = view(changed).drafts
  expect(stale.find(d => d.key === key)!.body).toBe(edit.body)
  expect(mailLink(stale.find(d => d.key === key)!)).toBe('')
  expect(downloadText(stale)).toBe('')
  expect(view(reducer(changed,{type:'review',id:2})).drafts).toEqual(drafts)
  expect(reducer(changed,{type:'reset'})).toEqual(fresh())
})

test('within-threshold assignment stays out of drafts and the last reviewed reminder disappears', () => {
  const fixture = buildReport(['Candidate Name,Job Title,Status,Status Date,Hiring Manager',
    'A,Driver,Assessment Completed,2026-11-15,',
    'B,Driver,Interview Requested,2026-11-12,Pat Lee'].join('\n'),'2026-11-15')
  if (!fixture.ok) throw Error()
  const state = reducer(fresh(), {type:'assign',id:1,manager:'Pat Lee'})
  const result = project(fixture,state.assignments,state.reviewed)
  expect(result.items[0].category).toBe('Within')
  expect(result.drafts[0].sourceRows).toEqual([2])
  const reviewed = reducer(state,{type:'review',id:2,completion:{reason:'Interview already scheduled',notes:'',at:0}})
  expect(project(fixture,reviewed.assignments,reviewed.reviewed).drafts).toEqual([])
  const reopened = reducer(reviewed,{type:'review',id:2})
  expect(project(fixture,reopened.assignments,reopened.reviewed).drafts).toEqual(result.drafts)
})

test('assignment updates an untouched body while retaining the edited subject', () => {
  const before = view(fresh()).drafts[1]
  const edit = { subject:'Personal message', baseline:before.baseline }
  const state = reducer(fresh(),{type:'edit', key:before.key, edit})
  const changed = reducer(state,{type:'assign',id:7,manager:'Sam Bell'})
  const sam = view(changed).drafts.find(d => d.key === before.key)!
  expect(sam.body).toContain('Gus Hill')
  expect(sam.subject).toBe(edit.subject)
  expect(sam.stale).toBe(true)
  const reverted = reducer(changed,{type:'edit',key:before.key,edit:{}})
  expect(view(reverted).drafts.find(d => d.key === before.key)?.ready).toBe(true)
})
