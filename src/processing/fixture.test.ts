import Papa from 'papaparse'
import { expect, test } from 'vitest'
import csv from '../../fixtures/synthetic.csv?raw'

test('Papa Parse reads the complete synthetic Discovered fixture', () => {
  const result = Papa.parse(csv, { header: true, skipEmptyLines: true })
  expect(result.errors).toEqual([])
  expect(result.meta.fields).toEqual([
    'Candidate Name', 'Email', 'Job Title', 'Hiring Manager',
    'Status', 'Status Date', 'Assessment Score',
  ])
  expect(result.data).toHaveLength(43)
})
