import {expect} from "chai";
import {
  formatPercentage,
  formatValue,
  generatePlotCode,
  generateVegaLiteCode
} from "../../../src/client/stdlib/codeGenerators.js";

describe("codeGenerators", () => {
  describe("generatePlotCode", () => {
    it("should return empty string for null/undefined input", () => {
      expect(generatePlotCode(null as any)).to.equal("");
      expect(generatePlotCode(undefined as any)).to.equal("");
    });

    it("should generate histogram code for numeric fields", () => {
      const code = generatePlotCode({
        fieldName: "amount",
        inferredType: "number",
        total: 100,
        nullCount: 0,
        missingRate: 0,
        uniqueCount: 50,
        topValues: [],
        statistics: {}
      });

      expect(code).to.contain("Plot.histogram");
      expect(code).to.contain("amount");
      expect(code).to.contain("data");
    });

    it("should generate bar chart code for string fields", () => {
      const code = generatePlotCode({
        fieldName: "category",
        inferredType: "string",
        total: 100,
        nullCount: 0,
        missingRate: 0,
        uniqueCount: 10,
        topValues: [],
        statistics: {}
      });

      expect(code).to.contain("Plot.barY");
      expect(code).to.contain("category");
    });

    it("should generate bar chart code for boolean fields", () => {
      const code = generatePlotCode({
        fieldName: "active",
        inferredType: "boolean",
        total: 100,
        nullCount: 0,
        missingRate: 0,
        uniqueCount: 2,
        topValues: [],
        statistics: {}
      });

      expect(code).to.contain("Plot.barY");
      expect(code).to.contain("active");
    });

    it("should generate line chart code for date fields", () => {
      const code = generatePlotCode({
        fieldName: "timestamp",
        inferredType: "date",
        total: 100,
        nullCount: 0,
        missingRate: 0,
        uniqueCount: 90,
        topValues: [],
        statistics: {}
      });

      expect(code).to.contain("Plot.lineY");
      expect(code).to.contain("timestamp");
      expect(code).to.contain("Plot.countY");
    });

    it("should generate comment for empty fields", () => {
      const code = generatePlotCode({
        fieldName: "empty",
        inferredType: "empty",
        total: 10,
        nullCount: 10,
        missingRate: 1,
        uniqueCount: 0,
        topValues: [],
        statistics: {}
      });

      expect(code).to.contain("only null values");
    });

    it("should generate bar chart for object fields (stringified)", () => {
      const code = generatePlotCode({
        fieldName: "nested",
        inferredType: "object",
        total: 100,
        nullCount: 0,
        missingRate: 0,
        uniqueCount: 50,
        topValues: [],
        statistics: {}
      });

      expect(code).to.contain("Plot.barY");
      expect(code).to.contain("nested");
    });

    it("should generate point chart for unknown fields", () => {
      const code = generatePlotCode({
        fieldName: "unknown",
        inferredType: "unknown",
        total: 100,
        nullCount: 0,
        missingRate: 0,
        uniqueCount: 50,
        topValues: [],
        statistics: {}
      });

      expect(code).to.contain("Plot.dot");
    });

    it("should use custom data variable name", () => {
      const code = generatePlotCode(
        {
          fieldName: "value",
          inferredType: "number",
          total: 100,
          nullCount: 0,
          missingRate: 0,
          uniqueCount: 50,
          topValues: [],
          statistics: {}
        },
        "myData"
      );

      expect(code).to.contain("myData");
      expect(code).to.not.contain("data,");
    });

    it("should escape field names with spaces", () => {
      const code = generatePlotCode({
        fieldName: "Field With Spaces",
        inferredType: "number",
        total: 100,
        nullCount: 0,
        missingRate: 0,
        uniqueCount: 50,
        topValues: [],
        statistics: {}
      });

      expect(code).to.contain('"Field With Spaces"');
    });

    it("should escape field names starting with numbers", () => {
      const code = generatePlotCode({
        fieldName: "123field",
        inferredType: "number",
        total: 100,
        nullCount: 0,
        missingRate: 0,
        uniqueCount: 50,
        topValues: [],
        statistics: {}
      });

      expect(code).to.contain('"123field"');
    });
  });

  describe("generateVegaLiteCode", () => {
    it("should return empty string for null/undefined input", () => {
      expect(generateVegaLiteCode(null as any)).to.equal("");
      expect(generateVegaLiteCode(undefined as any)).to.equal("");
    });

    it("should generate binned bar chart for numeric fields", () => {
      const code = generateVegaLiteCode({
        fieldName: "value",
        inferredType: "number",
        total: 100,
        nullCount: 0,
        missingRate: 0,
        uniqueCount: 50,
        topValues: [],
        statistics: {}
      });

      const spec = JSON.parse(code);
      expect(spec.$schema).to.exist;
      expect(spec.mark).to.equal("bar");
      expect(spec.encoding.x.bin).to.be.true;
      expect(spec.encoding.x.type).to.equal("quantitative");
      expect(spec.encoding.y.aggregate).to.equal("count");
    });

    it("should generate bar chart for string fields", () => {
      const code = generateVegaLiteCode({
        fieldName: "category",
        inferredType: "string",
        total: 100,
        nullCount: 0,
        missingRate: 0,
        uniqueCount: 10,
        topValues: [],
        statistics: {}
      });

      const spec = JSON.parse(code);
      expect(spec.mark).to.equal("bar");
      expect(spec.encoding.x.type).to.equal("nominal");
      expect(spec.encoding.x.bin).to.not.exist;
    });

    it("should generate bar chart for boolean fields", () => {
      const code = generateVegaLiteCode({
        fieldName: "active",
        inferredType: "boolean",
        total: 100,
        nullCount: 0,
        missingRate: 0,
        uniqueCount: 2,
        topValues: [],
        statistics: {}
      });

      const spec = JSON.parse(code);
      expect(spec.mark).to.equal("bar");
      expect(spec.encoding.x.type).to.equal("nominal");
    });

    it("should generate line chart for date fields", () => {
      const code = generateVegaLiteCode({
        fieldName: "date",
        inferredType: "date",
        total: 100,
        nullCount: 0,
        missingRate: 0,
        uniqueCount: 90,
        topValues: [],
        statistics: {}
      });

      const spec = JSON.parse(code);
      expect(spec.mark).to.equal("line");
      expect(spec.encoding.x.type).to.equal("temporal");
      expect(spec.encoding.y.aggregate).to.equal("count");
    });

    it("should handle empty fields with note", () => {
      const code = generateVegaLiteCode({
        fieldName: "empty",
        inferredType: "empty",
        total: 10,
        nullCount: 10,
        missingRate: 1,
        uniqueCount: 0,
        topValues: [],
        statistics: {}
      });

      const spec = JSON.parse(code);
      expect(spec.note).to.contain("null values");
    });

    it("should generate point chart for object fields", () => {
      const code = generateVegaLiteCode({
        fieldName: "nested",
        inferredType: "object",
        total: 100,
        nullCount: 0,
        missingRate: 0,
        uniqueCount: 50,
        topValues: [],
        statistics: {}
      });

      const spec = JSON.parse(code);
      expect(spec.mark).to.equal("bar");
      expect(spec.encoding.x.type).to.equal("nominal");
    });

    it("should generate point chart for unknown fields", () => {
      const code = generateVegaLiteCode({
        fieldName: "unknown",
        inferredType: "unknown",
        total: 100,
        nullCount: 0,
        missingRate: 0,
        uniqueCount: 50,
        topValues: [],
        statistics: {}
      });

      const spec = JSON.parse(code);
      expect(spec.mark).to.equal("point");
      expect(spec.encoding.x.type).to.equal("nominal");
    });

    it("should use custom data variable name", () => {
      const code = generateVegaLiteCode(
        {
          fieldName: "value",
          inferredType: "number",
          total: 100,
          nullCount: 0,
          missingRate: 0,
          uniqueCount: 50,
          topValues: [],
          statistics: {}
        },
        "myDataset"
      );

      const spec = JSON.parse(code);
      expect(spec.data.name).to.equal("myDataset");
    });

    it("should generate valid JSON", () => {
      const code = generateVegaLiteCode({
        fieldName: "value",
        inferredType: "number",
        total: 100,
        nullCount: 0,
        missingRate: 0,
        uniqueCount: 50,
        topValues: [],
        statistics: {}
      });

      expect(() => JSON.parse(code)).to.not.throw();
    });
  });

  describe("formatValue", () => {
    it("should format null and undefined", () => {
      expect(formatValue(null)).to.equal("(null)");
      expect(formatValue(undefined)).to.equal("(null)");
    });

    it("should format integers", () => {
      expect(formatValue(42)).to.equal("42");
      expect(formatValue(0)).to.equal("0");
      expect(formatValue(-100)).to.equal("-100");
    });

    it("should format floats with 3 decimals", () => {
      expect(formatValue(3.14159)).to.equal("3.142");
      expect(formatValue(2.71828)).to.equal("2.718");
      expect(formatValue(0.1234)).to.equal("0.123");
    });

    it("should use scientific notation for very small numbers", () => {
      expect(formatValue(0.0001)).to.equal("1.000e-4");
      expect(formatValue(0.000001)).to.equal("1.000e-6");
    });

    it("should use scientific notation for very large numbers (non-integers)", () => {
      expect(formatValue(1000000.5)).to.equal("1.000e+6");
      expect(formatValue(1234567890.5)).to.equal("1.235e+9");
    });

    it("should format NaN and Infinity", () => {
      expect(formatValue(NaN)).to.equal("NaN");
      expect(formatValue(Infinity)).to.equal("Infinity");
      expect(formatValue(-Infinity)).to.equal("-Infinity");
    });

    it("should format strings with quotes", () => {
      expect(formatValue("hello")).to.equal('"hello"');
      expect(formatValue("")).to.equal('""');
    });

    it("should truncate long strings", () => {
      const longString = "a".repeat(60);
      const formatted = formatValue(longString);
      expect(formatted.length).to.be.lessThan(60);
      expect(formatted).to.contain("...");
    });

    it("should format dates as ISO", () => {
      const date = new Date("2024-01-15T12:00:00Z");
      expect(formatValue(date)).to.equal("2024-01-15T12:00:00.000Z");
    });

    it("should format invalid dates", () => {
      expect(formatValue(new Date("invalid"))).to.equal("Invalid Date");
    });

    it("should format booleans", () => {
      expect(formatValue(true)).to.equal("true");
      expect(formatValue(false)).to.equal("false");
    });

    it("should format arrays", () => {
      expect(formatValue([1, 2, 3])).to.equal("[3 items]");
      expect(formatValue([])).to.equal("[0 items]");
    });

    it("should format objects", () => {
      expect(formatValue({a: 1, b: 2})).to.equal("{2 keys}");
      expect(formatValue({})).to.equal("{0 keys}");
    });

    it("should handle other types with String conversion", () => {
      expect(formatValue(Symbol("test"))).to.contain("Symbol(test)");
    });
  });

  describe("formatPercentage", () => {
    it("should format percentages", () => {
      expect(formatPercentage(0.5)).to.equal("50.0%");
      expect(formatPercentage(0.1234)).to.equal("12.3%");
      expect(formatPercentage(1)).to.equal("100.0%");
      expect(formatPercentage(0)).to.equal("0.0%");
      expect(formatPercentage(0.999)).to.equal("99.9%");
    });

    it("should handle null and undefined", () => {
      expect(formatPercentage(null)).to.equal("0.0%");
      expect(formatPercentage(undefined)).to.equal("0.0%");
      expect(formatPercentage(NaN)).to.equal("0.0%");
    });

    it("should handle values greater than 1", () => {
      expect(formatPercentage(2)).to.equal("200.0%");
    });

    it("should handle negative values", () => {
      expect(formatPercentage(-0.5)).to.equal("-50.0%");
    });
  });
});
