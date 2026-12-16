import { expect, test } from 'vitest'
import { buildReport } from './report'

const header = 'Candidate Name,Email,Job Title,Hiring Manager,Status,Status Date'
const get = (...stages: string[]) => {
  const result = buildReport([header,...stages.map(stage=>'Lee,lee@example.org,Driver,Pat,'+stage)].join('\n'),'2026-11-15')
  if (!result.ok) throw Error(result.errors.join(' '))
  return result
}
test.each(['Hired','Rejected','Withdrawn'])('active history and reopening for %s', status => {
  const closing = get('New candidate,2026-11-02',status+',2026-11-04')
  expect(closing.reviews[0].outcome).toBe('Closed')
  expect(closing.drafts).toHaveLength(0)
  const reopened = get(status+',2026-11-04','New candidate,2026-11-06')
  expect(reopened.reviews[0].outcome).toBe('Verification')
  expect(reopened.drafts).toHaveLength(0)
})
test('latest blank manager leaves a pending unassigned reminder', () => {
  const report = buildReport([header,'Lee,a@b.co,Driver,Pat,New candidate,2026-11-01','Lee,a@b.co,Driver,,Assessment Completed,2026-11-12'].join('\n'),'2026-11-15')
  if (!report.ok) throw Error()
  expect(report.reviews[0]).toMatchObject({ outcome:'Unassigned', days:3, needsFollowUp:true })
  expect(report.drafts).toHaveLength(0)
})
test('a newer stage supersedes an earlier owner', () => {
  const report = buildReport([header,'Lee,a@b.co,Driver,Jo,Interview Requested,2026-11-12','Lee,a@b.co,Driver,Pat,Assessment Completed,2026-11-01'].join('\n'),'2026-11-15')
  if (!report.ok) throw Error()
  expect(report.drafts.map(d=>d.manager)).toEqual(['Jo'])
  expect(report.reviews[0].days).toBe(3)
})
