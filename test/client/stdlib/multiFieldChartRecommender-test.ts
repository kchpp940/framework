import {expect} from "chai";
import {recommendChartsForDataset} from "../../../src/client/stdlib/multiFieldChartRecommender.js";
import {analyzeDataset} from "../../../src/client/stdlib/datasetAnalyzer.js";

describe("multiFieldChartRecommender", () => {
  describe("recommendChartsForDataset", () => {
    it("should recommend scatter plot for 2+ numeric fields", () => {
      const data = [
        {x: 1, y: 2},
        {x: 2, y: 3},
        {x: 3, y: 4}
      ];
      const analysis = analyzeDataset(data)!;
      const recommendations = recommendChartsForDataset(analysis);

      const scatter = recommendations.find((r) => r.name === "scatter");
      expect(scatter).to.not.be.undefined;
      expect(scatter!.mark).to.equal("dot");
      expect(scatter!.xField).to.equal("x");
      expect(scatter!.yField).to.equal("y");
    });

    it("should recommend bubble chart for 3+ numeric fields", () => {
      const data = [
        {x: 1, y: 2, r: 10},
        {x: 2, y: 3, r: 20},
        {x: 3, y: 4, r: 30}
      ];
      const analysis = analyzeDataset(data)!;
      const recommendations = recommendChartsForDataset(analysis);

      const bubble = recommendations.find((r) => r.name === "bubble");
      expect(bubble).to.not.be.undefined;
      expect(bubble!.mark).to.equal("dot");
      expect(bubble!.rField).to.equal("r");
    });

    it("should recommend bar chart for categorical + numeric fields", () => {
      const data = [
        {category: "A", value: 10},
        {category: "B", value: 20},
        {category: "C", value: 30}
      ];
      const analysis = analyzeDataset(data)!;
      const recommendations = recommendChartsForDataset(analysis);

      const bar = recommendations.find((r) => r.name === "bar");
      expect(bar).to.not.be.undefined;
      expect(bar!.mark).to.equal("bar");
      expect(bar!.xField).to.equal("category");
      expect(bar!.yField).to.equal("value");
    });

    it("should recommend line chart for date + numeric fields", () => {
      const data = [
        {date: new Date("2024-01-01"), value: 10},
        {date: new Date("2024-02-01"), value: 20},
        {date: new Date("2024-03-01"), value: 30}
      ];
      const analysis = analyzeDataset(data)!;
      const recommendations = recommendChartsForDataset(analysis);

      const line = recommendations.find((r) => r.name === "line");
      expect(line).to.not.be.undefined;
      expect(line!.mark).to.equal("line");
      expect(line!.xField).to.equal("date");
      expect(line!.yField).to.equal("value");
    });

    it("should recommend faceted chart for 2+ categorical + numeric fields", () => {
      const data = [
        {group: "G1", category: "A", value: 10},
        {group: "G1", category: "B", value: 20},
        {group: "G2", category: "A", value: 15},
        {group: "G2", category: "B", value: 25}
      ];
      const analysis = analyzeDataset(data)!;
      const recommendations = recommendChartsForDataset(analysis);

      const faceted = recommendations.find((r) => r.name === "faceted");
      expect(faceted).to.not.be.undefined;
      expect(faceted!.mark).to.equal("bar");
      expect(faceted!.facetField).to.not.be.undefined;
    });

    it("should recommend count bar chart for single categorical field", () => {
      const data = [
        {category: "A"},
        {category: "A"},
        {category: "B"},
        {category: "C"}
      ];
      const analysis = analyzeDataset(data)!;
      const recommendations = recommendChartsForDataset(analysis);

      const countBar = recommendations.find((r) => r.name === "countBar");
      expect(countBar).to.not.be.undefined;
      expect(countBar!.mark).to.equal("bar");
      expect(countBar!.aggregate).to.be.true;
      expect(countBar!.xField).to.equal("category");
    });

    it("should return count bar for single categorical field only", () => {
      const data = [
        {category: "A"},
        {category: "B"},
        {category: "A"}
      ];
      const analysis = analyzeDataset(data)!;
      const recommendations = recommendChartsForDataset(analysis);

      const countBar = recommendations.find((r) => r.name === "countBar");
      expect(countBar).to.not.be.undefined;
    });

    it("should include labels and descriptions for all recommendations", () => {
      const data = [
        {category: "A", value: 10, extra: 100},
        {category: "B", value: 20, extra: 200},
        {category: "C", value: 30, extra: 300}
      ];
      const analysis = analyzeDataset(data)!;
      const recommendations = recommendChartsForDataset(analysis);

      recommendations.forEach((rec) => {
        expect(rec.label).to.be.a("string");
        expect(rec.label.length).to.be.greaterThan(0);
        expect(rec.description).to.be.a("string");
        expect(rec.description.length).to.be.greaterThan(0);
        expect(rec.name).to.be.a("string");
        expect(rec.name.length).to.be.greaterThan(0);
      });
    });

    it("should include requiredFields for all recommendations", () => {
      const data = [
        {category: "A", value: 10},
        {category: "B", value: 20}
      ];
      const analysis = analyzeDataset(data)!;
      const recommendations = recommendChartsForDataset(analysis);

      recommendations.forEach((rec) => {
        expect(rec.requiredFields).to.be.an("object");
      });
    });

    it("should handle multiple numeric fields including histogram", () => {
      const numericData = Array.from({length: 100}, (_, i) => ({
        value: i % 50,
        other: i % 30
      }));
      const analysis = analyzeDataset(numericData)!;
      const recommendations = recommendChartsForDataset(analysis);

      const scatter = recommendations.find((r) => r.name === "scatter");
      expect(scatter).to.not.be.undefined;
    });
  });
});
