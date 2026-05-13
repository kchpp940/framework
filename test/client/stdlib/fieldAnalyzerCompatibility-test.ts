import {expect} from "chai";
import * as codeGen from "../../../src/client/stdlib/codeGenerators.js";
import {
  analyzeField,
  analyzeMissingValues,
  computeFieldStatistics,
  computeTopValues,
  computeUniqueCount,
  formatPercentage,
  formatValue,
  generatePlotCode,
  generateVegaLiteCode,
  inferFieldType,
  recommendPlotType,
  recommendVegaLiteEncoding
} from "../../../src/client/stdlib/fieldAnalyzer.js";
import * as fieldRecEngine from "../../../src/client/stdlib/fieldRecommendationEngine.js";

describe("fieldAnalyzer - role verification", () => {
  describe("fieldAnalyzer should be a coordinator, not implement logic", () => {
    it("re-exported recommendPlotType should be the same function as fieldRecommendationEngine", () => {
      expect(recommendPlotType).to.equal(fieldRecEngine.recommendPlotType);
    });

    it("re-exported recommendVegaLiteEncoding should be the same function as fieldRecommendationEngine", () => {
      expect(recommendVegaLiteEncoding).to.equal(fieldRecEngine.recommendVegaLiteEncoding);
    });

    it("re-exported generatePlotCode should be the same function as codeGenerators", () => {
      expect(generatePlotCode).to.equal(codeGen.generatePlotCode);
    });

    it("re-exported generateVegaLiteCode should be the same function as codeGenerators", () => {
      expect(generateVegaLiteCode).to.equal(codeGen.generateVegaLiteCode);
    });

    it("re-exported formatValue should be the same function as codeGenerators", () => {
      expect(formatValue).to.equal(codeGen.formatValue);
    });

    it("re-exported formatPercentage should be the same function as codeGenerators", () => {
      expect(formatPercentage).to.equal(codeGen.formatPercentage);
    });
  });

  describe("backward compatible exports (for existing consumers)", () => {
    it("should export analyzeField function", () => {
      expect(analyzeField).to.be.a("function");
    });

    it("should re-export inferFieldType", () => {
      expect(inferFieldType).to.be.a("function");
      expect(inferFieldType([1, 2, 3])).to.equal("number");
    });

    it("should re-export computeFieldStatistics", () => {
      expect(computeFieldStatistics).to.be.a("function");
      const stats = computeFieldStatistics([1, 2, 3], "number");
      expect(stats.mean).to.equal(2);
    });

    it("should re-export analyzeMissingValues", () => {
      expect(analyzeMissingValues).to.be.a("function");
      const result = analyzeMissingValues([{a: 1}, {a: null}], "a");
      expect(result!.nullCount).to.equal(1);
    });

    it("should re-export computeUniqueCount", () => {
      expect(computeUniqueCount).to.be.a("function");
      expect(computeUniqueCount([1, 1, 2, 2, 3])).to.equal(3);
    });

    it("should re-export computeTopValues", () => {
      expect(computeTopValues).to.be.a("function");
      const top = computeTopValues(["A", "A", "B"]);
      expect(top[0].value).to.equal("A");
      expect(top[0].count).to.equal(2);
    });

    it("should re-export generatePlotCode", () => {
      expect(generatePlotCode).to.be.a("function");
    });

    it("should re-export generateVegaLiteCode", () => {
      expect(generateVegaLiteCode).to.be.a("function");
    });

    it("should re-export formatValue", () => {
      expect(formatValue).to.be.a("function");
      expect(formatValue(42)).to.equal("42");
    });

    it("should re-export formatPercentage", () => {
      expect(formatPercentage).to.be.a("function");
      expect(formatPercentage(0.5)).to.equal("50.0%");
    });

    it("should re-export recommendPlotType", () => {
      expect(recommendPlotType).to.be.a("function");
      expect(
        recommendPlotType({
          fieldName: "test",
          inferredType: "number",
          total: 100,
          nullCount: 0,
          missingRate: 0,
          uniqueCount: 50,
          topValues: [],
          statistics: {}
        })
      ).to.equal("histogram");
    });

    it("should re-export recommendVegaLiteEncoding", () => {
      expect(recommendVegaLiteEncoding).to.be.a("function");
      const result = recommendVegaLiteEncoding({
        fieldName: "test",
        inferredType: "number",
        total: 100,
        nullCount: 0,
        missingRate: 0,
        uniqueCount: 50,
        topValues: [],
        statistics: {}
      });
      expect(result.fieldType).to.equal("quantitative");
    });
  });

  describe("analyzeField behavior unchanged", () => {
    it("should return null for empty data", () => {
      expect(analyzeField([], "test")).to.be.null;
    });

    it("should return null for invalid field name", () => {
      const data = [{a: 1}];
      expect(analyzeField(data, "")).to.be.null;
      expect(analyzeField(data, null as any)).to.be.null;
    });

    it("should analyze numeric field correctly", () => {
      const data = [{value: 1}, {value: 2}, {value: 3}, {value: 4}, {value: 5}];
      const analysis = analyzeField(data, "value");

      expect(analysis).to.not.be.null;
      expect(analysis!.fieldName).to.equal("value");
      expect(analysis!.total).to.equal(5);
      expect(analysis!.nullCount).to.equal(0);
      expect(analysis!.inferredType).to.equal("number");
      expect(analysis!.uniqueCount).to.equal(5);
      expect(analysis!.statistics.mean).to.equal(3);
    });

    it("should handle missing values", () => {
      const data = [{value: 1}, {value: null}, {value: 2}, {value: undefined}, {value: NaN}];
      const analysis = analyzeField(data, "value");

      expect(analysis!.nullCount).to.equal(3);
      expect(analysis!.missingRate).to.equal(0.6);
    });

    it("should infer all types correctly", () => {
      expect(analyzeField([{v: "a"}], "v")!.inferredType).to.equal("string");
      expect(analyzeField([{v: true}], "v")!.inferredType).to.equal("boolean");
      expect(analyzeField([{v: new Date()}], "v")!.inferredType).to.equal("date");
      expect(analyzeField([{v: [1, 2]}], "v")!.inferredType).to.equal("object");
      expect(analyzeField([{v: {a: 1}}], "v")!.inferredType).to.equal("object");
      expect(analyzeField([{v: null}], "v")!.inferredType).to.equal("empty");
    });

    it("should calculate top values", () => {
      const data = [{cat: "A"}, {cat: "A"}, {cat: "A"}, {cat: "B"}, {cat: "B"}, {cat: "C"}];
      const analysis = analyzeField(data, "cat");

      expect(analysis!.topValues.length).to.equal(3);
      expect(analysis!.topValues[0].value).to.equal("A");
      expect(analysis!.topValues[0].count).to.equal(3);
    });

    it("should calculate statistics", () => {
      const numericData = [{v: 1}, {v: 2}, {v: 3}];
      expect(analyzeField(numericData, "v")!.statistics.mean).to.equal(2);

      const stringData = [{v: "a"}, {v: "ab"}, {v: "abc"}];
      expect(analyzeField(stringData, "v")!.statistics.avgLength).to.equal(2);
    });
  });

  describe("code generation compatibility", () => {
    const baseAnalysis = {
      fieldName: "test",
      total: 100,
      nullCount: 0,
      missingRate: 0,
      uniqueCount: 50,
      topValues: [],
      statistics: {}
    };

    it("should generate same plot code patterns as before", () => {
      const numericCode = generatePlotCode({...baseAnalysis, fieldName: "amount", inferredType: "number"});
      expect(numericCode).to.contain("Plot.histogram");
      expect(numericCode).to.contain("amount");

      const stringCode = generatePlotCode({...baseAnalysis, fieldName: "category", inferredType: "string"});
      expect(stringCode).to.contain("Plot.barY");

      const dateCode = generatePlotCode({...baseAnalysis, fieldName: "date", inferredType: "date"});
      expect(dateCode).to.contain("Plot.lineY");
    });

    it("should generate same vega-lite code patterns as before", () => {
      const numericSpec = JSON.parse(
        generateVegaLiteCode({...baseAnalysis, fieldName: "value", inferredType: "number"})
      );
      expect(numericSpec.mark).to.equal("bar");
      expect(numericSpec.encoding.x.bin).to.be.true;

      const stringSpec = JSON.parse(
        generateVegaLiteCode({...baseAnalysis, fieldName: "cat", inferredType: "string"})
      );
      expect(stringSpec.mark).to.equal("bar");
      expect(stringSpec.encoding.x.type).to.equal("nominal");
    });
  });
});
