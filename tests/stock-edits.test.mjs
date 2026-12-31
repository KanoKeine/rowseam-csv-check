import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { csvLine, inspectCSV, readCSV } from '../src/check.mjs'

const fixture = name => JSON.parse(readFileSync(new URL('../fixtures/' + name, import.meta.url), 'utf8'))
const schema = fixture('fields.json')
const sample = fixture('import-cases.json').find(entry => entry.file === '06-missing-required.csv')

// Expected CSV results for StockReview.jsx. This test does not mount React.
function review(stock, name = '') {
  const { headings, rows } = readCSV(sample.csv)
  const csv = csvLine(headings) + rows.map(({ line, cells }) => {
    if (line === 3) cells[2] = stock
    if (line === 4) cells[1] = name
    return csvLine(cells)
  }).join('')
  const { valid, issues } = inspectCSV(schema, csv)
  return [valid, issues.map(({ line, column, rule }) => [line, column, rule])]
}

test('an empty count needs a decision while zero is an actual count', () => {
  assert.deepEqual(review(''), [sample.expected.pass, sample.expected.issues])
  assert.deepEqual(review('   '), review(''))
  assert.deepEqual(review('0'), [2, [[4, 'Product name', 'required']]])
  assert.deepEqual(review('0', 'Carafe'), [3, []])
  assert.deepEqual(review('', 'Carafe'), [2, [[3, 'Stock', 'required']]])
})

test('the inventory rule checks whole-number text before numeric conversion', () => {
  for (const value of ['00', ' +7 ', '-1', '7']) {
    assert.deepEqual(review(value, 'Carafe'), [3, []])
  }
  for (const value of ['-', '7.5', '0.0', '1e3', '3,000']) {
    assert.deepEqual(review(value, 'Carafe'), [2, [[3, 'Stock', 'integer']]])
  }
  assert.deepEqual(review('7.5', '\t'), [1, [
    [3, 'Stock', 'integer'], [4, 'Product name', 'required'],
  ]])
})
