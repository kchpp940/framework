import assert from "node:assert";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
// eslint-disable-next-line import/no-named-as-default-member
import Excel from "exceljs";

type SheetData = any[] & { columns: string[] };

function extract(sheet: any, {range, headers}: {range?: string; headers?: boolean} = {}): SheetData {
  const {columnCount, rowCount} = sheet;
  if (columnCount === 0 || rowCount === 0) {
    const output: SheetData = [] as any;
    output.columns = ["#"];
    return output;
  }
  let [[c0, r0], [c1, r1]] = parseRange(range, {columnCount, rowCount});
  c0 = Math.max(c0, 0);
  r0 = Math.max(r0, 0);
  c1 = Math.min(c1, columnCount - 1);
  r1 = Math.min(r1, rowCount - 1);
  if (c0 > c1 || r0 > r1) {
    const output: SheetData = [] as any;
    output.columns = ["#"];
    return output;
  }
  const headerRow = headers ? sheet._rows[r0++] : null;
  let names: any = new Set(["#"]);
  for (let n = c0; n <= c1; n++) {
    const value = headerRow ? valueOf(headerRow.findCell(n + 1)) : null;
    let name = (value && value + "") || toColumn(n);
    while (names.has(name)) name += "_";
    names.add(name);
  }
  names = new Array(c0).concat(Array.from(names));

  const output: SheetData = new Array(r1 - r0 + 1) as any;
  for (let r = r0; r <= r1; r++) {
    const row = (output[r - r0] = Object.create(null, {"#": {value: r + 1}}));
    const _row = sheet.getRow(r + 1);
    if (_row && _row.hasValues)
      for (let c = c0; c <= c1; c++) {
        const value = valueOf(_row.findCell(c + 1));
        if (value != null) row[names[c + 1]] = value;
      }
  }

  output.columns = (names as any[]).filter(() => true);
  return output;
}

function valueOf(cell) {
  if (!cell) return;
  const {value} = cell;
  if (value == null) return value;
  if (value instanceof Date) {
    const ms = value.getTime();
    if (Number.isNaN(ms)) return NaN;
    return value;
  }
  if (typeof value === "object") {
    if (value.formula || value.sharedFormula) {
      if (value.result && value.result.error) return NaN;
      if (value.result == null) return null;
      return value.result;
    }
    if (value.richText) {
      return richText(value);
    }
    if (value.text) {
      let {text} = value;
      if (text.richText) text = richText(text);
      return value.hyperlink && value.hyperlink !== text ? `${value.hyperlink} ${text}` : text;
    }
    // eslint-disable-next-line import/no-named-as-default-member
    if (Excel.ValueType && value.type === Excel.ValueType.Date) {
      const ms = value.result?.getTime?.();
      if (Number.isNaN(ms)) return NaN;
      return value.result;
    }
  }
  return value;
}

function richText(value) {
  return value.richText.map((d) => d.text).join("");
}

function parseRange(specifier = ":", {columnCount, rowCount}) {
  specifier = `${specifier}`;
  if (!specifier.match(/^[A-Z]*\d*:[A-Z]*\d*$/)) throw new Error("Malformed range specifier");
  const [[c0 = 0, r0 = 0], [c1 = columnCount - 1, r1 = rowCount - 1]] = specifier.split(":").map(fromCellReference);
  return [
    [c0, r0],
    [c1, r1]
  ];
}

function toColumn(c) {
  let sc = "";
  c++;
  do {
    sc = String.fromCharCode(64 + (c % 26 || 26)) + sc;
  } while ((c = Math.floor((c - 1) / 26)));
  return sc;
}

function fromCellReference(s) {
  const [, sc, sr] = s.match(/^([A-Z]*)(\d*)$/);
  let c = 0;
  if (sc) for (let i = 0; i < sc.length; i++) c += Math.pow(26, sc.length - i - 1) * (sc.charCodeAt(i) - 64);
  return [c ? c - 1 : undefined, sr ? +sr - 1 : undefined];
}

class TestWorkbook {
  workbook: Excel.Workbook;
  sheetNames: string[];

  constructor(workbook: Excel.Workbook) {
    this.workbook = workbook;
    this.sheetNames = workbook.worksheets.map((s) => s.name);
  }

  static async load(buffer: ArrayBuffer): Promise<TestWorkbook> {
    // eslint-disable-next-line import/no-named-as-default-member
    const workbook = new Excel.Workbook();
    await workbook.xlsx.load(buffer);
    return new TestWorkbook(workbook);
  }

  sheet(name?: string | number, options?: { range?: string; headers?: boolean }) {
    if (name == null) {
      if (this.sheetNames.length === 0) throw new Error("No sheets found in workbook");
      name = 0;
    }
    const sname =
      typeof name === "number" ? this.sheetNames[name] : this.sheetNames.includes((name = `${name}`)) ? name : null;
    if (sname == null) throw new Error(`Sheet not found: ${name}`);
    const sheet = this.workbook.getWorksheet(sname);
    return extract(sheet, options);
  }
}

