import {expect} from "chai";
import {analyzeDataset, recommendCharts} from "../../../src/client/stdlib/fieldAnalyzer.js";

describe("dataToChart", () => {
  describe("analyzeDataset", () => {
    it("should return null for empty data", () => {
      expect(analyzeDataset([])).to.be.null;
    });

    it("should analyze dataset with multiple fields", () => {
      const data = [
        {name: "Alice", age: 25, score: 95.5, active: true},
        {name: "Bob", age: 30, score: 85.0, active: false},
        {name: "Charlie", age: 35, score: 90.5, active: true}
      ];

      const analysis = analyzeDataset(data);

      expect(analysis).to.not.be.null;
      expect(analysis!.totalRows).to.equal(3);
      expect(analysis!.totalFields).to.equal(4);
      expect(analysis!.fieldAnalyses.length).to.equal(4);

      const nameField = analysis!.fieldAnalyses.find((f) => f.fieldName === "name");
      expect(nameField).to.exist;
      expect(nameField!.inferredType).to.equal("string");

      const ageField = analysis!.fieldAnalyses.find((f) => f.fieldName === "age");
      expect(ageField).to.exist;
      expect(ageField!.inferredType).to.equal("number");
    });

    it("should handle data with columns property", () => {
      const data = [
        {name: "Alice", age: 25},
        {name: "Bob", age: 30}
      ] as any;
      data.columns = ["name", "age"];

      const analysis = analyzeDataset(data);

      expect(analysis).to.not.be.null;
      expect(analysis!.fields).to.deep.equal(["name", "age"]);
    });

    it("should handle missing values", () => {
      const data = [
        {name: "Alice", age: 25},
        {name: null, age: 30},
        {name: "Charlie", age: null}
      ];

      const analysis = analyzeDataset(data);

      expect(analysis).to.not.be.null;
      const nameField = analysis!.fieldAnalyses.find((f) => f.fieldName === "name");
      const ageField = analysis!.fieldAnalyses.find((f) => f.fieldName === "age");

      expect(nameField!.nullCount).to.equal(1);
      expect(ageField!.nullCount).to.equal(1);
    });
  });

  describe("recommendCharts", () => {
    it("should recommend charts for mixed data types", () => {
      const data = [
        {category: "A", value: 10, date: new Date("2024-01-01"), count: 100},
        {category: "B", value: 20, date: new Date("2024-01-02"), count: 200},
        {category: "C", value: 30, date: new Date("2024-01-03"), count: 300}
      ];

      const datasetAnalysis = analyzeDataset(data);
      const recommendations = recommendCharts(datasetAnalysis!, "data");

      expect(recommendations.length).to.be.greaterThan(0);
      expect(recommendations.find((r) => r.type === "scatter")).to.exist;
      expect(recommendations.find((r) => r.type === "bar")).to.exist;
      expect(recommendations.find((r) => r.type === "line")).to.exist;
      expect(recommendations.find((r) => r.type === "count")).to.exist;
      expect(recommendations.find((r) => r.type === "histogram")).to.exist;
      expect(recommendations.find((r) => r.type === "summary")).to.exist;
    });

    it("should recommend bubble chart for 3+ numeric fields", () => {
      const data = [
        {x: 1, y: 2, size: 100},
        {x: 2, y: 4, size: 200},
        {x: 3, y: 6, size: 300}
      ];

      const datasetAnalysis = analyzeDataset(data);
      const recommendations = recommendCharts(datasetAnalysis!, "data");

      const bubble = recommendations.find((r) => r.type === "bubble");
      expect(bubble).to.exist;
      expect(bubble!.plotCode).to.contain("Plot.dot");
      expect(bubble!.plotCode).to.contain("r:");
    });

    it("should recommend faceted chart for 2+ categorical fields", () => {
      const data = [
        {category: "A", group: "X", value: 10},
        {category: "B", group: "X", value: 20},
        {category: "A", group: "Y", value: 15},
        {category: "B", group: "Y", value: 25}
      ];

      const datasetAnalysis = analyzeDataset(data);
      const recommendations = recommendCharts(datasetAnalysis!, "data");

      const facet = recommendations.find((r) => r.type === "facet");
      expect(facet).to.exist;
      expect(facet!.plotCode).to.contain("fy:");
    });

    it("should generate valid Plot code for scatter plot", () => {
      const data = [
        {x: 1, y: 2},
        {x: 2, y: 4}
      ];

      const datasetAnalysis = analyzeDataset(data);
      const recommendations = recommendCharts(datasetAnalysis!, "penguins");

      const scatter = recommendations.find((r) => r.type === "scatter");
      expect(scatter).to.exist;
      expect(scatter!.plotCode).to.contain("Plot.dot");
      expect(scatter!.plotCode).to.contain("penguins");
      expect(scatter!.plotCode).to.contain('x: "x"');
      expect(scatter!.plotCode).to.contain('y: "y"');
    });

    it("should generate valid Vega-Lite code for scatter plot", () => {
      const data = [
        {x: 1, y: 2},
        {x: 2, y: 4}
      ];

      const datasetAnalysis = analyzeDataset(data);
      const recommendations = recommendCharts(datasetAnalysis!, "data");

      const scatter = recommendations.find((r) => r.type === "scatter");
      expect(scatter).to.exist;

      const vegaSpec = JSON.parse(scatter!.vegaLiteCode);
      expect(vegaSpec.mark).to.equal("point");
      expect(vegaSpec.encoding.x.type).to.equal("quantitative");
      expect(vegaSpec.encoding.y.type).to.equal("quantitative");
    });

    it("should use custom data variable name", () => {
      const data = [
        {value: 1},
        {value: 2}
      ];

      const datasetAnalysis = analyzeDataset(data);
      const recommendations = recommendCharts(datasetAnalysis!, "myData");

      recommendations.forEach((rec) => {
        expect(rec.plotCode).to.contain("myData");
        const vegaSpec = JSON.parse(rec.vegaLiteCode);
        if (vegaSpec.data) {
          expect(vegaSpec.data.name).to.equal("myData");
        }
      });
    });

    it("should escape field names with spaces", () => {
      const data = [
        {"Field Name": 10},
        {"Field Name": 20}
      ];

      const datasetAnalysis = analyzeDataset(data);
      const recommendations = recommendCharts(datasetAnalysis!, "data");

      const histogram = recommendations.find((r) => r.type === "histogram");
      expect(histogram).to.exist;
      expect(histogram!.plotCode).to.contain('"Field Name"');
    });

    it("should handle only categorical data", () => {
      const data = [
        {category: "A", group: "X"},
        {category: "B", group: "Y"}
      ];

      const datasetAnalysis = analyzeDataset(data);
      const recommendations = recommendCharts(datasetAnalysis!, "data");

      expect(recommendations.find((r) => r.type === "count")).to.exist;
      expect(recommendations.find((r) => r.type === "summary")).to.exist;
    });

    it("should handle only numeric data", () => {
      const data = [
        {a: 1, b: 2, c: 3},
        {a: 4, b: 5, c: 6}
      ];

      const datasetAnalysis = analyzeDataset(data);
      const recommendations = recommendCharts(datasetAnalysis!, "data");

      expect(recommendations.find((r) => r.type === "scatter")).to.exist;
      expect(recommendations.find((r) => r.type === "histogram")).to.exist;
      expect(recommendations.find((r) => r.type === "bubble")).to.exist;
    });

    it("should return empty array for null dataset analysis", () => {
      const recommendations = recommendCharts(null as any, "data");
      expect(recommendations).to.deep.equal([]);
    });
  });
});
