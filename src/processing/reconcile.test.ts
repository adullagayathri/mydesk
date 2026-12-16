import { expect, test } from 'vitest'
import Papa from 'papaparse'
import csv from '../../fixtures/synthetic.csv?raw'
import expected from '../../fixtures/expected.md?raw'
import { parseCsv, closedStatuses } from './parseCsv'
import { reconcile } from './reconcile'

function parse(text: string) {
  const result = parseCsv(text, '2026-11-15')
  if (!result.ok) throw Error(result.errors.join(' '))
  return result.rows
}

const rows = parse(csv)
const cases = reconcile(rows)

test('every source record belongs to exactly one of the documented cases', () => {
  expect(cases).toHaveLength(32)
  expect(cases.filter(c => c.kind === 'verification')).toHaveLength(9)
  const sources = cases.flatMap(c => c.sources).sort((a,b) => a.sourceRow - b.sourceRow)
  expect(sources).toHaveLength(43)
  sources.forEach((row, index) => expect(row).toBe(rows[index]))
})

const table = expected.split('\n').filter(line => /^\| \d/.test(line))
test.each(table)('matches expected case %s', line => {
  const [, range, name, outcome, days] = line.split('|').map(cell => cell.trim())
  const [first, last = first] = range.split('-').map(Number)
  const group = cases.find(c => c.sources[0].sourceRow === first)!
  expect(group.sources).toEqual(rows.slice(first - 1, last))
  expect(group.sources[0].name).toBe(name)
  expect(group.reasons.length).toBeGreaterThan(0)
  if (outcome === 'Verification') {
    expect(group.selected).toBeNull()
    return
  }
  const selected = group.selected!
  expect(closedStatuses.some(s => s === selected.status)).toBe(outcome === 'Closed')
  expect(selected.manager === null).toBe(outcome === 'Unassigned')
  if (days !== '—') {
    expect(Date.parse('2026-11-15') - Date.parse(selected.statusDate)).toBe(Number(days) * 86400000)
  }
})

test('reversing file order and dropping scores preserves decisions', () => {
  const [headers, ...data] = Papa.parse<string[]>(csv, { skipEmptyLines: true }).data
  const reversed = Papa.unparse([headers, ...data.reverse()].map(row => row.slice(0, -1)))
  const decisions = (groups: typeof cases) => groups.map(group => JSON.stringify([
    group.sources.map(row => row.original.slice(0, 6)).sort(),
    group.selected?.original.slice(0, 6), group.reasons, group.warnings,
  ])).sort()
  expect(decisions(reconcile(parse(reversed)))).toEqual(decisions(cases))
})

function review(...records: string[]) {
  return reconcile(parse(['Candidate Name,Email,Job Title,Hiring Manager,Status,Status Date', ...records].join('\n')))
}
const base = 'Jo,a@example.com,Van Driver,Sam,New candidate,2026-11-01'
test('missing identity values warn without blocking, incomplete keys stay separate', () => {
  const groups = review(base, ',A@example.com, van   driver ,SAM,Offer Sent,2026-11-02',
    'Jo,a@example.com,,Sam,Hired,2026-11-03', 'Jo,a@example.com,,Sam,Hired,2026-11-03',
    ',,,Sam,Interview Requested,2026-11-02')
  expect(groups.map(c => c.selected?.sourceRow)).toEqual([2, 3, 4, 5])
  expect(groups.every(c => c.warnings.length)).toBe(true)
})

test.each([
  ['Kim,a@example.com,Van Driver,Sam,Hired,2026-11-02', 'names'],
  ['Jo,a@example.com,Van Driver,,New candidate,2026-11-01', 'managers'],
  ['Jo,a@example.com,Van Driver,Sam,Pending,2026-11-02', 'Unrecognized'],
  ['Jo,a@example.com,Van Driver,Sam,Hired,2026-11-16', 'after'],
])('preserves conflicting history %s', (record, issue) => {
  const [group] = review(base, record)
  expect(group.selected).toBeNull()
  expect(group.reasons.join(' ')).toContain(issue)
})

test('reports earlier conflicts even with a clear latest date', () => {
  const [group] = review(base, base.replace('New candidate', 'Offer Sent'),
    base.replace('New candidate,2026-11-01', 'Rejected,2026-11-04'),
    base.replace('New candidate,2026-11-01', 'Hired,2026-11-05'))
  expect(group.reasons).toEqual(['Different statuses on 2026-11-01.', 'Closed outcomes disagree.'])
  expect(group.selected).toBeNull()
})

test('fixture conflicts explain why no record was selected', () => {
  expect(table).toHaveLength(32)
  const conflicts = cases.filter(c => c.kind === 'verification' && c.sources.length > 1)
  expect(conflicts.map(c => [c.sources[0].sourceRow, c.reasons])).toEqual([
    [17, ['Different statuses on 2026-11-10.']],
    [20, ['Status moved backward.']],
    [39, ['Application became active after closure.']],
    [41, ['Invalid or unsupported status date.']],
  ])
})

test('same name and job across emails warns both without merging other jobs or coworkers', () => {
  const groups = review(base, base.replace('Jo,a@', ' JO ,b@'),
    base.replace('Van Driver', 'Dispatcher'), base.replace('Jo,a@', 'Kim,c@'))
  expect(groups.map(g => g.selected?.sourceRow)).toEqual([1, 2, 3, 4])
  expect(groups.map(g => g.warnings.length)).toEqual([1, 1, 0, 0])
  expect(groups[0].warnings[0]).toContain('Possible duplicate')
})

test('only disputed latest ownership blocks assignment', () => {
  const newer = base.replace('Sam', 'Jo').replace('11-01', '11-03')
  const other = base.replace('Sam', 'Pat')
  expect(review(newer, base, other)[0].selected?.manager).toBe('Jo')
  expect(review(base, newer.replace(',Jo,', ',,'))[0].selected?.manager).toBeNull()
  expect(review(base, newer, newer.replace(',Jo,', ',Pat,'))[0].kind).toBe('verification')
  expect(review(base, newer, newer.replace(',Jo,', ',JO,'))[0].kind).toBe('resolved')
})
