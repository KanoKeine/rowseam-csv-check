import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import {
  blank,
  handoff,
  clientFields,
  fieldsFor,
  inspectCSV,
  readCSV,
  issueCSV,
  decode,
  starter,
  sample,
} from '../src/pack.mjs'

const head = 'SKU,Product name,Stock,Unit price\n'
const example = starter()
const bad = (fn) => assert.throws(fn)
test('inventory example keeps both duplicates and the fractional count', () => {
  const result = inspectCSV(example, sample('products', 'en'))
  assert.deepEqual([result.valid, result.invalid, result.count], [2, 3, 3])
  assert.deepEqual(
    result.issues.map((i) => [i.line, i.rule]),
    [
      [3, 'duplicate'],
      [4, 'duplicate'],
      [5, 'integer'],
    ],
  )
  const report = issueCSV(result)
  assert(!report.includes('00109'))
  assert(!report.includes('3.5'))
  assert(report.includes('Also on line 3'))
})
test('matches all headings independent of order and case', () => {
  assert.equal(inspectCSV(example, 'Stock,Product NAME,Unit price,sku\n9,Pen,,007').valid, 1)
  assert.equal(inspectCSV(example, head + '1,ABC,1,0\n01,DEF,2,').invalid, 0)
})
test('UTF-8 and real line numbers, including newlines inside quoted values', () => {
  const value = '\uFEFF' + head + 'A,"Blue, ""handmade""\r\ncup",1,1.50\r\na,Teapot,1,2.20\r\n'
  const parsed = readCSV(value)
  assert.equal(parsed.rows[0].cells[1], 'Blue, "handmade"\r\ncup')
  assert.deepEqual(
    inspectCSV(example, value).issues.map((i) => i.line),
    [2, 4],
  )
  assert.throws(() => decode(new Uint8Array([255, 254])))
})
test('Chinese labels and non-Latin identifiers are accepted', () => {
  const fields = starter('contacts', 'zh')
  assert.equal(inspectCSV(fields, sample('contacts', 'zh'), 'zh').invalid, 2)
  assert.equal(fieldsFor([{ label: '邮箱' }])[0].key, 'field_1')
})
test('optional fields may be empty, but their headings are still part of the contract', () => {
  assert.equal(inspectCSV(example, head + '007,Cup,0,').valid, 1)
  bad(() => inspectCSV(example, 'SKU,Product name,Stock\n007,Cup,0'))
  bad(() => inspectCSV(example, 'SKU,Product name,Stock,Unit price,Cost\n007,Cup,0,,3'))
})
test('valid dates, decimals and whole numbers only', () => {
  assert.equal(inspectCSV(starter('orders'), sample('orders', 'en')).valid, 1)
  assert.equal(inspectCSV([{ label: 'd', type: 'date' }], 'd\n2027-02-29\n2028-02-29').valid, 1)
  assert.equal(inspectCSV([{ label: 'n', type: 'number' }], 'n\n.5\n-2\n2.00\n1e6\n2x').valid, 3)
})
test('duplicates ignore surrounding spaces, equivalent Unicode and case', () => {
  const batch = inspectCSV([{ label: 'Code', unique: true }], 'Code\nabc\nＡＢＣ\n ABC \n""\n""')
  assert.equal(batch.invalid, 3)
  assert.equal(batch.count, 3)
})
test('rejects empty files, missing headers, malformed records and extra cells', () => {
  for (const raw of [
    '',
    ',x\n0,7',
    'x,x\n1,2',
    'x\n',
    'x,y\n1',
    'x\n1,2',
    'x\n"1',
    'x\n1"',
    'x\n"1" ',
    'x\n\u0000',
  ])
    bad(() => readCSV(raw))
  assert.equal(readCSV('x\r1\r\r2\r').rows[1].line, 4)
  assert.equal(readCSV('A,B\n1,\n').rows[0].cells[1], '')
})
test('schema validates keys, headings, flags and types', () => {
  for (const fields of [
    [],
    [{}],
    [{ label: 'A\nB' }],
    [{ label: '=@cmd' }],
    [{ label: '＋SUM' }],
    [{ label: '@label' }],
    [{ label: 'a-b' }, { label: 'A_B' }],
    [{ label: 'A', key: '__proto__' }],
    [{ label: 'A', unique: 'false' }],
    [{ label: 'A', type: 'money' }],
    [{ label: 'A', aliases: 3 }],
    [{ label: 'A', unsupported: true }],
  ])
    bad(() => fieldsFor(fields))
})
test('developer-only aliases and keys are never included in the shareable field list', () => {
  const publicFields = clientFields([
    { label: 'Name', aliases: ['private header'], key: 'private_key' },
  ])
  assert.deepEqual(publicFields, [{ label: 'Name', type: 'text', required: false, unique: false }])
  assert.equal(blank([{ label: 'Item, "A"' }]), '\uFEFF"Item, ""A"""\r\n')
})
test('file size, count, column and cell limits are enforced', () => {
  const big = 't\n' + 't\n'.repeat(5000)
  assert.equal(readCSV(big).rows.length, 5000)
  bad(() => readCSV(big + 't'))
  bad(() => readCSV('x'.repeat(2097153)))
  bad(() => readCSV('a\n' + 't'.repeat(32769)))
  bad(() => readCSV('x,'.repeat(64) + 't\n0'))
  const r = inspectCSV([{ label: 't', unique: true }], big)
  assert.deepEqual([r.invalid, r.count, r.issues.length, r.truncated], [5000, 5000, 1000, true])
})
test('CLI exits by outcome and never writes over a previous build', () => {
  const dir = mkdtempSync(join(tmpdir(), 'rowseam-test-'))
  try {
    const cli = (...args) =>
      spawnSync(process.execPath, ['check.mjs', ...args], {
        cwd: fileURLToPath(new URL('../', import.meta.url)),
        encoding: 'utf8',
      })
    const fixture = 'fixtures/fields.json'
    assert.equal(cli('check', fixture, 'fixtures/corrected.csv').status, 0)
    const invalid = cli('check', fixture, 'fixtures/needs-review.csv', '--json')
    assert.equal(invalid.status, 1)
    assert.equal(JSON.parse(invalid.stdout).count, 3)
    assert(!invalid.stdout.includes('00109'))
    assert.equal(cli('check', fixture, 'fixtures/absent.csv').status, 2)
    const single = join(dir, 'single.csv')
    writeFileSync(single, head + '001,Product,2.5,2.00')
    const one = cli('check', fixture, single)
    assert.equal(one.status, 1)
    assert.match(one.stdout, /1 needs attention · 1 issue\n/)
    const file = join(dir, 'fields.json'),
      out = join(dir, 'client')
    writeFileSync(
      file,
      JSON.stringify([
        { label: 'Title </script> title $&', key: 'private_id', aliases: ['do not share'] },
      ]),
    )
    assert.equal(cli('build', file, out).status, 0)
    const html = readFileSync(join(out, 'check.html'), 'utf8')
    for (const text of ['private_id', 'do not share', 'Title </script>', '<script src', 'fetch('])
      assert(!html.includes(text))
    assert(html.includes("connect-src 'none'"))
    const config = JSON.parse(
      html.split('<script id="config" type="application/json">')[1].split('</script>')[0],
    )
    assert.equal(config.fields[0].label, 'Title </script> title $&')
    assert.equal(cli('build', file, out).status, 2)
    assert.equal(readFileSync(join(out, 'check.html'), 'utf8'), html)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('HTML uses literal headings even for template markers or HTML-like strings', () => {
  const asset = (name) => readFileSync(new URL('../src/' + name, import.meta.url), 'utf8')
  const label = 'Field /*SCRIPT*/ & </script> $&'
  const result = handoff([{ label }], 'en', {
    core: asset('check.mjs'),
    ui: asset('customer.js'),
    style: asset('customer.css'),
    document: asset('customer.html'),
  })
  const html = result['check.html']
  const conf = JSON.parse(html.split('type="application/json">')[1].split('</script>')[0])
  assert.equal(conf.fields[0].label, label)
  assert.equal(conf.source, 'pack')
  assert.equal(html.match(/<\/script>/g).length, 2)
  assert.ok(html.includes('function loadFile('))
  assert.deepEqual(Object.keys(result), ['template.csv', 'check.html', 'README.txt'])
})

test('example fixtures match the online inventory in either line-ending style', () => {
  const read = (name) =>
    readFileSync(new URL('../fixtures/' + name, import.meta.url), 'utf8')
      .replace(/^\uFEFF/, '')
      .replaceAll('\r\n', '\n')
      .trim()
  const fields = JSON.parse(read('fields.json'))
  assert.deepEqual(fields, starter('products', 'en'))
  assert.equal(read('needs-review.csv'), sample('products', 'en').replaceAll('\r\n', '\n').trim())
  assert.equal(inspectCSV(fields, read('corrected.csv')).valid, 5)
})
