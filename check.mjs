#!/usr/bin/env node
import {
  mkdirSync,
  openSync,
  readSync,
  closeSync,
  fstatSync,
  writeFileSync,
  readFileSync,
} from 'node:fs'
import { join } from 'node:path'
import { decode, fieldsFor, inspectCSV, handoff, limits } from './src/pack.mjs'

const usage = `Rowseam CSV Check
  node check.mjs check fields.json input.csv [--json] [--zh]
  node check.mjs build fields.json new-folder [--zh]
Use a UTF-8, comma-separated CSV file with all template headings.
Exit 0 = passed or generated, 1 = row issues, 2 = invalid input or setup.`

function readLocal(path, lang) {
  const fd = openSync(path, 'r')
  try {
    const stat = fstatSync(fd)
    if (!stat.isFile() || stat.size > limits.bytes)
      throw new Error(lang === 'zh' ? '仅支持 2 MiB 内的普通文件。' : 'Use a regular file up to 2 MiB.')
    const buffer = Buffer.alloc(stat.size + 1)
    let n = 0
    while (n < buffer.length) {
      const count = readSync(fd, buffer, n, buffer.length - n, null)
      if (!count) break
      n += count
    }
    if (n !== stat.size)
      throw new Error(
        lang === 'zh' ? '读取期间文件已更改，请重试。' : 'File changed during the read. Please retry.',
      )
    return decode(buffer.subarray(0, n), lang)
  } finally {
    closeSync(fd)
  }
}
const params = process.argv.slice(2)
const zh = params.includes('--zh'),
  lang = zh ? 'zh' : 'en',
  json = params.includes('--json')
const args = params.filter((s) => s !== '--zh' && s !== '--json')
const [cmd, config, input] = args
const copy = (en, cn) => (zh ? cn : en)
function run() {
  if (cmd === '--help' || cmd === '-h') {
    console.log(usage)
    return 0
  }
  if (!['build', 'check'].includes(cmd) || args.length !== 3 || (cmd === 'build' && json))
    throw new Error(usage)
  let spec
  const source = readLocal(config, lang)
  try {
    spec = JSON.parse(source)
  } catch {
    throw new Error(copy('Check that the schema file is JSON.', '配置需要 JSON 格式。'))
  }
  const schema = fieldsFor(spec, lang)
  if (cmd === 'check') {
    const result = inspectCSV(schema, readLocal(input, lang), lang)
    if (json) console.log(JSON.stringify(result, null, 2))
    else {
      console.log(
        copy(
          `${result.valid} passed · ${result.invalid} ${result.invalid === 1 ? 'needs' : 'need'} attention · ${result.count} ${result.count === 1 ? 'issue' : 'issues'}`,
          `${result.valid} 行通过 · ${result.invalid} 行待修改 · ${result.count} 个问题`,
        ),
      )
      result.issues.slice(0, 40).forEach((i) => console.log(`${i.line} · ${i.column} · ${i.message}`))
      if (result.count > 40)
        console.log(copy('Use --json for up to 1,000 issues.', '使用 --json 获取最多 1,000 个问题。'))
    }
    return result.invalid ? 1 : 0
  }
  const asset = (file) => readFileSync(new URL('./src/' + file, import.meta.url), 'utf8')
  const files = handoff(
    schema,
    lang,
    {
      core: asset('check.mjs'),
      ui: asset('customer.js'),
      document: asset('customer.html'),
      style: asset('customer.css'),
    },
    'github',
  )
  mkdirSync(input)
  for (const [name, text] of Object.entries(files))
    writeFileSync(join(input, name), text, { flag: 'wx' })
  console.log(
    copy(
      'Created a blank template, offline checker and instructions.',
      '已生成空白模板、离线检查页和填写说明。',
    ),
  )
  return 0
}
try {
  process.exitCode = run()
} catch (err) {
  const safe = err.code
    ? copy(
        'Check input permissions and paths. The output folder must not already exist.',
        '请检查输入文件路径和权限。生成目录必须不存在。',
      )
    : err.message
  if (json) console.log(JSON.stringify({ error: safe }))
  else console.error(safe)
  process.exitCode = 2
}
