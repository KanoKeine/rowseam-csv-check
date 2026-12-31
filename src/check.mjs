// Standalone CSV preflight. Uses only standard JavaScript and a UTF-8 TextEncoder.
export const limits = Object.freeze({
  bytes: 2097152,
  columns: 64,
  rows: 5000,
  cell: 32768,
  issues: 1000,
})
export const kinds = ['text', 'email', 'integer', 'number', 'date']
const norm = (s) => s.normalize('NFKC').trim().toLowerCase()
const canonical = (s) => norm(s).replace(/[\s._/\-]+/g, '')
const t = (lang, en, zh) => (lang === 'zh' ? zh : en)
const check = (pass, lang, en, zh) => {
  if (!pass) throw new Error(t(lang, en, zh))
}
export function decode(bytes, lang = 'en') {
  check(
    bytes.byteLength <= limits.bytes,
    lang,
    'Use a UTF-8 file of 2 MiB or less.',
    '请使用不超过 2 MiB 的 UTF-8 文件。',
  )
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    throw new Error(t(lang, 'Save as UTF-8 CSV first.', '请先另存为 UTF-8 CSV。'))
  }
}
export function fieldsFor(input, lang = 'en') {
  check(
    Array.isArray(input) && input.length && input.length <= limits.columns,
    lang,
    'Use 1 to 64 columns.',
    '可设置 1 至 64 列。',
  )
  const used = new Set(),
    keys = new Set()
  const fields = input.map((f, i) => {
    const n = i + 1,
      a = `Column ${n}`,
      b = `第 ${n} 列`
    check(
      f && typeof f === 'object' && !Array.isArray(f) && typeof f.label === 'string',
      lang,
      `${a} needs a heading.`,
      `${b} 需要表头。`,
    )
    check(
      Object.keys(f).every((k) =>
        ['label', 'key', 'type', 'required', 'unique', 'aliases'].includes(k),
      ),
      lang,
      `${a} has unsupported settings.`,
      `${b} 有不支持的设置。`,
    )
    const label = f.label.trim()
    const token = canonical(label)
    check(
      label &&
        token &&
        label.length <= 128 &&
        !/[\x00-\x1f\x7f\u2028-\u202e\u2066-\u2069\ufeff]/u.test(f.label),
      lang,
      `${a} needs a single-line heading of 1–128 characters.`,
      `${b} 的表头应为 1 至 128 个字符的单行文字。`,
    )
    check(
      !/^[=+\-@']/u.test(norm(label).replace(/^[\s\u200b-\u200f]+/u, '')),
      lang,
      `${a} starts with a spreadsheet control character. Rename it.`,
      `${b} 以表格公式或控制符开头，请改名。`,
    )
    check(
      !used.has(token),
      lang,
      `${a} repeats another heading. Use distinct names.`,
      `${b} 与其他表头相近，请使用不同的名称。`,
    )
    used.add(token)
    const type = f.type === undefined ? 'text' : f.type
    check(
      kinds.includes(type) &&
        ['required', 'unique'].every((k) => !(k in f) || typeof f[k] === 'boolean'),
      lang,
      `Check the rules for ${a.toLowerCase()}.`,
      `请检查${b}的规则。`,
    )
    if ('key' in f) {
      check(
        typeof f.key === 'string' &&
          /^[a-zA-Z_][a-zA-Z_0-9]{0,63}$/.test(f.key) &&
          !['constructor', '__proto__', 'prototype'].includes(f.key) &&
          !keys.has(f.key),
        lang,
        `Invalid or repeated key in ${a.toLowerCase()}.`,
        `${b}的键名不合法或重复。`,
      )
      keys.add(f.key)
    }
    check(
      !('aliases' in f) ||
        (Array.isArray(f.aliases) &&
          f.aliases.length <= 64 &&
          f.aliases.every((v) => typeof v === 'string' && v.length <= 128)),
      lang,
      `Invalid aliases in ${a.toLowerCase()}.`,
      `${b}的别名无效。`,
    )
    return { label, type, required: !!f.required, unique: !!f.unique }
  })
  // User-facing headings have to map unambiguously when the developer reuses the settings.
  return fields.map((field, i) => {
    const f = input[i]
    let key = f.key
    if (!key) {
      const stem = field.label
        .normalize('NFKD')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 54)
      const seed = /^[a-z]/.test(stem) ? stem : 'field_' + (i + 1)
      key = seed
      let index = 1
      while (
        keys.has(key) ||
        ['constructor', '__proto__', 'prototype'].includes(key) ||
        fields.some((v, j) => j !== i && canonical(v.label) === canonical(key))
      )
        key = seed + '_' + ++index
      keys.add(key)
    }
    return { key, ...field }
  })
}

