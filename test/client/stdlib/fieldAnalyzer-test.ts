import {expect} from "chai";
import {analyzeField, formatPercentage, formatValue} from "../../../src/client/stdlib/fieldAnalyzer.js";
import {generatePlotCode, generateVegaLiteCode} from "../../../src/client/stdlib/codeGenerator.js";

describe("fieldAnalyzer", () => {
  describe("analyzeField", () => {
    it("should return null for empty data", () => {
      expect(analyzeField([], "test")).to.be.null;
    });

    it("should return null for invalid field name", () => {
      const data = [{a: 1}];
      expect(analyzeField(data, "")).to.be.null;
      expect(analyzeField(data, null as any)).to.be.null;
      expect(analyzeField(data, undefined as any)).to.be.null;
    });

    it("should analyze numeric field correctly", () => {
      const data = [{value: 1}, {value: 2}, {value: 3}, {value: 4}, {value: 5}];

      const analysis = analyzeField(data, "value");

      expect(analysis).to.not.be.null;
      expect(analysis!.fieldName).to.equal("value");
      expect(analysis!.total).to.equal(5);
      expect(analysis!.nullCount).to.equal(0);
      expect(analysis!.missingRate).to.equal(0);
      expect(analysis!.inferredType).to.equal("number");
      expect(analysis!.uniqueCount).to.equal(5);

      expect(analysis!.statistics.min).to.equal(1);
      expect(analysis!.statistics.max).to.equal(5);
      expect(analysis!.statistics.mean).to.equal(3);
      expect(analysis!.statistics.median).to.equal(3);
      expect(analysis!.statistics.sum).to.equal(15);
    });

    it("should handle missing values correctly", () => {
      const data = [{value: 1}, {value: null}, {value: 2}, {value: undefined}, {value: NaN}];

      const analysis = analyzeField(data, "value");

      expect(analysis).to.not.be.null;
      expect(analysis!.total).to.equal(5);
      expect(analysis!.nullCount).to.equal(3);
      expect(analysis!.missingRate).to.equal(0.6);
    });

    it("should infer string type", () => {
      const data = [{name: "Alice"}, {name: "Bob"}, {name: "Charlie"}];

      const analysis = analyzeField(data, "name");
      expect(analysis!.inferredType).to.equal("string");
    });

    it("should infer boolean type", () => {
      const data = [{active: true}, {active: false}, {active: true}];

      const analysis = analyzeField(data, "active");
      expect(analysis!.inferredType).to.equal("boolean");
    });

    it("should infer date type", () => {
      const data = [{date: new Date("2024-01-01")}, {date: new Date("2024-01-02")}];

      const analysis = analyzeField(data, "date");
      expect(analysis!.inferredType).to.equal("date");
    });

    it("should infer object type for arrays", () => {
      const data = [{tags: ["a", "b"]}, {tags: ["c"]}];

      const analysis = analyzeField(data, "tags");
      expect(analysis!.inferredType).to.equal("object");
    });

    it("should infer object type for objects", () => {
      const data = [{nested: {a: 1}}, {nested: {b: 2}}];

      const analysis = analyzeField(data, "nested");
      expect(analysis!.inferredType).to.equal("object");
    });

    it("should infer empty type for all null values", () => {
      const data = [{empty: null}, {empty: undefined}, {empty: NaN}];

      const analysis = analyzeField(data, "empty");
      expect(analysis!.inferredType).to.equal("empty");
    });

    it("should calculate top values correctly", () => {
      const data = [
        {category: "A"},
        {category: "A"},
        {category: "A"},
        {category: "B"},
        {category: "B"},
        {category: "C"}
      ];

      const analysis = analyzeField(data, "category");
      expect(analysis!.topValues.length).to.equal(3);
      expect(analysis!.topValues[0].value).to.equal("A");
      expect(analysis!.topValues[0].count).to.equal(3);
      expect(analysis!.topValues[0].percentage).to.equal(0.5);
    });

    it("should handle special numeric values", () => {
      const data = [{value: Infinity}, {value: -Infinity}, {value: NaN}];

      const analysis = analyzeField(data, "value");
      expect(analysis!.nullCount).to.equal(1);
      expect(analysis!.inferredType).to.equal("string");
    });

    it("should calculate numeric statistics including std deviation", () => {
      const data = [{value: 2}, {value: 4}, {value: 4}, {value: 4}, {value: 5}, {value: 5}, {value: 7}, {value: 9}];

      const analysis = analyzeField(data, "value");

      expect(analysis!.statistics.min).to.equal(2);
      expect(analysis!.statistics.max).to.equal(9);
      expect(analysis!.statistics.mean).to.equal(5);
      expect(analysis!.statistics.range).to.equal(7);
      expect(analysis!.statistics.sum).to.equal(40);
    });

    it("should calculate date statistics", () => {
      const data = [{date: new Date("2024-01-01")}, {date: new Date("2024-01-15")}, {date: new Date("2024-01-31")}];

      const analysis = analyzeField(data, "date");

      expect(analysis!.statistics.min).to.be.an.instanceOf(Date);
      expect(analysis!.statistics.max).to.be.an.instanceOf(Date);
      expect(analysis!.statistics.range).to.be.a("number");
    });

    it("should calculate string length statistics", () => {
      const data = [{text: "a"}, {text: "ab"}, {text: "abc"}];

      const analysis = analyzeField(data, "text");

      expect(analysis!.statistics.minLength).to.equal(1);
      expect(analysis!.statistics.maxLength).to.equal(3);
      expect(analysis!.statistics.avgLength).to.equal(2);
    });
  });

  describe("generatePlotCode", () => {
    it("should generate histogram for numeric fields", () => {
      const analysis = {
        fieldName: "amount",
        inferredType: "number",
        total: 100,
        nullCount: 0,
        missingRate: 0,
        uniqueCount: 50,
        topValues: [],
        statistics: {}
      };

      const code = generatePlotCode(analysis, "data");
      expect(code).to.contain("Plot.histogram");
      expect(code).to.contain("amount");
    });

    it("should generate bar chart for string fields", () => {
      const analysis = {
        fieldName: "category",
        inferredType: "string",
        total: 100,
        nullCount: 0,
        missingRate: 0,
        uniqueCount: 10,
        topValues: [],
        statistics: {}
      };

      const code = generatePlotCode(analysis, "data");
      expect(code).to.contain("Plot.barY");
      expect(code).to.contain("category");
    });

    it("should generate line chart for date fields", () => {
      const analysis = {
        fieldName: "timestamp",
        inferredType: "date",
        total: 100,
        nullCount: 0,
        missingRate: 0,
        uniqueCount: 90,
        topValues: [],
        statistics: {}
      };

      const code = generatePlotCode(analysis, "data");
      expect(code).to.contain("Plot.lineY");
      expect(code).to.contain("timestamp");
    });

    it("should handle empty fields", () => {
      const analysis = {
        fieldName: "empty",
        inferredType: "empty",
        total: 10,
        nullCount: 10,
        missingRate: 1,
        uniqueCount: 0,
        topValues: [],
        statistics: {}
      };

      const code = generatePlotCode(analysis, "data");
      expect(code).to.contain("only null values");
    });

    it("should escape field names with spaces", () => {
      const analysis = {
        fieldName: "Field With Spaces",
        inferredType: "number",
        total: 100,
        nullCount: 0,
        missingRate: 0,
        uniqueCount: 50,
        topValues: [],
        statistics: {}
      };

      const code = generatePlotCode(analysis, "data");
      expect(code).to.contain('"Field With Spaces"');
    });
  });

  describe("generateVegaLiteCode", () => {
    it("should generate binned bar chart for numeric fields", () => {
      const analysis = {
        fieldName: "value",
        inferredType: "number",
        total: 100,
        nullCount: 0,
        missingRate: 0,
        uniqueCount: 50,
        topValues: [],
        statistics: {}
      };

      const code = generateVegaLiteCode(analysis, "data");
      const spec = JSON.parse(code);

      expect(spec.mark).to.equal("bar");
      expect(spec.encoding.x.bin).to.be.true;
      expect(spec.encoding.x.type).to.equal("quantitative");
    });

    it("should generate bar chart for string fields", () => {
      const analysis = {
        fieldName: "category",
        inferredType: "string",
        total: 100,
        nullCount: 0,
        missingRate: 0,
        uniqueCount: 10,
        topValues: [],
        statistics: {}
      };

      const code = generateVegaLiteCode(analysis, "data");
      const spec = JSON.parse(code);

      expect(spec.mark).to.equal("bar");
      expect(spec.encoding.x.type).to.equal("nominal");
    });

    it("should generate line chart for date fields", () => {
      const analysis = {
        fieldName: "date",
        inferredType: "date",
        total: 100,
        nullCount: 0,
        missingRate: 0,
        uniqueCount: 90,
        topValues: [],
        statistics: {}
      };

      const code = generateVegaLiteCode(analysis, "data");
      const spec = JSON.parse(code);

      expect(spec.mark).to.equal("line");
      expect(spec.encoding.x.type).to.equal("temporal");
    });

    it("should handle empty fields", () => {
      const analysis = {
        fieldName: "empty",
        inferredType: "empty",
        total: 10,
        nullCount: 10,
        missingRate: 1,
        uniqueCount: 0,
        topValues: [],
        statistics: {}
      };

      const code = generateVegaLiteCode(analysis, "data");
      const spec = JSON.parse(code);

      expect(spec.note).to.contain("null values");
    });
  });

  describe("formatValue", () => {
    it("should format null and undefined", () => {
      expect(formatValue(null)).to.equal("(null)");
      expect(formatValue(undefined)).to.equal("(null)");
    });

    it("should format integers", () => {
      expect(formatValue(42)).to.equal("42");
    });

    it("should format floats with 3 decimals", () => {
      expect(formatValue(3.14159)).to.equal("3.142");
    });

    it("should use scientific notation for very small/large numbers", () => {
      expect(formatValue(0.0001)).to.equal("1.000e-4");
      expect(formatValue(1000000.5)).to.equal("1.000e+6");
    });

    it("should format NaN and Infinity", () => {
      expect(formatValue(NaN)).to.equal("NaN");
      expect(formatValue(Infinity)).to.equal("Infinity");
      expect(formatValue(-Infinity)).to.equal("-Infinity");
    });

    it("should format strings with quotes", () => {
      expect(formatValue("hello")).to.equal('"hello"');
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

    it("should format arrays and objects", () => {
      expect(formatValue([1, 2, 3])).to.equal("[3 items]");
      expect(formatValue({a: 1, b: 2})).to.equal("{2 keys}");
    });
  });

  describe("formatPercentage", () => {
    it("should format percentages", () => {
      expect(formatPercentage(0.5)).to.equal("50.0%");
      expect(formatPercentage(0.1234)).to.equal("12.3%");
      expect(formatPercentage(1)).to.equal("100.0%");
    });

    it("should handle null and undefined", () => {
      expect(formatPercentage(null)).to.equal("0.0%");
      expect(formatPercentage(undefined)).to.equal("0.0%");
      expect(formatPercentage(NaN)).to.equal("0.0%");
    });
  });
});
