import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { csvLine, inspectCSV, readCSV } from '../src/check.mjs'

const fixture = name => JSON.parse(readFileSync(new URL('../fixtures/' + name, import.meta.url), 'utf8'))
const fields = fixture('fields.json')
const example = fixture('import-cases.json').find(x => x.file === '04-duplicate-keys.csv')

// Independent expectations for the Vue demo. These tests run the CSV checker, without a UI.
function afterEdit(edits) {
  const { headings, rows } = readCSV(example.csv)
  const text = csvLine(headings) + rows.map(({ line, cells }) => {
    const sku = edits[line] ?? cells[0]
    return csvLine([sku, ...cells.slice(1)])
  }).join('')
  const { valid, issues } = inspectCSV(fields, text)
  return [valid, issues.map(({ line, rule }) => [line, rule])]
}

test('after editing the plate, the original pair clears and another pair can appear', () => {
  assert.deepEqual(afterEdit({}), [1, [[2, 'duplicate'], [3, 'duplicate']]])
  assert.deepEqual(afterEdit({ 3: '00073' }), [3, []])
  assert.deepEqual(afterEdit({ 3: '00128' }), [1, [[3, 'duplicate'], [4, 'duplicate']]])
})

test('keep leading zeroes, normalize for comparison, and handle blanks separately', () => {
  assert.deepEqual(afterEdit({ 3: '72' }), [3, []])
  assert.deepEqual(afterEdit({ 3: ' ０００７２ ' }), [1, [[2, 'duplicate'], [3, 'duplicate']]])
  assert.deepEqual(afterEdit({ 2: ' ', 3: '' }), [1, [[2, 'required'], [3, 'required']]])
  assert.deepEqual(afterEdit({ 2: 'aBc', 3: 'ABC', 4: 'abc' }), [
    0, [[2, 'duplicate'], [3, 'duplicate'], [4, 'duplicate']],
  ])
})
