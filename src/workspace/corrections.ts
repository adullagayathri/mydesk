import { normalizeDate } from '../processing/dates'
import { evaluateDelay, type Review } from '../processing/delays'
import { activeStages, closedStatuses, comparisonKey } from '../processing/parseCsv'

export const stages = [...activeStages, ...closedStatuses]
export type Confirmation = {
  status: string
  date: string
  manager: string
  reason: string
  at: number
}

// A stage confirmation cannot establish identity or repair misaligned CSV columns.
export function canConfirm(review: Review) {
  const rows = review.application.sources
  const names = new Set(rows.map(row => comparisonKey(row.name)).filter(Boolean))
  return review.outcome === 'Verification' && names.size <= 1 &&
    rows.every(row => !row.verification.includes('The number of fields differs from the header.'))
}

export function confirmedReview(original: Review, input: Confirmation, reportDate: string) {
  const status = stages.find(stage => stage === input.status)
  const statusDate = normalizeDate(input.date)
  if (!canConfirm(original) || !status || !statusDate || statusDate > reportDate || !input.reason.trim()) return
  const { sources, warnings } = original.application
  const identity = sources.find(source => source.name) ?? sources[0]
  const manager = input.manager.trim().replace(/\s+/g, ' ') || null
  // Keep the group's stable row reference for draft membership, never rewrite a source.
  const selected = { ...identity, sourceRow: sources[0].sourceRow, status, statusDate, manager, verification: [] }
  return evaluateDelay({ kind: 'resolved', sources, warnings, selected,
    reasons: ['Current details confirmed for this session.'] }, reportDate)
}
