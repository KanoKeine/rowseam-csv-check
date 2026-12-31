// A regression test for editing one half of a duplicate pair. Run with Node 20+.
// To try another importer, adapt review() to its API. Keep a row's original line number.
import test from 'node:test'
import assert from 'node:assert/strict'
import { inspectCSV, readCSV } from '../src/check.mjs'

const rules = [
  { label: 'Item code', type: 'text', required: true, unique: true },
  { label: 'Item', type: 'text', required: true },
  { label: 'Price', type: 'number' },
  { label: 'Qty', type: 'integer', required: true },
]

// Fictional inputs. The corrections are known from the store's records.
const input = (plateCode = '00072', napkins = '7.5') =>
  [
    'Item code,Item,Price,Qty',
    '00071,Ceramic cup,18.00,32',
    '00072,Teapot,58.50,12',
    `${plateCode},Breakfast plate,21.00,9`,
    `00110,Linen napkin,12.00,${napkins}`,
    '00128,Stoneware bowl,22.50,25',
  ].join('\n')

function review(csv) {
  const result = inspectCSV(rules, csv)
  return {
    rows: result.total,
    ready: result.valid,
    problems: result.issues.map(({ line, rule }) => [line, rule]),
    ids: readCSV(csv).rows.map(({ cells }) => cells[0]),
  }
}

test('editing one SKU clears both duplicate warnings and keeps all products', () => {
  const original = review(input())
  assert.deepEqual(original.problems, [[3, 'duplicate'], [4, 'duplicate'], [5, 'integer']])
  const afterCode = review(input('00073'))
  assert.deepEqual(afterCode.problems, [[5, 'integer']])
  const final = review(input('00073', '7'))
  assert.deepEqual(final.problems, [])
  assert.deepEqual([original.rows, afterCode.rows, final.rows], [5, 5, 5])
  assert.deepEqual([original.ready, afterCode.ready, final.ready], [2, 4, 5])
  assert.deepEqual(final.ids, ['00071', '00072', '00073', '00110', '00128'])
})

test('a correction can introduce a different collision', () => {
  const changed = review(input('00128', '7'))
  assert.equal(changed.ready, 3)
  assert.deepEqual(changed.problems, [[4, 'duplicate'], [6, 'duplicate']])
})
