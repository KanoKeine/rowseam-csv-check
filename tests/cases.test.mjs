import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { evaluateCase } from '../src/cases.mjs'

const fixture = (name) => JSON.parse(readFileSync(new URL('../fixtures/' + name, import.meta.url), 'utf8'))
const fields = fixture('fields.json')
const entries = fixture('import-cases.json')

for (const entry of entries) {
  test(entry.file + ' — ' + entry.title.en, () => {
    for (const source of [entry.csv, '\uFEFF' + entry.csv.replaceAll('\n', '\r\n')]) {
      const expected = { ...entry.expected }
      // The record terminator changes too, but a quoted newline must remain intact.
      if (expected.firstProduct && source.startsWith('\uFEFF')) {
        expected.firstProduct = expected.firstProduct.replaceAll('\n', '\r\n')
      }
      const { matches, actual, differences } = evaluateCase({ ...entry, csv: source, expected }, fields)
      assert.equal(matches, true, JSON.stringify({ actual, differences }))
    }
  })
}

test('an importer that silently changes a leading zero must fail this check', () => {
  const corrected = { ...entries[0], csv: entries[0].csv.replace('0012,', '12,') }
  const { matches, differences } = evaluateCase(corrected, fields)
  assert.equal(matches, false)
  assert.ok(differences.includes('ids'))
})
