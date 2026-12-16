import { expect, test } from 'vitest'
import fixture from '../../fixtures/synthetic.csv?raw'
import { normalizeDate, todayLocal } from './dates'
import { comparisonKey, parseCsv } from './parseCsv'

const header = 'Candidate Name,Job Title,Status,Status Date'
const date = '2026-11-15'
function read(csv: string, reportDate = date) {
  const result = parseCsv(csv, reportDate)
  if (!result.ok) throw new Error(result.errors.join(' '))
  return result
}

test('retains all source records including unresolved history and duplicates', () => {
  const { rows, warnings, blankRows } = read(fixture)
  expect(rows.map(row => row.sourceRow)).toEqual(Array.from({ length: 43 }, (_, i) => i + 1))
  expect(warnings).toEqual([])
  expect(blankRows).toEqual([])
  expect(rows.filter(r => r.verification.length).map(r => r.sourceRow)).toEqual([8, 9, 10, 26, 41, 43])
  expect(rows.filter(r => r.warnings.length).map(r => r.sourceRow)).toEqual([7, 9, 22, 23])
  expect(rows[32].name).toBe('Young, Zoë')
  expect(rows[10].original).toEqual(rows[11].original)
  expect(rows[35].verification).toEqual([])
  expect(rows[35]).not.toHaveProperty('score')
})

test('maps reordered headers, preserves raw cells, and normalizes comparison values', () => {
  const csv = '\uFEFF Status DATE ,Other, Status ,Job Title,Email,Candidate Name,Hiring Manager\r\n' +
    '12 Nov 2026,x,  interview   REQUESTED , Van   Driver , A@Example.COM ,"Lane, Jo", Pat  Smith \r\n'
  const result = read(csv)
  expect(result.rows[0]).toMatchObject({
    name: 'Lane, Jo', jobTitle: 'Van Driver', email: 'a@example.com', manager: 'Pat Smith',
    status: 'Interview Requested', statusDate: '2026-11-12', warnings: [], verification: [],
  })
  expect(result.rows[0].original[2]).toBe('  interview   REQUESTED ')
  expect(comparisonKey(' Pat  SMITH ')).toBe('pat smith')
  expect(result.blankRows).toEqual([])
})

test('counts blank records and keeps logical row numbers across multiline fields', () => {
  const result = read(header + '\n\n"Jo\nLane",Driver,Hired,2026-11-15\n  \n,,,\n')
  expect(result.blankRows).toEqual([1, 3])
  expect(result.rows.map(r => r.sourceRow)).toEqual([2, 4])
  expect(result.rows[0].name).toBe('Jo Lane')
  expect(result.rows[1].verification).toHaveLength(2)
  expect(result.rows[1].warnings).toHaveLength(2)
  expect(result.warnings).toHaveLength(2)
  expect(result.rows[0]).toMatchObject({ email: null, manager: null, warnings: [], verification: [] })
})

test('malformed widths and bad email remain visible', () => {
  const result = read(header + ',Email\nJo,Driver\nLee,Driver,Hired,2026-11-14,bad,extra\nA,B,Hired,2026-11-15,invalid')
  expect(result.rows.map(row => row.verification.length)).toEqual([3, 1, 0])
  expect(result.rows[2].email).toBeNull()
  expect(result.rows[2].warnings[0]).toContain('Invalid email')
})

test.each([
  ['', 'UTF-8'], ['Candidate Name,Job Title,Status', 'Status Date'],
  [header + ', STATUS ', 'only one Status'], [header + ',Email,email', 'only one Email'],
  [header + '\n"Jo,Driver,Hired,2026-11-14', 'quoting'],
])('blocks unsafe import %s', (csv, reason) => {
  const result = parseCsv(csv, date)
  expect(result.ok).toBe(false)
  if (!result.ok) expect(result.errors.join(' ')).toContain(reason)
})

test('header-only CSV gives an explicit empty result', () => {
  expect(read(header + '\n').warnings).toContain('No application records found in this file.')
})

test.each(['2026-11-12', '11/12/2026', '12 Nov 2026'])('normalizes %s and rechecks the report date', value => {
  const csv = header + '\nJo,Driver,New candidate,' + value
  expect(read(csv, '2026-11-12').rows[0]).toMatchObject({ statusDate: '2026-11-12', verification: [] })
  expect(read(csv, '2026-11-11').rows[0].verification[0]).toContain('after')
})

test('calendar dates reject rollover and unsupported formats', () => {
  expect(normalizeDate('29 Feb 2024')).toBe('2024-02-29')
  expect(normalizeDate('1 Jan 2026')).toBe('2026-01-01')
  for (const value of ['29 Feb 2025', '2026-04-31', '13/02/2026', '2 Smr 2026', '2026-01-01T00:00Z', '46231']) {
    expect(normalizeDate(value)).toBeNull()
  }
  expect(todayLocal(new Date(2026, 0, 2, 23))).toBe('2026-01-02')
  expect(parseCsv(header, 'bad').ok).toBe(false)
})
