import { parseCsv } from './parseCsv'
import { reconcile } from './reconcile'
import { evaluateDelay } from './delays'
import { createDrafts } from './drafts'

export function buildReport(csv: string, reference?: string) {
  const parsed = parseCsv(csv, reference)
  if (!parsed.ok) return parsed
  const reviews = reconcile(parsed.rows).map(item => evaluateDelay(item, parsed.reportDate))
  return { ...parsed, reviews, drafts: createDrafts(reviews, parsed.reportDate) }
}