describe("XLSX Workbook", () => {
  let workbook: TestWorkbook;
  let buffer: ArrayBuffer;

  before(async () => {
    const filePath = resolve(process.cwd(), "test/client/stdlib/test-multi-sheet.xlsx");
    buffer = readFileSync(filePath).buffer as ArrayBuffer;
    workbook = await TestWorkbook.load(buffer);
  });

  describe("Workbook", () => {
    it("should load workbook and expose sheetNames", () => {
      assert.ok(workbook);
      assert.deepStrictEqual(workbook.sheetNames, [
        "First Sheet",
        "Dates",
        "Formulas",
        "Empty Sheet",
        "More Formulas",
        "Rich Text"
      ]);
    });
  });

  describe("sheet() method", () => {
    it("should read first sheet by default (no argument)", () => {
      const data = workbook.sheet();
      assert.ok(Array.isArray(data));
      assert.ok(data.columns);
    });

    it("should read sheet by name", () => {
      const data = workbook.sheet("First Sheet");
      assert.ok(Array.isArray(data));
      assert.strictEqual(data.length, 4);
    });

    it("should read sheet by index", () => {
      const data1 = workbook.sheet(0);
      const data2 = workbook.sheet("First Sheet");
      assert.deepStrictEqual(data1.columns, data2.columns);
    });

    it("should throw error for missing sheet", () => {
      assert.throws(() => workbook.sheet("NonExistentSheet"), /Sheet not found/);
    });

    it("should throw error for out of range index", () => {
      assert.throws(() => workbook.sheet(100), /Sheet not found/);
    });
  });

  describe("Sheet data extraction", () => {
    it("should extract basic data with headers option", () => {
      const data = workbook.sheet("First Sheet", { headers: true });
      assert.strictEqual(data.length, 3);
      assert.strictEqual(data[0].Name, "Alice");
      assert.strictEqual(data[0].Age, 30);
      assert.strictEqual(data[0].Active, true);
      assert.strictEqual(data[1].Name, "Bob");
      assert.strictEqual(data[1].Age, 25);
      assert.strictEqual(data[1].Active, false);
    });

    it("should expose row number as # property", () => {
      const data = workbook.sheet("First Sheet", { headers: true });
      assert.strictEqual(data[0]["#"], 2);
      assert.strictEqual(data[1]["#"], 3);
      assert.strictEqual(data[2]["#"], 4);
    });

    it("should extract columns information", () => {
      const data = workbook.sheet("First Sheet", { headers: true });
      assert.deepStrictEqual(data.columns, ["#", "Name", "Age", "Active"]);
    });
  });

  describe("Date columns", () => {
    it("should read dates as Date objects", () => {
      const data = workbook.sheet("Dates", { headers: true });
      assert.strictEqual(data.length, 3);
      
      data.forEach((row) => {
        assert.ok(row.Date instanceof Date, "Date column should be Date object");
        assert.ok(row.Timestamp instanceof Date, "Timestamp column should be Date object");
        assert.ok(!Number.isNaN(row.Date.getTime()), "Date should be valid");
        assert.ok(!Number.isNaN(row.Timestamp.getTime()), "Timestamp should be valid");
      });
    });
  });

  describe("Formula results", () => {
    it("should read formula results", () => {
      const data = workbook.sheet("Formulas", { headers: true });
      assert.strictEqual(data.length, 3);
      
      assert.strictEqual(data[0].Sum, 30);
      assert.strictEqual(data[0].Product, 200);
      assert.strictEqual(data[1].Sum, 8);
      assert.strictEqual(data[1].Product, 15);
      assert.strictEqual(data[2].Sum, 15);
      assert.strictEqual(data[2].Product, 56);
    });

    it("should return NaN for formula errors", () => {
      const data = workbook.sheet("Formulas", { headers: true });
      
      assert.ok(Number.isNaN(data[0].Error), "DIV/0 error should be NaN");
      assert.ok(Number.isNaN(data[1].Error), "NUM error should be NaN");
      assert.ok(Number.isNaN(data[2].Error), "N/A error should be NaN");
    });
  });

  describe("Empty sheet", () => {
    it("should return empty array for empty sheet", () => {
      const data = workbook.sheet("Empty Sheet");
      assert.ok(Array.isArray(data));
      assert.strictEqual(data.length, 0);
      assert.ok(Array.isArray(data.columns));
      assert.deepStrictEqual(data.columns, ["#"]);
    });
  });

  describe("Rich text and hyperlinks", () => {
    it("should extract rich text as plain string", () => {
      const data = workbook.sheet("Rich Text");
      assert.strictEqual(data[0].A, "Hello World");
    });

    it("should extract hyperlink with text", () => {
      const data = workbook.sheet("Rich Text");
      assert.strictEqual(data[1].A, "https://example.com Link to example");
    });
  });

  describe("Range option", () => {
    it("should support custom range", () => {
      const data = workbook.sheet("First Sheet", { range: "A1:B3" });
      assert.strictEqual(data.length, 3);
      assert.ok(data.columns.includes("A"));
      assert.ok(data.columns.includes("B"));
      assert.ok(!data.columns.includes("C"));
    });
  });
});
