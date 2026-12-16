import { comparisonKey } from '../processing/parseCsv'
import { createDrafts } from '../processing/drafts'
import type { Review } from '../processing/delays'
import type { buildReport } from '../processing/report'

export type Report = Extract<ReturnType<typeof buildReport>, { ok: true }>
export type Completion = { reason: string; notes: string; at: number }
type Edit = { to?: string; subject?: string; body?: string; baseline?: string }
export type Form = { name?: string; reason?: string; notes?: string }
export type Session = {
  forms: Map<number, Form>
  assignments: Map<number, string>
  reviewed: Map<number, Completion>
  edits: Map<string, Edit>
}
export function fresh(): Session {
  return { forms: new Map(), assignments: new Map(), reviewed: new Map(), edits: new Map() }
}
export type Action =
  | { type: 'form'; id: number; patch: Form }
  | { type: 'assign'; id: number; manager: string }
  | { type: 'review'; id: number; completion?: Completion }
  | { type: 'edit'; key: string; edit: Edit }
  | { type: 'reset' }
export type Dispatch = (action: Action) => void

export function reducer(state: Session, action: Action): Session {
  switch (action.type) {
    case 'reset': return fresh()
    case 'form': {
      const forms = new Map(state.forms)
      const form = { ...forms.get(action.id), ...action.patch }
      if (form.name || form.reason || form.notes) forms.set(action.id, form)
      else forms.delete(action.id)
      return { ...state, forms }
    }
    case 'assign': {
      const assignments = new Map(state.assignments)
      const name = action.manager.trim().replace(/\s+/g, ' ')
      if (name) assignments.set(action.id, name)
      else assignments.delete(action.id)
      const updated = reducer(state, { type:'form', id:action.id, patch:{ name:undefined } })
      return { ...updated, assignments }
    }
    case 'review': {
      const reviewed = new Map(state.reviewed)
      const value = action.completion
      if (!value) reviewed.delete(action.id)
      else if (!value.reason.trim() || (value.reason === 'Other' && !value.notes.trim())) return state
      else reviewed.set(action.id, value)
      const forms = new Map(state.forms)
      forms.delete(action.id)
      return { ...state, reviewed, forms }
    }
    case 'edit': {
      const edits = new Map(state.edits)
      const { edit } = action
      if (edit.to || edit.body !== undefined || edit.subject !== undefined) edits.set(action.key, edit)
      else edits.delete(action.key)
      return { ...state, edits }
    }
  }
}

export function project(report: Report, assignments: Session['assignments'], reviewed: Session['reviewed']) {
  const managers = new Map<string, string>()
  for (const row of report.rows) if (row.manager) managers.set(comparisonKey(row.manager), row.manager)
  for (const name of assignments.values()) managers.set(comparisonKey(name), name)
  const pending: Review[] = []
  const items = report.reviews.map(original => {
    const { application } = original
    const id = application.sources[0].sourceRow
    const manager = assignments.get(id)
    let review = original
    if (original.outcome === 'Unassigned' && manager && application.kind === 'resolved') {
      review = { ...original, outcome: original.needsFollowUp ? 'Follow-up' : 'Within',
        application: { ...application, selected: { ...application.selected, manager } } }
    }
    const completion = review.needsFollowUp ? reviewed.get(id) : undefined
    if (!completion && review.outcome === 'Follow-up') pending.push(review)
    return { id, original, review, completion, category: completion ? 'Reviewed' as const : review.outcome }
  })
  return { items, managers: [...managers.values()].sort(), drafts: createDrafts(pending, report.reportDate) }
}
export type Item = ReturnType<typeof project>['items'][number]

export function compose(drafts: Report['drafts'], edits: Session['edits']) {
  return drafts.map(generated => {
    const key = comparisonKey(generated.manager)
    const edit = edits.get(key) ?? {}
    const baseline = generated.sourceRows.join(',')
    const stale = edit.baseline !== undefined && edit.baseline !== baseline
    const subject = edit.subject ?? generated.subject
    const body = edit.body ?? generated.body
    return { key, generated, baseline, edit, stale, subject, body, to: edit.to ?? '',
      ready: !stale && !!subject.trim() && !!body.trim() }
  })
}
export type Draft = ReturnType<typeof compose>[number]

export function mailLink({ to, subject, body, ready }: Draft) {
  const address = to.trim()
  if (!ready || !/^[a-z0-9._+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(address)) return ''
  return 'mailto:' + address + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body.replace(/\r?\n/g, '\r\n'))
}

export function downloadText(drafts: Draft[]) {
  if (!drafts.every(d => d.ready)) return ''
  return drafts.map(d => 'Manager: ' + d.generated.manager + (d.to ? '\nTo: ' + d.to : '') +
    '\nSubject: ' + d.subject + '\n\n' + d.body).join('\n\n------------------------\n\n')
}
