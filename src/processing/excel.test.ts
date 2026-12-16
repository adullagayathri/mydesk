import { expect, test } from 'vitest'
import { utils, write } from 'xlsx'
import Papa from 'papaparse'
import csv from '../../fixtures/synthetic.csv?raw'
import { readWorkbook } from './excel'
import { buildReport } from './report'

const source = Papa.parse<string[]>(csv, { skipEmptyLines: true }).data
function workbook(sheets: (string|number)[][][], mac = false, bookType: 'xlsx' | 'xls' | 'xlsm' = 'xlsx') {
  const book = utils.book_new()
  book.Workbook = { WBProps: { date1904: mac } }
  sheets.forEach((data,i) => utils.book_append_sheet(book, utils.aoa_to_sheet(data), 'Hiring ' + i))
  return readWorkbook(write(book, { bookType, type: 'array' }))
}

test.each(['xlsx','xls','xlsm'] as const)('CSV and %s match for every case and draft', format => {
  const [sheet] = workbook([source], false, format)
  const excel = buildReport(sheet.table!, '2026-11-15')
  const original = buildReport(csv, '2026-11-15')
  if (!excel.ok || !original.ok) throw Error('Unexpected import error')
  expect(excel.drafts).toEqual(original.drafts)
  expect(JSON.parse(JSON.stringify(excel.reviews, (k,v) => k === 'worksheet' ? undefined : v))).toEqual(JSON.parse(JSON.stringify(original.reviews)))
})

test.each([false,true])('date serials, titles, blank rows, date1904=%s', mac => {
  const serial = Date.parse('2026-11-12') / 86400000 + (mac ? 24107 : 25569)
  const [a,b,c,d] = workbook([[['Title'],[],source[0],[],[...source[1].slice(0,5), serial + .75]], [], [['Status']], [[...source[0],' status '],source[1]]],mac)
  expect(b.messages[0]).toContain('empty')
  expect(c.messages.join()).toContain('Candidate Name')
  expect(d.messages.join()).toContain('only one Status')
  const report = buildReport(a.table!, '2026-11-15')
  if (!report.ok) throw Error()
  expect(report.rows[0].worksheet).toMatchObject({ name:'Hiring 0', row:5 })
  expect(report.rows[0].statusDate).toBe('2026-11-12')
  expect(report.reviews[0].days).toBe(3)
})
test('invalid file and Excel leap year bug', () => {
  expect(() => readWorkbook(new ArrayBuffer(4))).toThrow()
  const [sheet] = workbook([[source[0],[...source[1].slice(0,5),60]]])
  const report = buildReport(sheet.table!)
  if (report.ok) expect(report.reviews[0].outcome).toBe('Verification')
  else throw Error()
})

test('10,000 records survive workbook import and reconciliation', () => {
  const data = Array.from({length:10000},(_,i) => ['Name '+i,i+'@example.com','Job','Sam','New candidate','2026-11-15'])
  const [sheet] = workbook([[source[0],...data]])
  const report = buildReport(sheet.table!, '2026-11-15')
  if (!report.ok) throw Error()
  expect(report.reviews).toHaveLength(10000)
  expect(report.rows.at(-1)?.worksheet?.row).toBe(10001)
},30000)

test('10,000 CSV applications remain distinct in a single draft', () => {
  const records = Array.from({length:10000},(_,i) => ['Applicant '+i,i+'@example.com','Driver','Pat','Offer Sent','11/01/2026',''])
  const report = buildReport(Papa.unparse([source[0], ...records]),'2026-11-15')
  if (!report.ok) throw Error()
  expect(report.rows).toHaveLength(10000)
  expect(report.drafts[0].sourceRows).toHaveLength(10000)
  expect(report.drafts[0].body).toContain('Applicant 9999')
},30000)
