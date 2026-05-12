# Microsoft Excel (XLSX)

[`FileAttachment`](../files) supports the [Microsoft Excel Open XML format](https://en.wikipedia.org/wiki/Office_Open_XML) via the `file.xlsx` method. This is implemented using the MIT-licensed [ExcelJS](https://github.com/exceljs/exceljs) library.

```js echo
const workbook = FileAttachment("laser-report.xlsx").xlsx();
```

This returns a [promise](../reactivity#promises) to a `Workbook` instance.

```js echo
workbook
```

The workbook’s sheet names are exposed as `workbook.sheetNames`.

```js echo
workbook.sheetNames
```

## Loading Sheets

To load a sheet, call `workbook.sheet`. You can:

- **Load the first sheet by default**: Call `workbook.sheet()` with no arguments
- **Load by name**: Pass a sheet name string
- **Load by index**: Pass a zero-based index number

```js echo
const firstSheet = workbook.sheet();
const specificSheet = workbook.sheet("Laser Report 2020");
const secondSheet = workbook.sheet(1);
```

You can also pass a **range** option to indicate which part of the sheet to materialize, such as `A:J` for columns A through J (inclusive) or `B4:K123` for column B, row 4 through column K, row 123. The **headers** option indicates whether to treat the first row of the given range as column names. If the **headers** option is false, the default, the returned object properties will reflect the column letters.

```js echo
const reports = workbook.sheet("Laser Report 2020", {range: "A:J", headers: true});
```

This returns an array of objects.

```js echo
reports
```

Each object represents a row, and each object property represents a cell value. Values may be represented as numbers, strings, booleans, Date objects, or [other values](https://github.com/exceljs/exceljs/blob/master/README.md#value-types). Row numbers are also exposed as a non-enumerable `#` property to assist with recognition and range specification.

We can display these objects using [`Inputs.table`](../inputs/table):

```js echo
Inputs.table(reports)
```

Or as a scatterplot using [`Plot.dot`](https://observablehq.com/plot/marks/dot):

```js echo
Plot.plot({
  y: {
    label: "Altitude (feet, thousands)",
    domain: [0, 100],
    transform: (y) => y / 1000,
    grid: true,
    clamp: true
  },
  marks: [
    Plot.ruleY([0]),
    Plot.dot(reports, {x: "Incident Date", y: "Altitude", r: 1, stroke: "Incident Time", tip: true})
  ]
})
```

## Special Cases

### Empty Sheets

If a sheet contains no data, `workbook.sheet()` returns an empty array with a `columns` property containing only `["#"]`:

```js run=false
const emptyData = workbook.sheet("Empty Sheet");
console.log(emptyData.length); // 0
console.log(emptyData.columns); // ["#"]
```

### Dates

Date columns are automatically converted to JavaScript `Date` objects. Dates are interpreted as UTC:

```js run=false
const dataWithDates = workbook.sheet("SheetWithDates", {headers: true});
console.log(dataWithDates[0].Date instanceof Date); // true
```

### Formulas

Formula results are included, but formula definitions are ignored. Formula errors (like `#DIV/0!`, `#NUM!`, or `#N/A`) are represented as `NaN`:

```js run=false
const data = workbook.sheet("SheetWithFormulas", {headers: true});
console.log(data[0].Sum); // 30 (calculated result)
console.log(Number.isNaN(data[0].ErrorCell)); // true (for formula errors)
```

### Rich Text and Hyperlinks

Rich text is returned as plain strings with formatting removed. Hyperlinks are returned as strings, with a space between URL and text if they differ:

```js run=false
// For a cell with text "Click Here" linking to https://example.com
console.log(data[0].LinkCell); // "https://example.com Click Here"
```

Some additional details: empty rows are kept, but empty cells are skipped (row objects will lack properties for missing values).

If you’d prefer to use [ExcelJS](https://github.com/exceljs/exceljs) directly, you can import it like so:

```js run=false
import Excel from "npm:exceljs";
```
