import assert from "node:assert";
import {readFileSync} from "node:fs";
import {join, dirname} from "node:path";
import {fileURLToPath} from "node:url";
import {AbstractFile} from "../../../src/client/stdlib/fileAttachment.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

class TestFile extends AbstractFile {
  constructor(name, content, mimeType = "text/csv") {
    super(name, mimeType, Date.now(), content.length);
    this._content = content;
  }
  async url() {
    return `file:///test/${this.name}`;
  }
  async text() {
    return this._content;
  }
}

function loadFixture(filename) {
  const path = join(__dirname, "..", "..", "fixtures", filename);
  return readFileSync(path, "utf-8");
}

describe("FileAttachment.csv({typed: true}) integration", () => {
  describe("type inference with thousand separators", () => {
    let data: any[];

    before(async () => {
      const csvContent = loadFixture("type-inference.csv");
      const file = new TestFile("type-inference.csv", csvContent);
      data = await file.csv({typed: true});
    });

    it("parses simple integers", () => {
      const row = data.find((d: any) => d.name === "simple");
      assert.strictEqual(typeof row.value, "number");
      assert.strictEqual(row.value, 42);
    });

    it("parses simple decimals", () => {
      const row = data.find((d: any) => d.name === "decimal");
      assert.strictEqual(typeof row.value, "number");
      assert.strictEqual(row.value, 3.14);
    });

    it("parses negative numbers", () => {
      const row = data.find((d: any) => d.name === "negative");
      assert.strictEqual(typeof row.value, "number");
      assert.strictEqual(row.value, -100);
    });

    it("parses valid thousand-separated integers", () => {
      const row = data.find((d: any) => d.name === "thousand");
      assert.strictEqual(typeof row.value, "number");
      assert.strictEqual(row.value, 1000);
    });

    it("parses valid thousand-separated decimals", () => {
      const row = data.find((d: any) => d.name === "thousand_decimal");
      assert.strictEqual(typeof row.value, "number");
      assert.strictEqual(row.value, 1234.56);
    });

    it("parses negative thousand-separated numbers", () => {
      const row = data.find((d: any) => d.name === "negative_thousand");
      assert.strictEqual(typeof row.value, "number");
      assert.strictEqual(row.value, -2345.67);
    });

    it("preserves invalid comma formats as strings", () => {
      const row1 = data.find((d: any) => d.name === "invalid_comma");
      assert.strictEqual(typeof row1.value, "string");
      assert.strictEqual(row1.value, "1,2");

      const row2 = data.find((d: any) => d.name === "invalid_comma2");
      assert.strictEqual(typeof row2.value, "string");
      assert.strictEqual(row2.value, "12,3");
    });

    it("handles empty values as null", () => {
      const row = data.find((d: any) => d.name === "empty");
      assert.strictEqual(row.value, null);
    });

    it("handles null-like strings as null", () => {
      const row = data.find((d: any) => d.name === "null_like");
      assert.strictEqual(row.value, null);
    });

    it("parses booleans", () => {
      const rowTrue = data.find((d: any) => d.name === "boolean_true");
      assert.strictEqual(rowTrue.value, true);

      const rowFalse = data.find((d: any) => d.name === "boolean_false");
      assert.strictEqual(rowFalse.value, false);
    });

    it("parses dates", () => {
      const row = data.find((d: any) => d.name === "date");
      assert.strictEqual(row.value instanceof Date, true);
      assert.strictEqual(row.value.toISOString().startsWith("2024-01-15"), true);
    });
  });

  describe("sales data: sorting, aggregation, and Plot visualization", () => {
    let data: any[];

    before(async () => {
      const csvContent = loadFixture("sales-data.csv");
      const file = new TestFile("sales-data.csv", csvContent);
      data = await file.csv({typed: true});
    });

    it("loads 5 rows with columns property", () => {
      assert.strictEqual(data.length, 5);
      assert.ok(Array.isArray((data as any).columns));
      assert.deepStrictEqual((data as any).columns, [
        "Date",
        "Revenue",
        "Units",
        "Region",
        "Code",
        "Active",
        "Empty"
      ]);
    });

    it("correctly infers types for all columns", () => {
      assert.strictEqual(data[0].Date instanceof Date, true);
      assert.strictEqual(typeof data[0].Revenue, "number");
      assert.strictEqual(typeof data[0].Units, "number");
      assert.strictEqual(typeof data[0].Region, "string");
      assert.strictEqual(typeof data[0].Code, "number");
      assert.strictEqual(typeof data[0].Active, "boolean");
    });

    it("preserves invalid comma formats in Code column as strings", () => {
      const row = data.find((d: any) => d.Region === "South");
      assert.strictEqual(typeof row.Code, "string");
      assert.strictEqual(row.Code, "1,2");
    });

    it("supports numeric sorting by Revenue (table sorting use case)", () => {
      const sorted = [...data].sort((a: any, b: any) => a.Revenue - b.Revenue);

      assert.strictEqual(sorted[0].Region, "Central");
      assert.strictEqual(sorted[0].Revenue, -1234.5);

      assert.strictEqual(sorted[1].Region, "East");
      assert.strictEqual(sorted[1].Revenue, 999.99);

      assert.strictEqual(sorted[sorted.length - 1].Region, "West");
      assert.strictEqual(sorted[sorted.length - 1].Revenue, 3456.78);
    });

    it("supports numeric sorting by Units", () => {
      const sorted = [...data].sort((a: any, b: any) => b.Units - a.Units);

      assert.strictEqual(sorted[0].Region, "West");
      assert.strictEqual(sorted[0].Units, 3000);

      assert.strictEqual(sorted[sorted.length - 1].Region, "Central");
      assert.strictEqual(sorted[sorted.length - 1].Units, -50);
    });

    it("supports numeric aggregation (sum, avg, min, max)", () => {
      const totalRevenue = data.reduce((sum: number, d: any) => sum + d.Revenue, 0);
      const totalUnits = data.reduce((sum: number, d: any) => sum + d.Units, 0);

      assert.strictEqual(Math.round(totalRevenue * 100) / 100, 6802.5);
      assert.strictEqual(totalUnits, 4300);

      const revenues = data.map((d: any) => d.Revenue);
      const minRevenue = Math.min(...revenues);
      const maxRevenue = Math.max(...revenues);

      assert.strictEqual(minRevenue, -1234.5);
      assert.strictEqual(maxRevenue, 3456.78);
    });

    it("produces data compatible with Plot chart inputs", () => {
      const regions = data.map((d: any) => d.Region);
      const revenues = data.map((d: any) => d.Revenue);
      const units = data.map((d: any) => d.Units);

      assert.deepStrictEqual(regions, ["North", "South", "East", "West", "Central"]);
      assert.strictEqual(revenues.every((v: any) => typeof v === "number" || v === null), true);
      assert.strictEqual(units.every((v: any) => typeof v === "number" || v === null), true);

      const plotReady = data.map((d: any) => ({
        x: d.Region,
        y: d.Revenue,
        label: `${d.Region}: $${d.Revenue.toLocaleString()}`
      }));

      assert.strictEqual(plotReady.length, 5);
      assert.strictEqual(typeof plotReady[0].y, "number");
      assert.strictEqual(plotReady[0].x, "North");
    });

    it("handles mixed numeric and string Code column correctly", () => {
      const codes = data.map((d: any) => ({code: d.Code, type: typeof d.Code}));

      assert.strictEqual(codes[0].type, "number");
      assert.strictEqual(codes[1].type, "string");
      assert.strictEqual(codes[2].type, "number");
      assert.strictEqual(codes[3].type, "string");
      assert.strictEqual(codes[4].type, "number");

      assert.strictEqual(codes[0].code, 100);
      assert.strictEqual(codes[1].code, "1,2");
      assert.strictEqual(codes[2].code, 1001);
      assert.strictEqual(codes[3].code, "AB12");
      assert.strictEqual(codes[4].code, 999);
    });

    it("handles empty and N/A values in Empty column", () => {
      const emptyValues = data.map((d: any) => d.Empty);

      assert.strictEqual(emptyValues[0], null);
      assert.strictEqual(emptyValues[1], null);
      assert.strictEqual(emptyValues[2], null);
      assert.strictEqual(emptyValues[3], null);
      assert.strictEqual(emptyValues[4], null);
    });
  });

  describe("backward compatibility with d3.autoType behavior", () => {
    it("matches d3.autoType for standard numeric formats", async () => {
      const csvContent = `value
42
3.14
-100
`;
      const file = new TestFile("test.csv", csvContent);
      const data = await file.csv({typed: true});

      assert.strictEqual(data[0].value, 42);
      assert.strictEqual(data[1].value, 3.14);
      assert.strictEqual(data[2].value, -100);
    });

    it("matches d3.autoType for boolean values", async () => {
      const csvContent = `value
true
false
TRUE
FALSE
`;
      const file = new TestFile("test.csv", csvContent);
      const data = await file.csv({typed: true});

      assert.strictEqual(data[0].value, true);
      assert.strictEqual(data[1].value, false);
      assert.strictEqual(data[2].value, true);
      assert.strictEqual(data[3].value, false);
    });

    it("matches d3.autoType for ISO dates", async () => {
      const csvContent = `date
2024-01-15
2024-01-15T10:30:00
`;
      const file = new TestFile("test.csv", csvContent);
      const data = await file.csv({typed: true});

      assert.strictEqual(data[0].date instanceof Date, true);
      assert.strictEqual(data[1].date instanceof Date, true);
    });

    it("matches d3.autoType for null-like values", async () => {
      const csvContent = `value

null
NaN
N/A
`;
      const file = new TestFile("test.csv", csvContent);
      const data = await file.csv({typed: true});

      assert.strictEqual(data[0].value, null);
      assert.strictEqual(data[1].value, null);
      assert.strictEqual(data[2].value, null);
      assert.strictEqual(data[3].value, null);
    });

    it("handles quoted values the same way", async () => {
      const csvContent = `value
"1,000"
"123.45"
"hello"
`;
      const file = new TestFile("test.csv", csvContent);
      const data = await file.csv({typed: true});

      assert.strictEqual(data[0].value, 1000);
      assert.strictEqual(data[1].value, 123.45);
      assert.strictEqual(data[2].value, "hello");
    });

    it("works with array mode (parseRows)", async () => {
      const csvContent = `a,b
1,2
"1,000",3.14
`;
      const file = new TestFile("test.csv", csvContent);
      const data = await file.csv({array: true, typed: true});

      assert.strictEqual(Array.isArray(data), true);
      assert.strictEqual(Array.isArray(data[0]), true);
      assert.strictEqual(data[1][0], 1);
      assert.strictEqual(data[1][1], 2);
      assert.strictEqual(data[2][0], 1000);
      assert.strictEqual(data[2][1], 3.14);
    });
  });
});
