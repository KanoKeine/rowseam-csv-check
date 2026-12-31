# Rowseam CSV 检查工具

用一份字段清单在本地检查 CSV，找出有问题的原始行号。还可以给客户生成空白表格、填写说明和离线检查页。运行命令需要 Node.js 20 或更高版本，无需安装依赖。

[在浏览器试用库存示例](https://rowseam.kanokeine.chatgpt.site/zh/csv-template-generator/?from=github#try-csv) · [直接检查已有的 CSV](https://rowseam.kanokeine.chatgpt.site/zh/csv-validator/?from=github) · [English](README.md)

**[下载离线练习包 · 26 KB](https://github.com/KanoKeine/rowseam-csv-check/releases/download/v1.0.0/Rowseam-CSV-Check-1.0.0.zip)**。解压后打开 `zh/check.html`，先选同目录下的 `needs-review.csv`，再选 `corrected.csv`。无需安装，所有商品均为虚构示例。

[React 示例 · 空白与零](examples/StockReview.jsx) · [Vue 3 示例 · 重复货号](examples/DuplicateSkus.vue)

## 用八份 CSV 测试导入器

**只有两条记录，为什么库存错在第 4 行？** [第 05 份 CSV](https://rowseam.kanokeine.chatgpt.site/zh/csv-import-test-files/?from=github#case-05) 的第一个品名占了两行。第二条记录从第 4 行开始，库存填了 `7.5`，这张库存表要求按整件计数。

[![浏览器实测一行可用，另一行的 Stock 错误指向原文件第 4 行](screens/case-05-zh.jpg)](https://rowseam.kanokeine.chatgpt.site/zh/csv-import-test-files/?from=github#case-05)

在 [Vue 3](https://rowseam.kanokeine.chatgpt.site/zh/?demo=products&ui=vue&case=05&from=github#import) 或 [React](https://rowseam.kanokeine.chatgpt.site/zh/?demo=products&ui=react&case=05&from=github#import) 中打开同一份示例，点「核对数据」。假设这份虚构库存实际有 7 件餐巾，把第 4 行的库存改成 `7` 并保存。两条记录都应通过，编号应保留为 `0020` 和 `0021`。

[在浏览器中跑检查，下载八个原始文件](https://rowseam.kanokeine.chatgpt.site/zh/csv-import-test-files/?from=github)。包含前导零、引号内逗号、列顺序变化、重复编号、跨行单元格、必填项空缺、额外列和引号未闭合。最后两个文件应该被拒绝。ZIP 里另附字段规则和预期结果。

也可以克隆仓库，直接执行下面的测试，无需安装依赖。

```sh
node --test tests/cases.test.mjs
```

[import-cases.json](fixtures/import-cases.json) 存放每份 CSV 的原文和预期结果。正常文件可核对编号、可用行数和具体问题，格式出错的文件可核对停止原因。要测自己的导入器，把 [cases.mjs](src/cases.mjs) 中的 `observe` 换成对你项目的调用。表头算第 1 行。

## 在 Vue 3 里修改重复货号

把 [DuplicateSkus.vue](examples/DuplicateSkus.vue) 粘贴到 [Vue 演练场](https://play.vuejs.org/) 的 `App.vue`。示例用的是[第 4 份 CSV](fixtures/import-cases.json) 解析出的三件商品。货号既会重复，也能修改。同一份文件的记录起始行号保持不变，适合用作 `:key`。用计算属性统计每个货号出现的次数，重复的两行会一起更新。

| 第 3 行的餐盘货号 | 通过数 | 警告所在的文件行 |
| --- | --- | --- |
| `00072` | 1 / 3 | 2 和 3 |
| `00073` | 3 / 3 | 无 |
| 先倒序再填 `00128` | 1 / 3 | 3 和 4 |

清空餐盘货号，只有第 3 行提示必填。改填 `72` 就全部通过，因为编号按文本比较。可以在[在线导入器](https://rowseam.kanokeine.chatgpt.site/zh/?from=github&demo=products&case=04&ui=vue#import)用相同三件商品核对。执行 `node --test tests/sku-edits.test.mjs` 可单独核对检查器预期结果，不需要安装 Vue。

## 用 React 区分空白库存和零库存

在 React 18 或更新版本的示例项目中用 [StockReview.jsx](examples/StockReview.jsx) 替换 `App.jsx`，也可以[用免费 React 导入器打开同一份样例](https://rowseam.kanokeine.chatgpt.site/zh/?from=github&demo=products&case=06&ui=react#import)，点「核对数据」。小组件从[第 6 份 CSV](fixtures/import-cases.json) 解析后的三行开始，只检查品名和库存。

| 操作 | 通过数 | 原因 |
| --- | --- | --- |
| 打开示例 | 1 / 3 | 玻璃杯已清点，库存为 `0`。第 3 行没填库存，第 4 行缺少品名。 |
| 把第 3 行库存改为 `0` | 2 / 3 | 只剩第 4 行缺少品名。 |
| 给第 4 行填上 `Carafe` | 3 / 3 | 两处缺失都已补齐。 |
| 再清空第 3 行库存 | 2 / 3 | 这行需要重新核对。 |

`Number('')` 会得到 `0`。在组件状态里保留输入原文，另取一份去掉首尾空白，先检查必填，再判断是不是整数。示例允许整数带正负号，需要限制库存范围时请另加规则。以上商品均为虚构示例，真实库存必须先核实再填。

执行 `node --test tests/stock-edits.test.mjs` 可单独验证 CSV 检查器的预期结果，无需安装 React。

## 复现一张能打开但有问题的库存表

示例有五件商品，其中两行商品编码相同，另有一行库存是半件。只看列数发现不了这些问题。以下示例均为虚构数据。

```sh
git clone https://github.com/KanoKeine/rowseam-csv-check.git
cd rowseam-csv-check
node check.mjs check fixtures/fields.json fixtures/needs-review.csv --zh
```

第一次检查应返回退出码 1，并得到以下结果。

```text
2 行通过 · 3 行待修改 · 3 个问题
3 · SKU · 与第 4 行重复，核实后修改。
4 · SKU · 与第 3 行重复，核实后修改。
5 · Stock · 请填写整数。
```

工具把重复的两条记录同时标出来。核实后再决定应该改哪条。对照[问题文件](fixtures/needs-review.csv)和[修正文件](fixtures/corrected.csv)，运行下面的命令，五行都将通过。

```sh
node check.mjs check fixtures/fields.json fixtures/corrected.csv --zh
```

也可以在[库存实操教程](https://rowseam.kanokeine.chatgpt.site/zh/guides/send-csv-template/?from=github)直接下载两份 CSV 和字段配置。在网页检查工具里选好规则后，可以把相同的几行数据带进 Vue 3 或 React 组件修改。

## 生成客户填写包

```sh
node check.mjs build fixtures/fields.json client-files --zh
```

请使用不存在的新目录，命令不会覆盖旧目录。生成后核对列名，把以下三个文件交给填写方。

| 文件 | 用法 |
| --- | --- |
| `template.csv` | 复制一份填写，保留全部表头。编号列按文本导入，避免丢掉开头的零。 |
| `README.txt` | 按逐列说明填写，另存为逗号分隔的 UTF-8 CSV。 |
| `check.html` | 在桌面浏览器打开，选择填好的文件，按原始行号修正，重新检查。 |

可以将生成的三个文件用于客户项目。离线页包含公开列名和规则，不包含原始数据行、开发用键名和别名。无需服务器，不会上传或自动提交文件，也不统计操作。只有点击制作模板的链接时才会访问网站。填完后请按约定的方式交回 CSV。如果对方无法接收 HTML 附件，可以只发空白表和说明，收回后再用命令行检查。

## 换成自己的列名

可以修改 [fields.json](fixtures/fields.json)，也可在[模板生成器](https://rowseam.kanokeine.chatgpt.site/zh/csv-template-generator/?from=github)配置后保存 JSON。

```json
[
  { "label": "会员编号", "type": "text", "required": true, "unique": true },
  { "label": "加入日期", "type": "date", "required": true },
  { "label": "联系邮箱", "type": "email" }
]
```

- 使用 1 至 64 列。每个表头单行，最多 128 个 UTF-16 代码单元。请避开公式前缀和仅大小写、空格或常见分隔符不同的名称。
- 可选类型有文本 `text`、整数 `integer`、数字 `number`、日期 `date`、邮箱 `email`。默认文本。日期为有效的 `YYYY-MM-DD`，小数用英文句点。邮箱仅检查基本格式。
- 必填 `required` 和不重复 `unique` 默认关闭。查重只比较本文件内同一列的非空值，忽略两端空白与大小写，进行 Unicode 归一化。`007` 和 `7` 仍是不同编号。
- 所有表头都要保留一次，不能多列。列顺序可调，列名忽略首尾空白和大小写。Rowseam 配置中可选的 `key` 与 `aliases` 不参与这里的列名匹配。
- 文件限逗号分隔的 UTF-8 CSV，支持 BOM，最多 2 MiB、5,000 条记录、64 列，每格最多 32,768 个 UTF-16 代码单元。含换行或逗号的值用双引号包裹，内部双引号写成两个。忽略引号外的空白行。
- 行号从 1 开始，包含表头和引号中的换行。跨行记录显示起始行号。

## 获取结构化结果

```sh
node check.mjs check fixtures/fields.json fixtures/needs-review.csv --json --zh
node --test tests/check.test.mjs
```

退出码 0 表示通过或生成成功，1 表示存在行问题，2 表示输入、配置或运行条件有误。`--json` 输出总数和最多 1,000 个问题的行号、列名、规则和建议。文字模式最多列出 40 个。去掉 `--zh` 即为英文提示。界面语言不会改动表头。

要在自己的 JavaScript 中调用，请参照[英文说明中的模块示例](README.md#automate-a-local-check)。入库前仍须在服务端校验业务规则。请勿将真实客户文件或私有字段发到公开的 Issue。

## 检查只改一行后，另一行的警告是否消失

[在 React 试用第二组商品](https://rowseam.kanokeine.chatgpt.site/zh/?demo=products&ui=react&from=github#import) 或 [在 Vue 3 试用](https://rowseam.kanokeine.chatgpt.site/zh/?demo=products&ui=vue&from=github#import)。这次供应商把编号列叫作 `Item code`。点击「核对数据」，分两次改动，逐步检查结果。

| 操作 | 可用行数 | 待核实行 |
| --- | ---: | --- |
| 载入示例 | 2 | 第 3、4 行的编号都是 `00072`，第 5 行库存是 `7.5`。 |
| 只把第 4 行盘子的编号改成 `00073` | 4 | 仅剩第 5 行。两条重复警告都应消失。 |
| 把第 5 行的餐巾库存改成 `7` | 5 | 无。导出 JSON 时编号应保留五位。 |

这里假设示例货主已经确认了更正值。处理真实数据时请先核实。若把盘子的编号改成 `00128`，第 4、6 行应同时提示重复。[两项回归测试](tests/inventory.test.mjs) 覆盖了这两种情况。要检查自己的导入器，可以替换测试里的 `review` 函数。

```sh
node --test tests/inventory.test.mjs
```

[匹配列名、直接修改问题行](https://rowseam.kanokeine.chatgpt.site/zh/?from=github&demo=file#import)

本仓库只提供免费的独立检查工具。Vue 3 和 React 两套可编辑导入组件由单独的 29 美元源码包提供。
