const months = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ')

export function todayLocal(now = new Date()): string {
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map(part => String(part).padStart(2, '0')).join('-')
}

// Keep calendar dates as sortable ISO strings, independent of time zones.
export function normalizeDate(value: string): string | null {
  const text = value.trim()
  const us = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text)
  const named = /^(\d{1,2})\s+([a-z]{3})\s+(\d{4})$/i.exec(text)
  let iso = text
  if (us) iso = [us[3], us[1], us[2]].join('-')
  if (named) {
    const month = months.indexOf(named[2].toLowerCase()) + 1
    iso = [named[3], String(month).padStart(2, '0'), named[1].padStart(2, '0')].join('-')
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || iso.startsWith('0000')) return null
  const date = new Date(iso + 'T00:00:00Z')
  // Round-trip to catch impossible dates that JavaScript rolls into next month.
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(iso) ? iso : null
}
