import {
  blank,
  clientFields,
  fieldsFor,
  inspectCSV,
  readCSV,
  issueCSV,
  decode,
  limits,
} from './check.mjs'
import { starter, samples } from './presets.mjs'
export {
  blank,
  clientFields,
  fieldsFor,
  inspectCSV,
  readCSV,
  issueCSV,
  decode,
  limits,
  starter,
  samples,
}
export function sample(kind, lang) {
  return blank(starter(kind, lang), lang) + samples[kind] + '\r\n'
}
export const words = {
  text: ['Text', '文本'],
  integer: ['Whole number', '整数'],
  number: ['Number', '数字'],
  email: ['Email', '邮箱'],
  date: ['Date (YYYY-MM-DD)', '日期 (YYYY-MM-DD)'],
  required: ['Required', '必填'],
  unique: ['Unique', '不重复'],
  optional: ['May be blank', '可留空'],
}
export function rulesText(f, lang) {
  return [f.type, f.required ? 'required' : 'optional', ...(f.unique ? ['unique'] : [])]
    .map((k) => words[k][lang === 'zh' ? 1 : 0])
    .join(' · ')
}
export function guide(schema, lang = 'en') {
  const list = clientFields(schema, lang)
    .map((f, i) => i + 1 + '. ' + f.label + '   /   ' + rulesText(f, lang))
    .join('\r\n')
  const sections =
    lang === 'zh'
      ? [
          '填写前请读我',
          '1. 将 template.csv 另存为副本。保留全部表头，每行填写一条记录。编号列请按文本导入，避免丢失前导零。',
          '2. 导出为逗号分隔的 UTF-8 CSV，最多 2 MiB、5,000 行。日期用 YYYY-MM-DD，小数点用英文句点。邮箱只检查格式。',
          '3. 从可信来源取得压缩包后先解压，再在桌面浏览器中打开 check.html。选择填好的 CSV，按原行号修正问题。表格只在本地检查。',
          '4. 检查通过后，按约定方式将填好的 CSV 交给收集方。检查页不会代你提交文件。',
          '填写要求',
          list,
          '允许调整列顺序，列名忽略大小写和首尾空白。唯一性只比较文件内的非空值，忽略大小写。检查通过仍需收集方核实内容。',
        ]
      : [
          'Before you fill out the CSV',
          '1. Save a copy of template.csv. Keep every heading and add one record per row. Import IDs as text to preserve leading zeros.',
          '2. Save as comma-separated UTF-8 CSV, up to 2 MiB and 5,000 rows. Use YYYY-MM-DD for dates and a period for decimals. The email check tests format only.',
          '3. If you trust the sender, extract the files and open check.html in a desktop browser. Choose the completed CSV. Correct any issues in your original sheet and check again. The check runs locally.',
          '4. Send the completed CSV to the requester through the agreed channel. The checker does not submit it.',
          'Column rules',
          list,
          'Reorder columns if needed. Headings ignore case and outside spaces. Unique rules compare non-empty values within this file and ignore case. The recipient still needs to review your data.',
        ]
  return '\uFEFF' + sections.join('\r\n\r\n') + '\r\n'
}
// Only the fixed scripts and validated labels/rules go into the document.
// Escaping "<" also prevents a malicious heading from closing the JSON script element.
export function renderClient(schema, lang, source, ref = 'pack') {
  const config = {
    lang: lang === 'zh' ? 'zh' : 'en',
    fields: clientFields(schema, lang),
    source: ['pack', 'github', 'qa'].includes(ref) ? ref : 'pack',
  }
  const json = JSON.stringify(config).replace(
    /[<>&\u2028\u2029]/g,
    (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'),
  )
  const clientJS = source.core.replace(/^export\s+/gm, '') + '\n' + source.ui
  if (/<\/script/i.test(clientJS)) throw new Error('Unexpected closing script tag in bundled source.')
  return source.document
    .replace('<!--LANG-->', config.lang)
    .replace('<!--TITLE-->', config.lang === 'zh' ? 'CSV 文件检查' : 'Check your CSV')
    .replace('/*STYLE*/', () => source.style)
    .replace('/*SCRIPT*/', () => clientJS)
    .replace('/*CONFIG*/', () => json)
}
export function handoff(schema, lang, source, ref = 'pack') {
  return {
    'template.csv': blank(schema, lang),
    'check.html': renderClient(schema, lang, source, ref),
    'README.txt': guide(schema, lang),
  }
}
