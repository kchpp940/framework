import {expect} from "chai";
import {analyzeDataset} from "../../../src/client/stdlib/datasetAnalyzer.js";

describe("datasetAnalyzer", () => {
  describe("analyzeDataset", () => {
    it("should return null for empty data", () => {
      expect(analyzeDataset([])).to.be.null;
    });

    it("should return null for non-array input", () => {
      expect(analyzeDataset(null as any)).to.be.null;
      expect(analyzeDataset(undefined as any)).to.be.null;
      expect(analyzeDataset({} as any)).to.be.null;
    });

    it("should analyze dataset with multiple field types", () => {
      const data = [
        {name: "Alice", age: 25, score: 95.5, active: true, joined: new Date("2024-01-01")},
        {name: "Bob", age: 30, score: 85.0, active: false, joined: new Date("2024-02-01")},
        {name: "Charlie", age: 35, score: 90.5, active: true, joined: new Date("2024-03-01")}
      ];

      const analysis = analyzeDataset(data);

      expect(analysis).to.not.be.null;
      expect(analysis!.totalRows).to.equal(3);
      expect(analysis!.totalFields).to.equal(5);
      expect(analysis!.fields).to.deep.equal(["name", "age", "score", "active", "joined"]);

      expect(analysis!.numericFields).to.include("age");
      expect(analysis!.numericFields).to.include("score");

      expect(analysis!.categoricalFields).to.include("name");
      expect(analysis!.categoricalFields).to.include("active");

      expect(analysis!.dateFields).to.include("joined");
    });

    it("should identify object fields", () => {
      const data = [
        {id: 1, tags: ["a", "b"], metadata: {x: 1}},
        {id: 2, tags: ["c"], metadata: {y: 2}}
      ];

      const analysis = analyzeDataset(data);

      expect(analysis!.objectFields).to.include("tags");
      expect(analysis!.objectFields).to.include("metadata");
      expect(analysis!.numericFields).to.include("id");
    });

    it("should work with data.columns property", () => {
      const data: any = [
        {a: 1, b: "x"},
        {a: 2, b: "y"}
      ];
      data.columns = ["a", "b"];

      const analysis = analyzeDataset(data);

      expect(analysis!.fields).to.deep.equal(["a", "b"]);
      expect(analysis!.numericFields).to.include("a");
      expect(analysis!.categoricalFields).to.include("b");
    });

    it("should collect fieldAnalysis for all fields", () => {
      const data = [
        {value: 1},
        {value: 2},
        {value: 3}
      ];

      const analysis = analyzeDataset(data);

      expect(analysis!.fieldAnalysis.has("value")).to.be.true;

      const fieldAnalysis = analysis!.fieldAnalysis.get("value");
      expect(fieldAnalysis!.inferredType).to.equal("number");
      expect(fieldAnalysis!.total).to.equal(3);
      expect(fieldAnalysis!.statistics.mean).to.equal(2);
    });

    it("should handle fields with missing values", () => {
      const data = [
        {name: "Alice", age: 25},
        {name: null, age: 30},
        {name: "Bob", age: null}
      ];

      const analysis = analyzeDataset(data);

      const nameAnalysis = analysis!.fieldAnalysis.get("name");
      const ageAnalysis = analysis!.fieldAnalysis.get("age");

      expect(nameAnalysis!.nullCount).to.equal(1);
      expect(ageAnalysis!.nullCount).to.equal(1);
    });

    it("should handle single field dataset", () => {
      const data = [{value: 1}, {value: 2}, {value: 3}];

      const analysis = analyzeDataset(data);

      expect(analysis!.totalFields).to.equal(1);
      expect(analysis!.fields).to.deep.equal(["value"]);
    });

    it("should handle rows with different keys", () => {
      const data = [
        {a: 1},
        {a: 2, b: "x"},
        {b: "y", c: true}
      ];

      const analysis = analyzeDataset(data);

      expect(analysis!.fields).to.include("a");
      expect(analysis!.fields).to.include("b");
      expect(analysis!.fields).to.include("c");
      expect(analysis!.numericFields).to.include("a");
      expect(analysis!.categoricalFields).to.include("b");
      expect(analysis!.categoricalFields).to.include("c");
    });
  });
});
