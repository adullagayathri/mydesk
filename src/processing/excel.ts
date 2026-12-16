import { read, utils, type CellObject, type WorkSheet } from 'xlsx'
import { comparisonKey, inspectHeaders, required, type Table } from './parseCsv'

export type SheetChoice = {
  name: string
  messages: string[]
  table?: Table
}

function calendarDate(serial: number, mac: boolean) {
  const day = Math.floor(serial)
  // Excel's 1900 calendar includes the fictitious 29 February 1900.
  if (!Number.isFinite(day) || day < (mac ? 0 : 1) || (!mac && day === 60) || day > 2958465) return String(serial)
  const epoch = mac ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, day > 60 ? 30 : 31)
  const date = new Date(epoch + day * 86400000)
  return date.getUTCFullYear() > 9999 ? String(serial) : date.toISOString().slice(0, 10)
}

function inspectSheet(name: string, sheet: WorkSheet, mac: boolean): SheetChoice {
  // Sparse traversal avoids expanding unused, formatted Excel rows and columns.
  const cells = new Map<number, Map<number, CellObject>>()
  for (const address of Object.keys(sheet)) {
    if (!/^[A-Z]+[1-9]\d*$/.test(address)) continue
    const cell: CellObject = sheet[address]
    if (!cell.f && !String(cell.v ?? '').trim()) continue
    const { r, c } = utils.decode_cell(address)
    const row = cells.get(r) ?? new Map<number, CellObject>()
    row.set(c, cell)
    cells.set(r, row)
  }
  const indices = [...cells.keys()].sort((a,b) => a-b)
  if (!indices.length) return { name, messages: ['This sheet is empty.'] }
  let best = -1
  let headerIndex = indices[0]
  for (const index of indices) {
    const labels = new Set([...cells.get(index)!.values()].map(c => comparisonKey(String(c.v))))
    const score = required.filter(h => labels.has(comparisonKey(h))).length
    if (score > best) { best = score; headerIndex = index }
    if (score === required.length) break
  }
  const header = cells.get(headerIndex)!
  const positions = [...header.keys()].sort((a,b) => a-b)
  const headers = positions.map(c => String(header.get(c)?.v ?? ''))
  const { columns, problems, warnings } = inspectHeaders(headers)
  if (problems.length) return { name, messages: problems }
  const last = indices.at(-1)!
  if (last === headerIndex) return { name, messages: ['The column names are present, but there are no applications below them.'] }
  if (last - headerIndex > 100000 || (last - headerIndex) * headers.length > 2000000) {
    return { name, messages: ['This sheet is too large. Choose a smaller export or a CSV.'] }
  }
  const rawDates: Record<number, string> = {}
  const data: string[][] = []
  for (let r = headerIndex + 1; r <= last; r++) {
    const row = cells.get(r)
    if (!row) { data.push(['']); continue }
    const values = positions.map((col, index) => {
      const cell = row.get(col)
      if (!cell) return ''
      if (cell.t === 'e' || (cell.f && cell.v == null)) return ''
      if (index === columns.get('Status Date') && typeof cell.v === 'number') {
        rawDates[r-headerIndex] = String(cell.v)
        return calendarDate(cell.v, mac)
      }
      return String(cell.v ?? '')
    })
    data.push(values)
  }
  return { name, messages: warnings, table: { headers, data, sheet: { name, headerRow: headerIndex + 1, rawDates } } }
}

export function readWorkbook(bytes: ArrayBuffer): SheetChoice[] {
  const signature = new Uint8Array(bytes, 0, Math.min(2, bytes.byteLength))
  if (!(signature[0] === 80 && signature[1] === 75 || signature[0] === 208 && signature[1] === 207)) {
    throw Error('Invalid workbook')
  }
  const book = read(bytes, { type: 'array', cellHTML: false, cellText: false, cellDates: false, WTF: false })
  if (!book.SheetNames.length) throw Error('No worksheets')
  return book.SheetNames.map(name => {
    try { return inspectSheet(name, book.Sheets[name], !!book.Workbook?.WBProps?.date1904) }
    catch { return { name, messages: ['This sheet could not be read. Try a fresh export.'] } }
  })
}
