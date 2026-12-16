import { activeStages, comparisonKey, type ApplicantRow } from './parseCsv'

type Snapshot = ApplicantRow & { status: NonNullable<ApplicantRow['status']>; statusDate: string }

export type ApplicationCase = {
  sources: ApplicantRow[]
  warnings: string[]
  reasons: string[]
} & (
  | { kind: 'verification'; selected: null }
  | { kind: 'resolved'; selected: Snapshot }
)

export function reconcile(rows: readonly ApplicantRow[]): ApplicationCase[] {
  const groups = new Map<string | ApplicantRow, ApplicantRow[]>()
  for (const row of rows) {
    // Without a complete key, the individual source record is its own group.
    const key = row.email && row.jobTitle
      ? JSON.stringify([row.email, comparisonKey(row.jobTitle)])
      : row
    const group = groups.get(key)
    if (group) group.push(row)
    else groups.set(key, [row])
  }
  const cases = Array.from(groups.values(), resolveGroup)
  // Similar names are a review hint only. Never join separate email histories.
  const byNameAndJob = new Map<string, Set<ApplicationCase>>()
  for (const item of cases) {
    for (const row of item.sources) {
      if (!row.email || !row.jobTitle || !row.name) continue
      const key = JSON.stringify([comparisonKey(row.name), comparisonKey(row.jobTitle)])
      const matches = byNameAndJob.get(key) ?? new Set<ApplicationCase>()
      matches.add(item)
      byNameAndJob.set(key, matches)
    }
  }
  const flagged = new Set<ApplicationCase>()
  for (const matches of byNameAndJob.values()) {
    if (matches.size > 1) matches.forEach(item => flagged.add(item))
  }
  for (const item of flagged) {
    item.warnings.push('Possible duplicate. Same name and job with different emails. Check both applications in Discovered.')
  }
  return cases
}

function stageOf(row: Snapshot) {
  const index = activeStages.findIndex(status => status === row.status)
  return index < 0 ? activeStages.length : index
}

function resolveGroup(sources: ApplicantRow[]): ApplicationCase {
  const warnings = [...new Set(sources.flatMap(row => row.warnings))]
  const issues = new Set(sources.flatMap(row => row.verification))
  const names = new Set(sources.map(row => comparisonKey(row.name)).filter(Boolean))
  if (names.size > 1) issues.add('Candidate names disagree.')

  const history = sources.filter((row): row is Snapshot => !!row.status && !!row.statusDate)
  if (history.length !== sources.length && !issues.size) issues.add('Incomplete status history.')
  // ISO dates sort chronologically. Prefer a supplied name among equivalent snapshots.
  history.sort((a, b) => a.statusDate.localeCompare(b.statusDate)
    || stageOf(a) - stageOf(b)
    || Number(Boolean(a.name)) - Number(Boolean(b.name))
    // For equivalent snapshots use the earliest source reference. Conflicts still block selection.
    || b.sourceRow - a.sourceRow)

  let highestStage = -1
  const closed = new Set<string>()
  for (const [index, row] of history.entries()) {
    const previous = history[index - 1]
    if (previous?.statusDate === row.statusDate && previous.status !== row.status) {
      issues.add('Different statuses on ' + row.statusDate + '.')
    }
    const stage = stageOf(row)
    if (stage === activeStages.length) {
      closed.add(row.status)
      if (closed.size > 1) issues.add('Closed outcomes disagree.')
    } else {
      if (closed.size) issues.add('Application became active after closure.')
      if (stage < highestStage) issues.add('Status moved backward.')
      highestStage = Math.max(highestStage, stage)
    }
  }

  const selected = history.at(-1)
  const latestManagers = new Set(history
    .filter(row => row.statusDate === selected?.statusDate)
    .map(row => comparisonKey(row.manager ?? '')))
  if (latestManagers.size > 1) issues.add('Hiring managers disagree on the latest date.')
  if (issues.size || !selected) {
    return { kind: 'verification', sources, warnings, reasons: [...issues], selected: null }
  }
  const reason = sources.length === 1 ? 'Single record.'
    : history[0].statusDate === selected.statusDate ? 'Equivalent records consolidated.'
    : 'Latest date in a consistent status history.'
  const reasons = [reason]
  if (history.some(row => comparisonKey(row.manager ?? '') !== comparisonKey(selected.manager ?? ''))) {
    reasons.push('Ownership changed. Used the manager field from the latest date.')
  }
  return { kind: 'resolved', sources, warnings, reasons, selected }
}
