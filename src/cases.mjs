// This runner uses the standalone checker. Change observe() to exercise your own importer.
import { inspectCSV, readCSV } from './check.mjs'

export function observe(csv, fields) {
  let result
  try {
    result = inspectCSV(fields, csv)
  } catch (err) {
    const msg = err instanceof Error ? err.message : ''
    const width = /Expected 4 columns but found 5.*record starting on line (\d+)\./.exec(msg)
    const quote = /A quote opened in the record on line (\d+) is still open\./.exec(msg)
    if (width) return { reject: 'width', line: Number(width[1]) }
    if (quote) return { reject: 'quote', line: Number(quote[1]) }
    throw err
  }
  const { headings, rows } = readCSV(csv)
  const column = (name) => rows.map((row) => row.cells[headings.indexOf(name)])
  return {
    pass: result.valid,
    ids: column('SKU'),
    issues: result.issues.map(({ line, column, rule }) => [line, column, rule]),
    firstProduct: column('Product name')[0],
    stock: column('Stock'),
  }
}

export function evaluateCase(entry, fields) {
  const actual = observe(entry.csv, fields)
  const differences = Object.keys(entry.expected).filter(
    (k) => JSON.stringify(entry.expected[k]) !== JSON.stringify(actual[k]),
  )
  return { matches: differences.length === 0, actual, differences }
}
