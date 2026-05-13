import {expect} from "chai";
import {
  analyzeField,
  formatPercentage,
  formatValue,
  generatePlotCode,
  generateVegaLiteCode
} from "../../../src/client/stdlib/fieldAnalyzer.js";
import {
  createFieldAnalysisAssertions,
  createFormatAssertions,
  createGenerateCodeAssertions,
  createMockAnalysis,
  testDataSets
} from "./testUtils.js";

describe("fieldAnalyzer", () => {
  let analysisHelpers: any;
  let codeHelpers: any;
  let formatHelpers: any;

  before(() => {
    analysisHelpers = createFieldAnalysisAssertions(expect);
    codeHelpers = createGenerateCodeAssertions(expect);
    formatHelpers = createFormatAssertions(expect);
  });

  describe("analyzeField", () => {
    it("should return null for empty data", () => {
      analysisHelpers.assertAnalysisIsNull(analyzeField([], "test"));
    });

    it("should return null for invalid field name", () => {
      const data = [{a: 1}];
      analysisHelpers.assertAnalysisIsNull(analyzeField(data, ""));
      analysisHelpers.assertAnalysisIsNull(analyzeField(data, null as any));
      analysisHelpers.assertAnalysisIsNull(analyzeField(data, undefined as any));
    });

    it("should analyze numeric field correctly", () => {
      const analysis = analyzeField(testDataSets.numeric, "value");

      analysisHelpers.assertAnalysisNotNull(analysis);
      analysisHelpers.assertFieldName(analysis, "value");
      analysisHelpers.assertCounts(analysis, 5, 0, 5);
      analysisHelpers.assertMissingRate(analysis, 0);
      analysisHelpers.assertInferredType(analysis, "number");
      analysisHelpers.assertNumericStats(analysis, {
        min: 1,
        max: 5,
        mean: 3,
        median: 3,
        sum: 15
      });
    });

    it("should handle missing values correctly", () => {
      const analysis = analyzeField(testDataSets.withMissingValues, "value");

      analysisHelpers.assertAnalysisNotNull(analysis);
      analysisHelpers.assertCounts(analysis, 5, 3);
      analysisHelpers.assertMissingRate(analysis, 0.6);
    });

    it("should infer string type", () => {
      const analysis = analyzeField(testDataSets.strings, "name");
      analysisHelpers.assertInferredType(analysis, "string");
    });

    it("should infer boolean type", () => {
      const analysis = analyzeField(testDataSets.booleans, "active");
      analysisHelpers.assertInferredType(analysis, "boolean");
    });

    it("should infer date type", () => {
      const analysis = analyzeField(testDataSets.dates, "date");
      analysisHelpers.assertInferredType(analysis, "date");
    });

    it("should infer object type for arrays", () => {
      const analysis = analyzeField(testDataSets.arrays, "tags");
      analysisHelpers.assertInferredType(analysis, "object");
    });

    it("should infer object type for objects", () => {
      const analysis = analyzeField(testDataSets.objects, "nested");
      analysisHelpers.assertInferredType(analysis, "object");
    });

    it("should infer empty type for all null values", () => {
      const analysis = analyzeField(testDataSets.allNull, "empty");
      analysisHelpers.assertInferredType(analysis, "empty");
    });

    it("should calculate top values correctly", () => {
      const analysis = analyzeField(testDataSets.categorical, "category");

      expect(analysis!.topValues.length).to.equal(3);
      analysisHelpers.assertTopValues(analysis, [
        {value: "A", count: 3, percentage: 0.5},
        {value: "B", count: 2, percentage: 1 / 3},
        {value: "C", count: 1, percentage: 1 / 6}
      ]);
    });

    it("should handle special numeric values", () => {
      const analysis = analyzeField(testDataSets.specialNumeric, "value");

      expect(analysis!.nullCount).to.equal(1);
      analysisHelpers.assertInferredType(analysis, "string");
    });

    it("should calculate numeric statistics including std deviation", () => {
      const analysis = analyzeField(testDataSets.numericWithStats, "value");

      analysisHelpers.assertNumericStats(analysis, {
        min: 2,
        max: 9,
        mean: 5,
        sum: 40
      });
      expect(analysis!.statistics.range).to.equal(7);
    });

    it("should calculate date statistics", () => {
      const analysis = analyzeField(testDataSets.dates, "date");
      analysisHelpers.assertDateStats(analysis);
    });

    it("should calculate string length statistics", () => {
      const analysis = analyzeField(testDataSets.stringsWithLength, "text");
      analysisHelpers.assertStringLengthStats(analysis, 1, 3, 2);
    });
  });

  describe("generatePlotCode", () => {
    it("should generate histogram for numeric fields", () => {
      const analysis = createMockAnalysis("amount", "number");
      const code = generatePlotCode(analysis, "data");
      codeHelpers.assertNumericPlotCode(code, "amount");
    });

    it("should generate bar chart for string fields", () => {
      const analysis = createMockAnalysis("category", "string");
      const code = generatePlotCode(analysis, "data");
      codeHelpers.assertCategoricalPlotCode(code, "category");
    });

    it("should generate line chart for date fields", () => {
      const analysis = createMockAnalysis("timestamp", "date");
      const code = generatePlotCode(analysis, "data");
      codeHelpers.assertDatePlotCode(code, "timestamp");
    });

    it("should handle empty fields", () => {
      const analysis = createMockAnalysis("empty", "empty", {
        total: 10,
        nullCount: 10,
        missingRate: 1,
        uniqueCount: 0
      });
      const code = generatePlotCode(analysis, "data");
      codeHelpers.assertEmptyFieldCode(code);
    });

    it("should escape field names with spaces", () => {
      const analysis = createMockAnalysis("Field With Spaces", "number");
      const code = generatePlotCode(analysis, "data");
      codeHelpers.assertPlotCodeContainsFieldName(code, "Field With Spaces");
    });
  });

  describe("generateVegaLiteCode", () => {
    it("should generate binned bar chart for numeric fields", () => {
      const analysis = createMockAnalysis("value", "number");
      const code = generateVegaLiteCode(analysis, "data");
      codeHelpers.assertNumericVegaLiteCode(code, "value");
    });

    it("should generate bar chart for string fields", () => {
      const analysis = createMockAnalysis("category", "string");
      const code = generateVegaLiteCode(analysis, "data");
      codeHelpers.assertCategoricalVegaLiteCode(code, "category");
    });

    it("should generate line chart for date fields", () => {
      const analysis = createMockAnalysis("date", "date");
      const code = generateVegaLiteCode(analysis, "data");
      codeHelpers.assertDateVegaLiteCode(code, "date");
    });

    it("should handle empty fields", () => {
      const analysis = createMockAnalysis("empty", "empty", {
        total: 10,
        nullCount: 10,
        missingRate: 1,
        uniqueCount: 0
      });
      const code = generateVegaLiteCode(analysis, "data");
      codeHelpers.assertEmptyFieldCode(code, true);
    });
  });

  describe("formatValue", () => {
    it("should format null and undefined", () => {
      formatHelpers.assertFormatNull(formatValue);
    });

    it("should format integers", () => {
      formatHelpers.assertFormatInteger(formatValue, 42, "42");
    });

    it("should format floats with 3 decimals", () => {
      formatHelpers.assertFormatFloat(formatValue, 3.14159, "3.142");
    });

    it("should use scientific notation for very small/large numbers", () => {
      formatHelpers.assertFormatScientific(formatValue, 0.0001, "e-4");
      formatHelpers.assertFormatScientific(formatValue, 1000000.5, "e+6");
    });

    it("should format NaN and Infinity", () => {
      formatHelpers.assertFormatSpecialNumeric(formatValue, NaN, "NaN");
      formatHelpers.assertFormatSpecialNumeric(formatValue, Infinity, "Infinity");
      formatHelpers.assertFormatSpecialNumeric(formatValue, -Infinity, "-Infinity");
    });

    it("should format strings with quotes", () => {
      formatHelpers.assertFormatString(formatValue, "hello", '"hello"');
    });

    it("should truncate long strings", () => {
      const longString = "a".repeat(60);
      formatHelpers.assertFormatLongString(formatValue, longString, 60);
    });

    it("should format dates as ISO", () => {
      const date = new Date("2024-01-15T12:00:00Z");
      formatHelpers.assertFormatDate(formatValue, date, "2024-01-15T12:00:00.000Z");
    });

    it("should format invalid dates", () => {
      formatHelpers.assertFormatDate(formatValue, new Date("invalid"), "Invalid Date");
    });

    it("should format booleans", () => {
      formatHelpers.assertFormatBoolean(formatValue, true, "true");
      formatHelpers.assertFormatBoolean(formatValue, false, "false");
    });

    it("should format arrays and objects", () => {
      formatHelpers.assertFormatArray(formatValue, [1, 2, 3], "items");
      formatHelpers.assertFormatObject(formatValue, {a: 1, b: 2}, "keys");
    });
  });

  describe("formatPercentage", () => {
    it("should format percentages", () => {
      formatHelpers.assertFormatPercentage(formatPercentage, 0.5, "50.0%");
      formatHelpers.assertFormatPercentage(formatPercentage, 0.1234, "12.3%");
      formatHelpers.assertFormatPercentage(formatPercentage, 1, "100.0%");
    });

    it("should handle null and undefined", () => {
      formatHelpers.assertFormatPercentageNull(formatPercentage);
    });
  });
});
