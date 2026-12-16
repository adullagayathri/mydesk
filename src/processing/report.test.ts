import { expect, test } from 'vitest'
import Papa from 'papaparse'
import csv from '../../fixtures/synthetic.csv?raw'
import expected from '../../fixtures/expected.md?raw'
import { buildReport } from './report'

function run(text: string, date = '2026-11-15') {
  const result = buildReport(text, date)
  if (!result.ok) throw Error(result.errors.join(' '))
  return result
}
const report = run(csv)
test('every documented outcome and waiting time matches the fixture', () => {
  const actual = report.reviews.map(({ application, outcome, days }) =>
    [application.sources[0].sourceRow, outcome, days])
  const target = expected.split('\n').filter(line => /^\| \d/.test(line)).map(line => {
    const [, range, , outcome, days] = line.split('|').map(cell => cell.trim())
    return [parseInt(range), outcome, days === '—' ? null : Number(days)]
  })
  expect(actual).toEqual(target)
  expect(report.reviews.filter(r => r.needsFollowUp)).toHaveLength(13)
})

test('draft membership and wording reflect the latest owners and recorded statuses', () => {
  expect(report.drafts).toHaveLength(2)
  const [jo, sam] = report.drafts
  expect(jo.manager).toBe('Jo Park')
  expect(sam.manager).toBe('Sam Bell')
  expect([...jo.sourceRows].sort((a,b) => a-b)).toEqual([2,6,11,22,23,35])
  expect([...sam.sourceRows].sort((a,b) => a-b)).toEqual([4,13,14,31,33,38])
  expect(sam.body).toContain('Cleo Rice — Driver\nNew candidate for 10 days')
  expect(sam.body).toContain('Check whether the interview is booked')
  expect(jo.body).toContain('Confirm whether a follow-up call occurred')
  expect(jo.body.match(/Paz Kim/g)).toHaveLength(2)
  for (const draft of report.drafts) {
    expect(draft.subject).toContain('6 applications — 2026-11-15')
    expect(draft.body).not.toMatch(/@|score|Gus Hill/i)
    expect(draft.body).toContain('confirm the next step')
  }
})

test('score removal and reversed records preserve the generated text', () => {
  const [headers, ...data] = Papa.parse<string[]>(csv, { skipEmptyLines: true }).data
  const reversed = Papa.unparse([headers, ...data.reverse()].map(row => row.slice(0, -1)))
  const messages = (result: typeof report) => result.drafts.map(d => d.subject + d.body).sort()
  expect(messages(run(reversed))).toEqual(messages(report))
})

const header = 'Candidate Name,Email,Job Title,Hiring Manager,Status,Status Date'
test('possible duplicates stay eligible under one normalized manager', () => {
  const result = run([header, 'Jo,a@example.com,Driver,Pat,Assessment Completed,2026-11-13',
    'Jo,b@example.com,Driver,PAT,Assessment Completed,2026-11-13'].join('\n'))
  expect(result.drafts).toHaveLength(1)
  expect(result.drafts[0].sourceRows).toEqual([1,2])
  expect(result.reviews.every(r => r.application.warnings.length === 1)).toBe(true)
})

test('changing report date revalidates records across daylight saving time', () => {
  const text = header + '\n,,Driver,Sam,Interview Requested,2026-03-07'
  expect(run(text, '2026-03-06').reviews[0].outcome).toBe('Verification')
  expect(run(text, '2026-03-09').drafts).toEqual([])
  expect(run(text, '2026-03-10').drafts[0].body).toContain('Interview Requested for 3 days')
  expect(buildReport('bad header').ok).toBe(false)
})

test('each active stage has a distinct action for the manager', () => {
  const actions = new Map(report.reviews.filter(r => r.needsFollowUp)
    .map(r => [r.application.selected?.status, r.action]))
  expect(actions.size).toBe(6)
  expect(new Set(actions.values()).size).toBe(6)
  expect(actions.get('Offer Sent')).toContain('deadline')
  expect(actions.get('Interview Scheduled')).toContain('record the outcome')
  expect(actions.get('Send Assessment')).toContain('invitation')
})