// The customer HTML never contains aliases, server keys or user rows.
export function clientFields(schema, lang = 'en') {
  return fieldsFor(schema, lang).map(({ label, type, required, unique }) => ({
    label,
    type,
    required,
    unique,
  }))
}
const q = (s) => '"' + String(s).replaceAll('"', '""') + '"'
export const csvLine = (cells) => cells.map(q).join(',') + '\r\n'
export function blank(schema, lang = 'en') {
  return '\uFEFF' + csvLine(fieldsFor(schema, lang).map((f) => f.label))
}
export function readCSV(text, lang = 'en', headOnly = false) {
  check(
    typeof text === 'string' &&
      text.length <= limits.bytes &&
      new TextEncoder().encode(text).length <= limits.bytes,
    lang,
    'Split the file into parts up to 2 MiB.',
    '请按 2 MiB 以内分批处理。',
  )
  const data = text.replace(/^\uFEFF/, '')
  check(
    !data.includes('\x00'),
    lang,
    'Use a UTF-8 CSV file, not a workbook.',
    '请将工作簿另存为 UTF-8 CSV。',
  )
  const rows = []
  let headings,
    line = 1
  const lineError = (en, zh) => {
    throw new Error(t(lang, `Line ${line} — ${en}`, `第 ${line} 行，${zh}`))
  }
  // Strict comma-delimited CSV. Blank physical lines are ignored. Keep real source line numbers.
  for (let p = 0; p < data.length;) {
    const source = line
    const cells = []
    let quotedAny = false
    while (true) {
      let value = ''
      if (data[p] === '"') {
        quotedAny = true
        ++p
        for (;;) {
          if (p >= data.length)
            lineError(
              `A quote opened in the record on line ${source} is still open.`,
              `起始于第 ${source} 行的记录有未闭合的引号。`,
            )
          const c = data[p++]
          if (c === '"') {
            if (data[p] !== '"') break
            ++p
          }
          if (c === '\n' || (c === '\r' && data[p] !== '\n')) line++
          value += c
          if (value.length > limits.cell)
            lineError('Cell is longer than 32,768 characters.', '单元格超过 32,768 个字符。')
        }
        if (p < data.length && !',\r\n'.includes(data[p]))
          lineError('Unexpected text after closing quote.', '引号后有多余字符。')
      } else {
        const from = p
        while (p < data.length && !',\r\n'.includes(data[p])) {
          if (data[p] === '"')
            lineError(
              'Wrap fields containing quotes in double quotes.',
              '带引号的单元格需要成对的双引号。',
            )
          p++
        }
        if (p - from > limits.cell)
          lineError('Cell is longer than 32,768 characters.', '单元格超过 32,768 个字符。')
        value = data.slice(from, p)
      }
      cells.push(value)
      if (cells.length > limits.columns) lineError('Use at most 64 columns.', '最多支持 64 列。')
      if (data[p] !== ',') break
      p++
    }
    if (!(cells.length === 1 && !cells[0].trim() && !quotedAny)) {
      if (!headings) {
        headings = cells.map((x) => x.trim())
        if (headings.some((v) => !v || v.length > 128))
          lineError('Use non-empty headings up to 128 characters.', '请填写表头，每列最多 128 个字符。')
        if (new Set(headings.map(norm)).size !== headings.length)
          lineError('Duplicate headings. Rename the repeated column.', '请为每列填写不同的表头。')
        if (headOnly) return headings
      } else {
        if (rows.length >= limits.rows)
          lineError('Split the file into batches of 5,000 rows or fewer.', '每次最多 5,000 条数据。')
        if (cells.length !== headings.length)
          lineError(
            `Expected ${headings.length} columns but found ${cells.length}. Check record starting on line ${source}.`,
            `应有 ${headings.length} 列，实际为 ${cells.length} 列。检查第 ${source} 行开始的记录。`,
          )
        rows.push({ line: source, cells })
      }
    }
    if (p < data.length) {
      if (data[p++] === '\r' && data[p] === '\n') ++p
      ++line
    }
  }
  check(headings, lang, 'Start with a comma-separated header row.', '请先输入以逗号分隔的表头。')
  check(
    rows.length,
    lang,
    'Add at least one data row below the headings.',
    '请在表头下方至少填写一行数据。',
  )
  return { headings, rows }
}
function kindOK(kind, v) {
  if (kind === 'text') return true
  if (kind === 'email') return v.length <= 254 && /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/u.test(v)
  if (kind === 'integer') return /^[+-]?\d+$/.test(v)
  if (kind === 'number') return /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(v)
  if (kind === 'date') {
    if (!/^\d{4}-\d\d-\d\d$/.test(v)) return false
    const d = new Date(v + 'T00:00:00Z')
    return Number.isFinite(d.valueOf()) && d.toISOString().slice(0, 10) === v
  }
  return false
}
const hints = {
  required: ['Fill in this value.', '此处必填。'],
  email: ['Check the email address.', '检查邮箱格式。'],
  integer: ['Use a whole number.', '请填写整数。'],
  number: ['Use a number with a decimal point if needed.', '请填写数字，小数用英文句点。'],
  date: ['Use a real YYYY-MM-DD date.', '请使用有效的 YYYY-MM-DD 日期。'],
}
export function inspectCSV(schema, text, lang = 'en') {
  const rules = fieldsFor(schema, lang)
  const { headings, rows } = readCSV(text, lang)
  const normed = headings.map(norm)
  const positions = rules.map((f) => normed.indexOf(norm(f.label)))
  const missing = rules.filter((_, i) => positions[i] < 0).map((f) => f.label)
  if (missing.length) {
    const list = missing.slice(0, 5).join(', ') + (missing.length > 5 ? ' …' : '')
    throw new Error(
      t(
        lang,
        `Missing headings — ${list}. Use the template’s column names.`,
        `缺少表头「${list}」。请使用模板里的列名。`,
      ),
    )
  }
  check(
    positions.length === headings.length,
    lang,
    'Remove extra columns and keep all template headings.',
    '请删除多余列并保留模板的全部表头。',
  )
  const issues = [],
    bad = new Set()
  let count = 0
  const record = (line, column, rule, other) => {
    ++count
    bad.add(line)
    if (issues.length < limits.issues) {
      const message = other
        ? t(
            lang,
            `Also on line ${other}. Check which value should change.`,
            `与第 ${other} 行重复，核实后修改。`,
          )
        : hints[rule][lang === 'zh' ? 1 : 0]
      issues.push({ line, column, rule, message })
    }
  }
  rules.forEach((f, i) => {
    const pos = positions[i],
      seen = f.unique ? new Map() : null
    for (const row of rows) {
      const value = row.cells[pos].trim()
      if (!value) {
        if (f.required) record(row.line, f.label, 'required')
        continue
      }
      if (!kindOK(f.type, value)) record(row.line, f.label, f.type)
      if (seen) {
        const key = norm(value)
        if (!seen.has(key)) seen.set(key, { line: row.line, flagged: false })
        else {
          const first = seen.get(key)
          if (!first.flagged) {
            record(first.line, f.label, 'duplicate', row.line)
            first.flagged = true
          }
          record(row.line, f.label, 'duplicate', first.line)
        }
      }
    }
  })
  issues.sort((a, b) => a.line - b.line)
  return {
    total: rows.length,
    valid: rows.length - bad.size,
    invalid: bad.size,
    count,
    truncated: count > issues.length,
    issues,
  }
}
export function issueCSV(result, lang = 'en') {
  const header = lang === 'zh' ? ['原行号', '字段', '建议'] : ['Line', 'Column', 'Action']
  return (
    '\uFEFF' +
    csvLine(header) +
    result.issues.map((i) => csvLine([i.line, i.column, i.message])).join('')
  )
}
