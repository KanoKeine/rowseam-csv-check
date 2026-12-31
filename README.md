# Rowseam CSV Check

Validate a customer CSV locally, report the source lines that need attention and generate a blank template with its own offline checker. Plain JavaScript, Node.js 20+ and no package installation.

[Try the inventory example in your browser](https://rowseam.kanokeine.chatgpt.site/csv-template-generator/?from=github#try-csv) · [Check an existing CSV](https://rowseam.kanokeine.chatgpt.site/csv-validator/?from=github) · [中文说明](README.zh-CN.md)

**[Download the offline practice kit · 26 KB](https://github.com/KanoKeine/rowseam-csv-check/releases/download/v1.0.0/Rowseam-CSV-Check-1.0.0.zip)**. Extract it, open `en/check.html` and select `needs-review.csv`, then `corrected.csv`. No installation is needed. Both CSVs use fictional products.

[React · blank stock and zero](examples/StockReview.jsx) · [Vue 3 · duplicate SKUs](examples/DuplicateSkus.vue)

## Run eight CSV import tests

**Which line contains the invalid stock count?** In [case 05](https://rowseam.kanokeine.chatgpt.site/csv-import-test-files/?from=github#case-05) the product name spans two lines. The second record starts on line 4, where the count is `7.5`. The sample inventory rule requires whole units.

[![The browser check reports one ready row and a stock error on physical line 4](screens/case-05-en.jpg)](https://rowseam.kanokeine.chatgpt.site/csv-import-test-files/?from=github#case-05)

Open the same two rows in [Vue 3](https://rowseam.kanokeine.chatgpt.site/?demo=products&ui=vue&case=05&from=github#import) or [React](https://rowseam.kanokeine.chatgpt.site/?demo=products&ui=react&case=05&from=github#import). Choose **Review rows**. For this fictional example, edit the stock count on line 4 to `7` and save. Both rows should pass, with IDs `0020` and `0021` intact.

[Run the browser checks and get the eight files](https://rowseam.kanokeine.chatgpt.site/csv-import-test-files/?from=github). The set covers leading zeros, quoted commas, shuffled columns, duplicate IDs, a multiline field, missing values, an extra column and a missing closing quote. In the last two cases, rejection is the expected behavior. The ZIP includes the CSVs, field rules and expected results.

After cloning this repository, run the checks directly with Node.js.

```sh
node --test tests/cases.test.mjs
```

Each entry in [import-cases.json](fixtures/import-cases.json) pairs the source text with the expected IDs, passing row count and line-level issues, or the expected reason for stopping. To compare another importer, adapt `observe` in [cases.mjs](src/cases.mjs). The header is line 1.

## Try a duplicate edit in Vue 3

Paste [DuplicateSkus.vue](examples/DuplicateSkus.vue) into `App.vue` in the [Vue Playground](https://play.vuejs.org/). The example starts with the three parsed products in [fixture 04](fixtures/import-cases.json). A source line is stable within this file, so it makes a useful `:key`. The editable SKU can repeat or change. A computed count per SKU updates both members of each pair.

| Plate SKU on line 3 | Ready | Warning lines |
| --- | --- | --- |
| `00072` | 1 of 3 | 2 and 3 |
| `00073` | 3 of 3 | None |
| `00128` after reversing the list | 1 of 3 | 3 and 4 |

Clear the plate code and only line 3 should say **Required**. Try `72` and all three should pass. This exercise treats IDs as text. Use the [same three products in the browser importer](https://rowseam.kanokeine.chatgpt.site/?from=github&demo=products&case=04&ui=vue#import) to compare the warnings. Run `node --test tests/sku-edits.test.mjs` for the checker's expected results, independently of Vue.

## Keep an empty stock count in React

Use [StockReview.jsx](examples/StockReview.jsx) as `App.jsx` in a React 18+ starter, or [open the same three products in the free React importer](https://rowseam.kanokeine.chatgpt.site/?from=github&demo=products&case=06&ui=react#import) and choose **Review rows**. The small component starts with the parsed rows from [case 06](fixtures/import-cases.json). It only checks product names and stock.

| Try this edit | Ready | Reason |
| --- | --- | --- |
| Load the example | 1 of 3 | The glass has a recorded count of `0`. The pitcher count and the product name on line 4 are missing. |
| Enter `0` on line 3 | 2 of 3 | Line 4 still needs a product name. |
| Name line 4 `Carafe` | 3 of 3 | Both required fields now have values. |
| Clear line 3 stock again | 2 of 3 | The missing count needs a decision. |

`Number('')` gives `0`. Keep the input text in state, trim a copy and check for a blank before testing the integer syntax. Here the integer rule accepts a sign. Apply any minimum or maximum separately. The counts above use fictional records. Check actual stock before filling a blank.

Run `node --test tests/stock-edits.test.mjs` to verify these expectations against the CSV checker without installing React.

## Reproduce a small import failure

A supplier exports five products. Two rows share an SKU. A third contains half a unit of stock. A plain column-count check will accept all five rows.

```sh
git clone https://github.com/KanoKeine/rowseam-csv-check.git
cd rowseam-csv-check
node check.mjs check fixtures/fields.json fixtures/needs-review.csv
```

The check intentionally exits with code 1.

```text
2 passed · 3 need attention · 3 issues
3 · SKU · Also on line 4. Check which value should change.
4 · SKU · Also on line 3. Check which value should change.
5 · Stock · Use a whole number.
```

Both copies of the SKU are flagged so you can decide which row to edit. Compare [the source](fixtures/needs-review.csv) with [the confirmed corrections](fixtures/corrected.csv), then run the check again.

```sh
node check.mjs check fixtures/fields.json fixtures/corrected.csv
```

The result is `5 passed · 0 need attention · 0 issues`. All fixture records are synthetic.

You can also [download the two CSVs and field rules from the walkthrough](https://rowseam.kanokeine.chatgpt.site/guides/send-csv-template/?from=github). The browser checker can open those same rows in either Vue 3 or React for editing.

## Give a client a blank CSV and a way to check it

```sh
node check.mjs build fixtures/fields.json client-files
```

Use a new directory for each build. The command refuses to overwrite an existing one.

| File | How to use it |
| --- | --- |
| `template.csv` | Make a copy. Preserve every heading and import IDs as text to keep leading zeros. |
| `README.txt` | Read the instructions and rules for each column. |
| `check.html` | Open the local file in a desktop browser, select a filled CSV and download a list of issues. |

Review the headings before sharing the three files. The checker contains the public headings and rules. It excludes aliases, internal field keys and source records. It does not need a server, upload the CSV or send telemetry. A link back to the template builder opens only when clicked. The client returns the corrected CSV through your agreed channel.

You can use these generated files with your clients. If an organization blocks HTML attachments, send just the CSV and instructions, and run the check locally when the file comes back.

## Use your own columns

Start with [fields.json](fixtures/fields.json) or [design a field list in the browser](https://rowseam.kanokeine.chatgpt.site/csv-template-generator/?from=github). A minimal example follows.

```json
[
  { "label": "Member ID", "type": "text", "required": true, "unique": true },
  { "label": "Joined", "type": "date", "required": true },
  { "label": "Email", "type": "email" }
]
```

- Use a JSON array with 1–64 distinct headings. Use a single line per label, up to 128 UTF-16 code units. Avoid formula-like prefixes and names differing only in punctuation, spacing or case.
- Available types are `text` (default), `integer`, `number`, `date` and `email`. Use a period for decimals and a real `YYYY-MM-DD` calendar day for dates. Email checks cover basic syntax only.
- Both `required` and `unique` default to false. Uniqueness is per column within this file. It skips blank values and compares trimmed, Unicode-normalized, lowercased text. `007` and `7` remain distinct.
- Every heading, even for an optional value, must appear exactly once. Order can change. Surrounding whitespace and case do not affect matches. Extra columns fail the check. Optional `key` and `aliases` from a Rowseam configuration do not change header matching.
- The checker reads a comma-separated UTF-8 file, with or without a BOM, up to 2 MiB, 5,000 records and 64 columns. Each cell can contain up to 32,768 UTF-16 code units. Quote commas and line breaks with double quotes, and double a literal quote inside a quoted value. Empty physical lines outside quotes are skipped.
- Line numbers are counted from 1 in the original text, including the headings. A record with an embedded newline is identified by its opening line.

## Automate a local check

```sh
node check.mjs check fixtures/fields.json fixtures/needs-review.csv --json
node check.mjs check fixtures/fields.json fixtures/corrected.csv --zh
node --test tests/check.test.mjs
```

The CLI exits with `0` for success, `1` for row issues or `2` for malformed input, schema errors or setup problems. `--json` returns totals and up to 1,000 issues, each with a line, column, rule and message. Totals include all issues. The text view lists up to 40. Pass `--zh` to either command for Chinese messages and instructions. This leaves your column names alone.

For existing JavaScript projects, the checker is a standalone ES module.

```js
import { readFileSync } from 'node:fs'
import { decode, inspectCSV } from './src/check.mjs'

const fields = JSON.parse(readFileSync('fixtures/fields.json', 'utf8'))
const csv = decode(readFileSync('fixtures/needs-review.csv'))
const result = inspectCSV(fields, csv)
console.log(result.invalid, result.issues.map(issue => issue.line))
// 3 [ 3, 4, 5 ]
```

Malformed files throw an error. Validate your own business rules again before saving records. Do not paste real customer files or private headings into public issues.

## Test what happens after one row changes

[Run a second five-row example in React](https://rowseam.kanokeine.chatgpt.site/?demo=products&ui=react&from=github#import) or [try Vue 3](https://rowseam.kanokeine.chatgpt.site/?demo=products&ui=vue&from=github#import). This supplier calls its ID column `Item code`. Choose **Review rows**, then check the counts after each edit.

| Action | Ready | Lines to review |
| --- | ---: | --- |
| Load the sample | 2 | 3 and 4 share `00072`. Line 5 contains `7.5` units. |
| Change only the plate on line 4 to `00073` | 4 | Just line 5. Both duplicate warnings should clear. |
| Set the napkin count on line 5 to `7` | 5 | None. The plate ID should retain all three leading zeros. |

Use these confirmed corrections only for the fictional example. In a real file, verify the values before editing. Try `00128` for the plate and both lines 4 and 6 should be flagged instead. The [two regression tests](tests/inventory.test.mjs) check both outcomes. Adapt the `review` function to compare another importer.

```sh
node --test tests/inventory.test.mjs
```

## Related tools

[Try interactive column mapping and row editing](https://rowseam.kanokeine.chatgpt.site/?from=github&demo=file#import). This repository provides the free checker. The editable Vue 3 and React importer components are a separate US$29 source kit.
