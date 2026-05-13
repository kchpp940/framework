import {expect} from "chai";
import {analyzeAllFields, analyzeFullDataset, getDatasetRecommendations} from "../../../src/client/stdlib/datasetAnalyzer.js";

describe("datasetAnalyzer", () => {
  const testData = [
    {name: "Alice", age: 25, score: 95.5, active: true, joinDate: new Date("2024-01-15")},
    {name: "Bob", age: 30, score: 85.0, active: false, joinDate: new Date("2024-02-20")},
    {name: "Charlie", age: 35, score: 90.5, active: true, joinDate: new Date("2024-03-10")},
    {name: "Alice", age: 25, score: null, active: true, joinDate: new Date("2024-01-15")},
    {name: null, age: 40, score: 80.0, active: false, joinDate: new Date("2024-04-05")}
  ];

  describe("analyzeAllFields", () => {
    it("should return empty object for empty data", () => {
      expect(analyzeAllFields([])).to.deep.equal({});
      expect(analyzeAllFields(null as any)).to.deep.equal({});
      expect(analyzeAllFields(undefined as any)).to.deep.equal({});
    });

    it("should analyze all fields in the dataset", () => {
      const analyses = analyzeAllFields(testData);

      expect(Object.keys(analyses).length).to.be.greaterThan(0);
      expect(analyses["name"]).to.exist;
      expect(analyses["age"]).to.exist;
      expect(analyses["score"]).to.exist;
      expect(analyses["active"]).to.exist;
      expect(analyses["joinDate"]).to.exist;
    });

    it("should correctly infer field types", () => {
      const analyses = analyzeAllFields(testData);

      expect(analyses["age"].inferredType).to.equal("number");
      expect(analyses["score"].inferredType).to.equal("number");
      expect(analyses["name"].inferredType).to.equal("string");
      expect(analyses["active"].inferredType).to.equal("boolean");
      expect(analyses["joinDate"].inferredType).to.equal("date");
    });

    it("should collect keys from all rows", () => {
      const data = [
        {a: 1, b: 2},
        {b: 3, c: 4},
        {d: 5}
      ];
      const analyses = analyzeAllFields(data);

      expect(Object.keys(analyses)).to.have.members(["a", "b", "c", "d"]);
    });
  });

  describe("analyzeFullDataset", () => {
    it("should create dataset analysis structure", () => {
      const datasetAnalysis = analyzeFullDataset(testData);

      expect(datasetAnalysis.totalRows).to.equal(5);
      expect(datasetAnalysis.fieldCount).to.equal(5);
      expect(datasetAnalysis.fields).to.be.an("object");
    });

    it("should categorize fields by type", () => {
      const datasetAnalysis = analyzeFullDataset(testData);

      expect(datasetAnalysis.numericFields).to.include("age");
      expect(datasetAnalysis.numericFields).to.include("score");
      expect(datasetAnalysis.categoricalFields).to.include("name");
      expect(datasetAnalysis.categoricalFields).to.include("active");
      expect(datasetAnalysis.dateFields).to.include("joinDate");
    });

    it("should include individual field analyses", () => {
      const datasetAnalysis = analyzeFullDataset(testData);

      expect(datasetAnalysis.fields["age"].inferredType).to.equal("number");
      expect(datasetAnalysis.fields["name"].inferredType).to.equal("string");
      expect(datasetAnalysis.fields["joinDate"].inferredType).to.equal("date");
    });
  });

  describe("getDatasetRecommendations", () => {
    it("should return dataset overview", () => {
      const recommendations = getDatasetRecommendations(testData);

      expect(recommendations.datasetOverview).to.exist;
      expect(recommendations.datasetOverview.totalRows).to.equal(5);
      expect(recommendations.datasetOverview.fieldCount).to.equal(5);
      expect(recommendations.datasetOverview.numericCount).to.be.greaterThan(0);
    });

    it("should generate recommendations based on dataset structure", () => {
      const recommendations = getDatasetRecommendations(testData);

      expect(recommendations.recommendedPlots).to.be.an("array");
      expect(recommendations.fieldRelationships).to.be.an("array");
    });
  });
});
