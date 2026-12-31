// Customer runtime. The generated page is self-contained and makes no requests on its own.
;(() => {
  const $ = (id) => document.getElementById(id)
  const conf = JSON.parse($('config').textContent)
  let lang = conf.lang,
    answer = null,
    draft = '',
    version = 0
  const copy = (a, b) => (lang === 'zh' ? b : a)
  const info = (s, bad = false) => {
    $('status').textContent = s
    $('status').classList.toggle('bad', bad)
  }
  const data = conf.fields
  function save(name, text) {
    const objectURL = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.download = name
    a.href = objectURL
    document.body.append(a)
    try {
      a.click()
    } finally {
      a.remove()
      setTimeout(() => URL.revokeObjectURL(objectURL), 20000)
    }
  }
  function hide() {
    answer = null
    $('results').hidden = true
    $('body').replaceChildren()
    $('summary').textContent = ''
    info('')
  }
  function paint() {
    document.documentElement.lang = lang
    const labels = {
      headline: copy('Check your CSV', '检查填写好的 CSV'),
      intro: copy(
        'Use the agreed headings. Fix any issues in your spreadsheet and check it again. Your file stays on this device.',
        '请按模板保留全部列名，发现问题后回到原表修改再检查。文件只在当前设备上处理。',
      ),
      language: copy('中文', 'English'),
      local: copy('Offline checker', '离线检查'),
      columns: copy('Expected columns', '需要的列'),
      template: copy('Download blank CSV', '下载空白 CSV'),
      clear: copy('Clear', '清空'),
      dlabel: copy('Drop your CSV or choose a file', '拖入 CSV，或点击选择文件'),
      limit: copy('5,000 rows', '5,000 行'),
      pasteLabel: copy('Or paste comma-separated text', '或粘贴用英文逗号分隔的内容'),
      run: copy('Check pasted CSV', '检查粘贴的 CSV'),
      line: copy('Line', '原行号'),
      col: copy('Column', '字段'),
      fix: copy('What to fix', '修改建议'),
      report: copy('Download issue list', '下载问题清单'),
      note: copy(
        'No upload or automatic submission. Share the finished CSV yourself.',
        '本页不会上传或发送文件。完成后请自行交付 CSV。',
      ),
      home: copy('Create your own checker with Rowseam ↗', '用 Rowseam 制作自己的检查工具 ↗'),
    }
    Object.entries(labels).forEach(([id, value]) => ($(id).textContent = value))
    document.title = labels.headline + ' · Rowseam'
    $('paste').placeholder = blank(data, lang).trim()
    $('home').href =
      'https://rowseam.kanokeine.chatgpt.site/' +
      (lang === 'zh' ? 'zh/' : '') +
      'csv-template-generator/?from=' +
      conf.source
    const types = {
      text: copy('Text', '文本'),
      email: copy('Email', '邮箱'),
      integer: copy('Whole number', '整数'),
      number: copy('Number', '数字'),
      date: copy('Date', '日期') + ' YYYY-MM-DD',
    }
    $('expected').replaceChildren()
    for (const f of data) {
      const li = document.createElement('li'),
        key = document.createElement('strong'),
        hint = document.createElement('small')
      key.textContent = f.label
      hint.textContent = [
        types[f.type],
        f.required ? copy('Required', '必填') : copy('May be blank', '可留空'),
        f.unique ? copy('Unique', '不重复') : '',
      ]
        .filter(Boolean)
        .join(' · ')
      li.append(key, hint)
      $('expected').append(li)
    }
    $('run').disabled = !$('paste').value.trim()
  }
  function render(text, jump = true) {
    hide()
    draft = text
    try {
      answer = inspectCSV(data, text, lang)
      const { total, valid, invalid, count, issues, truncated } = answer
      const good = invalid === 0
      $('summary').textContent = good
        ? copy(total === 1 ? '1 row passed' : `All ${total} rows passed`, `全部 ${total} 行通过检查`)
        : copy(
            `${valid} passed · ${invalid} ${invalid === 1 ? 'needs' : 'need'} attention`,
            `${valid} 行通过 · ${invalid} 行待修正`,
          )
      $('results').classList.toggle('good', good)
      $('action').textContent = good
        ? copy(
            'The file matches these rules. Send the CSV to the requester through the agreed channel.',
            '文件符合当前规则。请按约定的方式交付 CSV。',
          )
        : copy(
            `${count} ${count === 1 ? 'issue' : 'issues'}. Use the line numbers from the original CSV. The list leaves out cell contents.`,
            `共 ${count} 个问题。行号对应原文件，清单不包含单元格内容。`,
          )
      $('errors').hidden = good
      $('report').hidden = good
      $('more').textContent = truncated
        ? copy(
            'The list and CSV include up to 1,000 issues. Fix and recheck.',
            '清单和报告最多保留 1,000 个问题，请修改后再检查。',
          )
        : issues.length > 50
          ? copy('Showing 50. Download the list for the rest.', '显示前 50 个，下载清单查看更多。')
          : ''
      for (const issue of issues.slice(0, 50)) {
        const row = document.createElement('tr')
        for (const val of [issue.line, issue.column, issue.message]) {
          const cell = document.createElement('td')
          cell.textContent = String(val)
          row.append(cell)
        }
        $('body').append(row)
      }
      $('results').hidden = false
      info($('summary').textContent, !good)
      if (jump) {
        $('results').focus({ preventScroll: true })
        $('results').scrollIntoView({ block: 'nearest' })
      }
    } catch (err) {
      info(err.message, true)
    }
  }
  async function loadFile(f) {
    if (!f) return
    const current = ++version
    hide()
    draft = ''
    $('paste').value = ''
    $('run').disabled = true
    try {
      if (f.size > limits.bytes || /\.(xlsx?|xlsm|zip|numbers|ods|pdf)$/i.test(f.name))
        throw new Error(
          copy(
            'Save as UTF-8 CSV first. The limit is 2 MiB.',
            '请先另存为 UTF-8 CSV，文件上限为 2 MiB。',
          ),
        )
      const content = await f.arrayBuffer()
      if (current === version) render(decode(content, lang))
    } catch (err) {
      if (current === version) info(err.message, true)
    }
  }
  $('language').onclick = () => {
    lang = lang === 'zh' ? 'en' : 'zh'
    paint()
    if (draft) render(draft, false)
    else info('')
  }
  $('choose').onclick = () => $('file').click()
  $('file').onchange = () => {
    void loadFile($('file').files?.[0])
    $('file').value = ''
  }
  document.addEventListener('dragover', (e) => e.preventDefault())
  document.addEventListener('drop', (e) => e.preventDefault())
  $('choose').ondragover = (e) => {
    e.preventDefault()
    $('choose').classList.add('over')
  }
  $('choose').ondragleave = () => $('choose').classList.remove('over')
  $('choose').ondrop = (e) => {
    e.preventDefault()
    $('choose').classList.remove('over')
    void loadFile(e.dataTransfer?.files?.[0])
  }
  $('template').onclick = () => save('template.csv', blank(data, lang))
  $('paste').oninput = () => {
    version++
    draft = ''
    hide()
    $('run').disabled = !$('paste').value.trim()
  }
  $('run').onclick = () => {
    version++
    render($('paste').value)
  }
  $('report').onclick = () => {
    if (answer?.invalid) save('issues.csv', issueCSV(answer, lang))
  }
  $('clear').onclick = () => {
    version++
    draft = ''
    $('paste').value = ''
    $('run').disabled = true
    $('file').value = ''
    hide()
    $('paste').focus()
  }
  paint()
})()
