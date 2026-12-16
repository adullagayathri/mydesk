import Papa from 'papaparse'
import { normalizeDate, todayLocal } from './dates'

export const activeStages = [
  'New candidate', 'Send Assessment', 'Assessment Completed', 'Interview Requested',
  'Interview Scheduled', 'Offer Sent',
] as const
export const closedStatuses = ['Rejected', 'Hired', 'Withdrawn',
] as const
const statuses = [...activeStages, ...closedStatuses] as const
export const required = ['Candidate Name', 'Job Title', 'Status', 'Status Date'] as const
const optional = ['Email', 'Hiring Manager'] as const
type Column = typeof required[number] | typeof optional[number]

const clean = (value: string) => value.trim().replace(/\s+/g, ' ')
export const comparisonKey = (value: string) => clean(value).toLowerCase()

export interface ApplicantRow {
  sourceRow: number // First record after the header is 1, including intervening blank rows.
  worksheet?: { name: string; row: number; rawDate?: string }
  original: string[]
  name: string
  jobTitle: string
  manager: string | null
  email: string | null
  status: typeof statuses[number] | null
  statusDate: string | null
  verification: string[]
  warnings: string[]
}

export type ImportResult =
  | { ok: false; errors: string[] }
  | { ok: true; headers: string[]; reportDate: string; rows: ApplicantRow[]
      blankRows: number[]; warnings: string[] }

export function parseCsv(csv: string, reference = todayLocal()): ImportResult {
  const reportDate = normalizeDate(reference)
  if (!reportDate) return { ok: false, errors: ['Choose a valid report date.'] }
  if (!csv.trim() || /[\u0000\uFFFD]/.test(csv)) {
    return { ok: false, errors: ['Choose a nonempty UTF-8 CSV export from Discovered.'] }
  }

  // Read arrays so duplicate headers cannot be silently renamed by Papa Parse.
  const { data, errors } = Papa.parse<string[]>(csv, { delimiter: ',' })
  if (errors.length) {
    return { ok: false, errors: errors.map(error =>
      'Check CSV quoting near record ' + ((error.row ?? 0) + 1) + ' (including the header). Export the file again.'),
    }
  }
  // A final line ending is a record terminator, not an additional blank record.
  if (/[\r\n]$/.test(csv) && data.at(-1)?.length === 1 && data.at(-1)?.[0] === '') data.pop()
  const headers = data.shift() ?? []
  return parseTable({ headers, data }, reportDate)
}

export function inspectHeaders(headers: string[]) {
  const keys = headers.map(comparisonKey)
  const columns = new Map<Column, number>()
  const problems: string[] = []
  const warnings: string[] = []
  for (const column of [...required, ...optional]) {
    const key = comparisonKey(column)
    const index = keys.indexOf(key)
    if (index !== keys.lastIndexOf(key)) problems.push('Keep only one ' + column + ' column.')
    else if (index >= 0) columns.set(column, index)
    else if (required.some(name => name === column)) problems.push('Include the ' + column + ' column.')
    else warnings.push(column === 'Email'
      ? 'No Email column. Rows will stay separate and reminders may repeat.'
      : 'No Hiring Manager column. Active applications will be unassigned.')
  }
  return { columns, problems, warnings }
}

export interface Table {
  headers: string[]
  data: string[][]
  sheet?: { name: string; headerRow: number; rawDates: Record<number, string> }
}

export function parseTable({ headers, data, sheet }: Table, reference = todayLocal()): ImportResult {
  const reportDate = normalizeDate(reference)
  if (!reportDate) return { ok: false, errors: ['Choose a valid report date.'] }
  const { columns, problems, warnings } = inspectHeaders(headers)
  if (problems.length) return { ok: false, errors: problems }

  const rows: ApplicantRow[] = []
  const blankRows: number[] = []
  data.forEach((original, index) => {
    const sourceRow = index + 1
    if (original.length === 1 && !original[0].trim()) {
      blankRows.push(sourceRow)
      return
    }
    const field = (column: Column) => original[columns.get(column) ?? -1]?.trim() ?? ''
    const name = clean(field('Candidate Name'))
    const jobTitle = clean(field('Job Title'))
    const manager = clean(field('Hiring Manager')) || null
    const address = field('Email').toLowerCase()
    const email = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(address) ? address : null
    const status = statuses.find(item => comparisonKey(item) === comparisonKey(field('Status'))) ?? null
    const statusDate = normalizeDate(field('Status Date'))
    const verification: string[] = []
    const notices: string[] = []
    if (original.length !== headers.length) verification.push('The number of fields differs from the header.')
    if (!name) notices.push('Missing candidate name.')
    if (!jobTitle) notices.push('Missing job title. Kept separately. Reminders may repeat.')
    if (!status) verification.push(field('Status') ? 'Unrecognized status.' : 'Missing status.')
    if (!statusDate) verification.push(field('Status Date') ? 'Invalid or unsupported status date.' : 'Missing status date.')
    else if (statusDate > reportDate) verification.push('Status date is after the report date.')
    if (!manager && columns.has('Hiring Manager')) notices.push('Missing hiring manager.')
    if (!email && columns.has('Email')) {
      notices.push((address ? 'Invalid email.' : 'Missing email.') + ' Kept separately. Reminders may repeat.')
    }
    const worksheet = sheet && { name: sheet.name, row: sheet.headerRow + sourceRow, rawDate: sheet.rawDates[sourceRow] }
    rows.push({ sourceRow, worksheet, original, name, jobTitle, manager, email, status, statusDate,
      verification, warnings: notices })
  })
  if (!rows.length) warnings.push('No application records found in this file.')
  return { ok: true, headers, reportDate, rows, blankRows, warnings }
}
