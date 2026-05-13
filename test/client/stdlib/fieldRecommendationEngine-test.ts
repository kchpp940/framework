import {expect} from "chai";
import {
  recommendPlotType,
  recommendSingleFieldPlot,
  recommendVegaLiteEncoding
} from "../../../src/client/stdlib/fieldRecommendationEngine.js";

describe("fieldRecommendationEngine", () => {
  describe("recommendSingleFieldPlot", () => {
    const baseAnalysis = {
      fieldName: "test",
      total: 100,
      nullCount: 0,
      missingRate: 0,
      uniqueCount: 50,
      topValues: [],
      statistics: {}
    };

    it("should return default recommendation for null input", () => {
      const result = recommendSingleFieldPlot(null as any);
      expect(result.plotType).to.equal("point");
      expect(result.vegaLiteMark).to.equal("point");
      expect(result.vegaLiteFieldType).to.equal("nominal");
      expect(result.needsBin).to.be.false;
    });

    it("should recommend histogram for numeric fields", () => {
      const result = recommendSingleFieldPlot({...baseAnalysis, inferredType: "number"});
      expect(result.plotType).to.equal("histogram");
      expect(result.vegaLiteMark).to.equal("bar");
      expect(result.vegaLiteFieldType).to.equal("quantitative");
      expect(result.needsBin).to.be.true;
    });

    it("should recommend bar chart for string fields", () => {
      const result = recommendSingleFieldPlot({...baseAnalysis, inferredType: "string"});
      expect(result.plotType).to.equal("bar");
      expect(result.vegaLiteMark).to.equal("bar");
      expect(result.vegaLiteFieldType).to.equal("nominal");
      expect(result.needsBin).to.be.false;
    });

    it("should recommend bar chart for boolean fields", () => {
      const result = recommendSingleFieldPlot({...baseAnalysis, inferredType: "boolean"});
      expect(result.plotType).to.equal("bar");
      expect(result.vegaLiteMark).to.equal("bar");
      expect(result.vegaLiteFieldType).to.equal("nominal");
    });

    it("should recommend line chart for date fields", () => {
      const result = recommendSingleFieldPlot({...baseAnalysis, inferredType: "date"});
      expect(result.plotType).to.equal("line");
      expect(result.vegaLiteMark).to.equal("line");
      expect(result.vegaLiteFieldType).to.equal("temporal");
    });

    it("should recommend none for empty fields", () => {
      const result = recommendSingleFieldPlot({...baseAnalysis, inferredType: "empty"});
      expect(result.plotType).to.equal("none");
      expect(result.vegaLiteMark).to.equal("none");
    });

    it("should recommend bar chart for object fields (stringified)", () => {
      const result = recommendSingleFieldPlot({...baseAnalysis, inferredType: "object"});
      expect(result.plotType).to.equal("bar");
      expect(result.vegaLiteMark).to.equal("bar");
    });

    it("should recommend point chart for unknown fields", () => {
      const result = recommendSingleFieldPlot({...baseAnalysis, inferredType: "unknown"});
      expect(result.plotType).to.equal("point");
      expect(result.vegaLiteMark).to.equal("point");
    });
  });

  describe("recommendPlotType (backward compatible API)", () => {
    it("should delegate to recommendSingleFieldPlot", () => {
      expect(
        recommendPlotType({
          fieldName: "value",
          inferredType: "number",
          total: 100,
          nullCount: 0,
          missingRate: 0,
          uniqueCount: 50,
          topValues: [],
          statistics: {}
        })
      ).to.equal("histogram");

      expect(
        recommendPlotType({
          fieldName: "category",
          inferredType: "string",
          total: 100,
          nullCount: 0,
          missingRate: 0,
          uniqueCount: 10,
          topValues: [],
          statistics: {}
        })
      ).to.equal("bar");
    });
  });

  describe("recommendVegaLiteEncoding (backward compatible API)", () => {
    it("should delegate to recommendSingleFieldPlot", () => {
      const numericResult = recommendVegaLiteEncoding({
        fieldName: "value",
        inferredType: "number",
        total: 100,
        nullCount: 0,
        missingRate: 0,
        uniqueCount: 50,
        topValues: [],
        statistics: {}
      });
      expect(numericResult.fieldType).to.equal("quantitative");
      expect(numericResult.mark).to.equal("bar");

      const dateResult = recommendVegaLiteEncoding({
        fieldName: "date",
        inferredType: "date",
        total: 100,
        nullCount: 0,
        missingRate: 0,
        uniqueCount: 90,
        topValues: [],
        statistics: {}
      });
      expect(dateResult.fieldType).to.equal("temporal");
      expect(dateResult.mark).to.equal("line");
    });
  });
});
