import { comparisonKey } from './parseCsv'
import type { Review } from './delays'

export function createDrafts(reviews: readonly Review[], reportDate: string) {
  const groups = new Map<string, { manager: string; entries: { row: number; text: string; days: number }[] }>()
  for (const review of reviews) {
    const record = review.application.selected
    if (review.outcome !== 'Follow-up' || !record?.manager) continue
    const key = comparisonKey(record.manager)
    const group = groups.get(key) ?? { manager: record.manager, entries: [] }
    const label = [record.name || 'Name missing', record.jobTitle || 'Job missing'].join(' — ')
    group.entries.push({
      row: record.sourceRow,
      days: review.days,
      text: [label, record.status + ' for ' + review.days + ' days', review.action].join('\n'),
    })
    groups.set(key, group)
  }
  return Array.from(groups.values(), ({ manager, entries }) => {
    entries.sort((a, b) => b.days - a.days || a.text.localeCompare(b.text))
    const count = entries.length
    return {
      manager,
      sourceRows: entries.map(entry => entry.row),
      subject: 'Weekly hiring review — ' + count + (count === 1 ? ' application' : ' applications') + ' — ' + reportDate,
      body: [
        'Hi ' + manager.split(' ')[0] + ',',
        'Please review these applications based on their recorded status in Discovered as of ' + reportDate + '.',
        ...entries.map((entry, index) => (index + 1) + '. ' + entry.text),
        'Please update Discovered after reviewing them. Thank you!',
      ].join('\n\n'),
    }
  })
}
