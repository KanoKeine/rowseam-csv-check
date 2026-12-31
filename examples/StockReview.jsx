import React, { useId, useState } from 'react'

// The parsed rows in fixture 06. Keep draft strings until validation.
const initial = [
  { line: 2, sku: '0801', name: 'Glass', stock: '0' },
  { line: 3, sku: '0802', name: 'Pitcher', stock: '' },
  { line: 4, sku: '0803', name: '', stock: '7' },
]

function issuesFor(row) {
  const value = row.stock.trim()
  return {
    name: row.name.trim() ? '' : 'Product name required',
    stock: !value ? 'Stock required' : /^[+-]?\d+$/.test(value) ? '' : 'Use a whole number',
  }
}

export default function StockReview() {
  const [rows, setRows] = useState(initial)
  const id = useId()
  const reviewed = rows.map(row => ({ row, errors: issuesFor(row) }))
  const ready = reviewed.filter(({ errors }) => !errors.name && !errors.stock)

  function edit(line, key, value) {
    setRows(previous => previous.map(row =>
      row.line === line ? { ...row, [key]: value } : row
    ))
  }

  return (
    <section style={{ maxWidth: '34rem', margin: '1rem auto', font: '1rem/1.5 system-ui' }}>
      <h1>Counted zero or still unknown?</h1>
      <p>Enter <code>0</code> on line 3, then name the item on line 4.</p>
      <p role="status">{ready.length} of {rows.length} ready</p>
      {reviewed.map(({ row, errors }) => (
        <fieldset key={row.line} style={{ minWidth: 0, margin: '1rem 0' }}>
          <legend>Line {row.line} · SKU {row.sku}</legend>
          {['name', 'stock'].map(key => {
            const hint = `${id}-${row.line}-${key}`
            return (
              <div key={key} style={{ display: 'block', marginBottom: '.4rem' }}>
                <label htmlFor={hint + '-input'}>{key === 'name' ? 'Product name' : 'Stock'}</label>
                <input
                  id={hint + '-input'} type="text" required value={row[key]}
                  onChange={e => edit(row.line, key, e.target.value)}
                  aria-invalid={!!errors[key]} aria-describedby={errors[key] ? hint : undefined}
                  style={{ display: 'block', width: '100%', font: 'inherit', boxSizing: 'border-box' }}
                />
                {errors[key] && <small id={hint}>{errors[key]}</small>}
              </div>
            )
          })}
        </fieldset>
      ))}
      <button type="button" onClick={() => setRows(initial)}>Restore example</button>
    </section>
  )
}
