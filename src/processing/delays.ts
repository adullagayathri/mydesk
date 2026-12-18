import { closedStatuses } from './parseCsv'
import type { ApplicationCase } from './reconcile'

const rules = {
  'Assessment Completed': {
    firstDay: 2,
    action: 'Confirm whether a follow-up call occurred. If needed, call to discuss the next step and log the outcome.',
  },
  'Interview Requested': {
    firstDay: 3,
    action: 'Check whether the interview is booked. If needed, offer two times and record the confirmed slot.',
  },
  other: {
    firstDay: 8,
    actions: {
      'New candidate': 'Check for an initial contact attempt. Reach out if needed and confirm the next step.',
      'Send Assessment': 'Check that the invitation was delivered. Resend the link if needed or update the status if completed.',
      'Interview Scheduled': 'Confirm the interview date. If it has passed, record the outcome and confirm the next step.',
      'Offer Sent': 'Check for a reply and the response deadline. Follow up if appropriate and record the decision.',
    },
  },
}

export function evaluateDelay(application: ApplicationCase, reportDate: string) {
  const row = application.selected
  if (!row || closedStatuses.some(status => status === row.status)) {
    return { application, outcome: row ? 'Closed' : 'Verification', days: null, needsFollowUp: false, action: null } as const
  }
  // Both ISO calendar dates are parsed at UTC midnight, including across DST changes.
  const days = (Date.parse(reportDate) - Date.parse(row.statusDate)) / 86_400_000
  const rule = row.status === 'Assessment Completed' || row.status === 'Interview Requested'
    ? rules[row.status] : {
      firstDay: rules.other.firstDay,
      action: rules.other.actions[row.status as keyof typeof rules.other.actions],
    }
  const needsFollowUp = days >= rule.firstDay
  return {
    application, days, needsFollowUp, firstDay: rule.firstDay, action: needsFollowUp ? rule.action : null,
    outcome: !row.manager ? 'Unassigned' : needsFollowUp ? 'Follow-up' : 'Within',
  } as const
}

export type Review = ReturnType<typeof evaluateDelay>
