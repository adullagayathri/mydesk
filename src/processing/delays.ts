import { closedStatuses } from './parseCsv'
import type { ApplicationCase } from './reconcile'

const rules = {
  'Assessment Completed': {
    firstDay: 2,
    action: 'Confirm whether a follow-up call occurred and call if needed.',
  },
  'Interview Requested': {
    firstDay: 3,
    action: 'Check whether the interview is booked and follow up if needed.',
  },
  other: {
    firstDay: 8,
    action: 'Review the application and confirm the next step.',
  },
}

export function evaluateDelay(application: ApplicationCase, reportDate: string) {
  const row = application.selected
  if (!row || closedStatuses.some(status => status === row.status)) {
    return { application, outcome: row ? 'Closed' : 'Verification', days: null, overdue: false, action: null } as const
  }
  // Both ISO calendar dates are parsed at UTC midnight, including across DST changes.
  const days = (Date.parse(reportDate) - Date.parse(row.statusDate)) / 86_400_000
  const rule = row.status === 'Assessment Completed' || row.status === 'Interview Requested'
    ? rules[row.status] : rules.other
  const overdue = days >= rule.firstDay
  return {
    application, days, overdue, action: overdue ? rule.action : null,
    outcome: !row.manager ? 'Unassigned' : overdue ? 'Follow-up' : 'Within',
  } as const
}

export type Review = ReturnType<typeof evaluateDelay>
