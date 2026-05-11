import assert from "node:assert";
import {autoType, parseNumber, autoTypeRows} from "../../../src/client/stdlib/typeCoercion.js";

describe("typeCoercion", () => {
  describe("parseNumber(value)", () => {
    it("returns null for null or empty values", () => {
      assert.strictEqual(parseNumber(null), null);
      assert.strictEqual(parseNumber(undefined), null);
      assert.strictEqual(parseNumber(""), null);
      assert.strictEqual(parseNumber("   "), null);
    });

    it("parses simple integers", () => {
      assert.strictEqual(parseNumber("0"), 0);
      assert.strictEqual(parseNumber("42"), 42);
      assert.strictEqual(parseNumber("1000000"), 1000000);
    });

    it("parses simple decimals", () => {
      assert.strictEqual(parseNumber("0.5"), 0.5);
      assert.strictEqual(parseNumber("123.45"), 123.45);
      assert.strictEqual(parseNumber("0.001"), 0.001);
    });

    it("parses negative numbers", () => {
      assert.strictEqual(parseNumber("-42"), -42);
      assert.strictEqual(parseNumber("-123.45"), -123.45);
      assert.strictEqual(parseNumber("-0.5"), -0.5);
    });

    it("parses positive numbers with explicit sign", () => {
      assert.strictEqual(parseNumber("+42"), 42);
      assert.strictEqual(parseNumber("+123.45"), 123.45);
    });

    it("parses valid thousand-separated integers", () => {
      assert.strictEqual(parseNumber("1,000"), 1000);
      assert.strictEqual(parseNumber("12,345"), 12345);
      assert.strictEqual(parseNumber("123,456"), 123456);
      assert.strictEqual(parseNumber("1,234,567"), 1234567);
      assert.strictEqual(parseNumber("12,345,678"), 12345678);
      assert.strictEqual(parseNumber("123,456,789"), 123456789);
    });

    it("parses valid thousand-separated decimals", () => {
      assert.strictEqual(parseNumber("1,000.5"), 1000.5);
      assert.strictEqual(parseNumber("1,234.56"), 1234.56);
      assert.strictEqual(parseNumber("1,234,567.89"), 1234567.89);
    });

    it("parses negative thousand-separated numbers", () => {
      assert.strictEqual(parseNumber("-1,000"), -1000);
      assert.strictEqual(parseNumber("-1,234.56"), -1234.56);
    });

    it("rejects invalid thousand-separated formats like '1,2'", () => {
      assert.strictEqual(parseNumber("1,2"), null);
      assert.strictEqual(parseNumber("1,23"), null);
      assert.strictEqual(parseNumber("12,3"), null);
      assert.strictEqual(parseNumber("12,34"), null);
      assert.strictEqual(parseNumber("123,4"), null);
      assert.strictEqual(parseNumber("123,45"), null);
    });

    it("rejects invalid number formats", () => {
      assert.strictEqual(parseNumber("abc"), null);
      assert.strictEqual(parseNumber("123abc"), null);
      assert.strictEqual(parseNumber("abc123"), null);
      assert.strictEqual(parseNumber("1,234,56"), null);
      assert.strictEqual(parseNumber("1,23,456"), null);
      assert.strictEqual(parseNumber("1234,567"), null);
    });

    it("handles whitespace trimming", () => {
      assert.strictEqual(parseNumber("  42  "), 42);
      assert.strictEqual(parseNumber("  1,234.56  "), 1234.56);
    });
  });

  describe("autoType(value)", () => {
    it("returns null for null or empty values", () => {
      assert.strictEqual(autoType(null), null);
      assert.strictEqual(autoType(undefined), null);
      assert.strictEqual(autoType(""), null);
      assert.strictEqual(autoType("   "), null);
    });

    it("returns null for special null-like strings", () => {
      assert.strictEqual(autoType("null"), null);
      assert.strictEqual(autoType("Null"), null);
      assert.strictEqual(autoType("NULL"), null);
      assert.strictEqual(autoType("nan"), null);
      assert.strictEqual(autoType("NaN"), null);
      assert.strictEqual(autoType("N/A"), null);
      assert.strictEqual(autoType("n/a"), null);
    });

    it("parses booleans", () => {
      assert.strictEqual(autoType("true"), true);
      assert.strictEqual(autoType("TRUE"), true);
      assert.strictEqual(autoType("True"), true);
      assert.strictEqual(autoType("false"), false);
      assert.strictEqual(autoType("FALSE"), false);
      assert.strictEqual(autoType("False"), false);
    });

    it("parses numbers using parseNumber", () => {
      assert.strictEqual(autoType("42"), 42);
      assert.strictEqual(autoType("1,234.56"), 1234.56);
      assert.strictEqual(autoType("-1,000"), -1000);
    });

    it("rejects invalid thousand formats in autoType", () => {
      assert.strictEqual(autoType("1,2"), "1,2");
      assert.strictEqual(autoType("1,23"), "1,23");
    });

    it("parses dates", () => {
      const dateResult = autoType("2024-01-15");
      assert.strictEqual(dateResult instanceof Date, true);
      assert.strictEqual(dateResult.toISOString().startsWith("2024-01-15"), true);
    });

    it("returns original string for non-parseable values", () => {
      assert.strictEqual(autoType("hello"), "hello");
      assert.strictEqual(autoType("123abc"), "123abc");
      assert.strictEqual(autoType("abc123"), "abc123");
    });
  });

  describe("autoTypeRows(rows)", () => {
    it("applies autoType to all values in object rows", () => {
      const rows = [
        {a: "1,000", b: "true", c: "2024-01-01"},
        {a: "2,000", b: "false", c: "null"}
      ];
      const result = autoTypeRows(rows);
      assert.deepStrictEqual(result[0].a, 1000);
      assert.deepStrictEqual(result[0].b, true);
      assert.strictEqual(result[0].c instanceof Date, true);
      assert.deepStrictEqual(result[1].a, 2000);
      assert.deepStrictEqual(result[1].b, false);
      assert.deepStrictEqual(result[1].c, null);
    });

    it("applies autoType to all values in array rows", () => {
      const rows = [
        ["1,000", "true", "2024-01-01"],
        ["2,000", "false", "null"]
      ];
      const result = autoTypeRows(rows);
      assert.deepStrictEqual(result[0][0], 1000);
      assert.deepStrictEqual(result[0][1], true);
      assert.strictEqual(result[0][2] instanceof Date, true);
      assert.deepStrictEqual(result[1][0], 2000);
      assert.deepStrictEqual(result[1][1], false);
      assert.deepStrictEqual(result[1][2], null);
    });
  });

  describe("CSV data operations (integration)", () => {
    const sampleCSVData = [
      {region: "North", revenue: "1,234.56", units: "100", date: "2024-01-01"},
      {region: "South", revenue: "2,345.67", units: "200", date: "2024-01-02"},
      {region: "East", revenue: "999.99", units: "150", date: "2024-01-03"},
      {region: "West", revenue: "3,456.78", units: "300", date: "2024-01-04"},
      {region: "Central", revenue: "", units: "N/A", date: "2024-01-05"}
    ];

    it("correctly parses CSV data with typed values", () => {
      const parsed = autoTypeRows(sampleCSVData);
      
      assert.strictEqual(typeof parsed[0].revenue, "number");
      assert.strictEqual(parsed[0].revenue, 1234.56);
      assert.strictEqual(typeof parsed[0].units, "number");
      assert.strictEqual(parsed[0].units, 100);
      assert.strictEqual(parsed[4].revenue, null);
      assert.strictEqual(parsed[4].units, null);
    });

    it("supports numeric sorting on parsed columns", () => {
      const parsed = autoTypeRows(sampleCSVData);
      
      const sortedByRevenue = [...parsed]
        .filter(d => d.revenue !== null)
        .sort((a, b) => a.revenue - b.revenue);
      
      assert.strictEqual(sortedByRevenue[0].revenue, 999.99);
      assert.strictEqual(sortedByRevenue[0].region, "East");
      assert.strictEqual(sortedByRevenue[sortedByRevenue.length - 1].revenue, 3456.78);
      assert.strictEqual(sortedByRevenue[sortedByRevenue.length - 1].region, "West");
      
      const sortedByUnits = [...parsed]
        .filter(d => d.units !== null)
        .sort((a, b) => b.units - a.units);
      
      assert.strictEqual(sortedByUnits[0].units, 300);
      assert.strictEqual(sortedByUnits[0].region, "West");
    });

    it("supports numeric aggregation on parsed columns", () => {
      const parsed = autoTypeRows(sampleCSVData);
      
      const validRevenue = parsed.filter(d => d.revenue !== null);
      const totalRevenue = validRevenue.reduce((sum, d) => sum + d.revenue, 0);
      const avgRevenue = totalRevenue / validRevenue.length;
      
      assert.strictEqual(Math.round(totalRevenue * 100) / 100, 8037);
      assert.strictEqual(Math.round(avgRevenue * 100) / 100, 2009.25);
      
      const validUnits = parsed.filter(d => d.units !== null);
      const totalUnits = validUnits.reduce((sum, d) => sum + d.units, 0);
      
      assert.strictEqual(totalUnits, 750);
    });

    it("supports finding min/max values for visualization scales", () => {
      const parsed = autoTypeRows(sampleCSVData);
      
      const revenues = parsed.filter(d => d.revenue !== null).map(d => d.revenue);
      const minRevenue = Math.min(...revenues);
      const maxRevenue = Math.max(...revenues);
      
      assert.strictEqual(minRevenue, 999.99);
      assert.strictEqual(maxRevenue, 3456.78);
      
      const units = parsed.filter(d => d.units !== null).map(d => d.units);
      const minUnits = Math.min(...units);
      const maxUnits = Math.max(...units);
      
      assert.strictEqual(minUnits, 100);
      assert.strictEqual(maxUnits, 300);
    });

    it("handles edge cases: negative values with thousand separators", () => {
      const edgeData = [
        {value: "-1,000.50"},
        {value: "-123,456.78"},
        {value: "-999"}
      ];
      
      const parsed = autoTypeRows(edgeData);
      
      assert.strictEqual(parsed[0].value, -1000.5);
      assert.strictEqual(parsed[1].value, -123456.78);
      assert.strictEqual(parsed[2].value, -999);
      
      const sorted = [...parsed].sort((a, b) => a.value - b.value);
      assert.strictEqual(sorted[0].value, -123456.78);
      assert.strictEqual(sorted[sorted.length - 1].value, -999);
    });

    it("preserves string columns that look like invalid numbers", () => {
      const mixedData = [
        {id: "1,2", name: "Product A"},
        {id: "1,23", name: "Product B"},
        {id: "1,234", name: "Product C"}
      ];
      
      const parsed = autoTypeRows(mixedData);
      
      assert.strictEqual(parsed[0].id, "1,2");
      assert.strictEqual(parsed[1].id, "1,23");
      assert.strictEqual(parsed[2].id, 1234);
      
      assert.strictEqual(typeof parsed[0].id, "string");
      assert.strictEqual(typeof parsed[1].id, "string");
      assert.strictEqual(typeof parsed[2].id, "number");
    });
  });
});
