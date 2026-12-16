import { parseCsv, parseTable, type Table } from './parseCsv'
import { reconcile } from './reconcile'
import { evaluateDelay } from './delays'
import { createDrafts } from './drafts'

export function buildReport(input: string | Table, reference?: string) {
  const parsed = typeof input === 'string' ? parseCsv(input, reference) : parseTable(input, reference)
  if (!parsed.ok) return parsed
  const reviews = reconcile(parsed.rows).map(item => evaluateDelay(item, parsed.reportDate))
  return { ...parsed, reviews, drafts: createDrafts(reviews, parsed.reportDate) }
}
