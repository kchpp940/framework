import {expect} from "chai";
import {
  analyzeDataset,
  getFieldEncodingTypeForRecommendation,
  recommendDatasetPlots
} from "../../../src/client/stdlib/datasetRecommendationEngine.js";

describe("datasetRecommendationEngine", () => {
  const createFieldAnalysis = (fieldName: string, inferredType: string) => ({
    fieldName,
    total: 100,
    nullCount: 0,
    missingRate: 0,
    inferredType: inferredType as any,
    uniqueCount: 50,
    topValues: [],
    statistics: {}
  });

  describe("analyzeDataset", () => {
    it("should categorize numeric fields", () => {
      const fieldAnalyses = {
        age: createFieldAnalysis("age", "number"),
        score: createFieldAnalysis("score", "number")
      };

      const result = analyzeDataset([], fieldAnalyses);
      expect(result.numericFields).to.have.members(["age", "score"]);
      expect(result.categoricalFields).to.be.empty;
      expect(result.dateFields).to.be.empty;
    });

    it("should categorize categorical fields", () => {
      const fieldAnalyses = {
        name: createFieldAnalysis("name", "string"),
        active: createFieldAnalysis("active", "boolean")
      };

      const result = analyzeDataset([], fieldAnalyses);
      expect(result.categoricalFields).to.have.members(["name", "active"]);
      expect(result.numericFields).to.be.empty;
    });

    it("should categorize date fields", () => {
      const fieldAnalyses = {
        joinDate: createFieldAnalysis("joinDate", "date")
      };

      const result = analyzeDataset([], fieldAnalyses);
      expect(result.dateFields).to.have.members(["joinDate"]);
    });

    it("should categorize other fields separately", () => {
      const fieldAnalyses = {
        metadata: createFieldAnalysis("metadata", "object"),
        unknown: createFieldAnalysis("unknown", "unknown")
      };

      const result = analyzeDataset([], fieldAnalyses);
      expect(result.otherFields).to.have.members(["metadata", "unknown"]);
    });

    it("should handle mixed field types", () => {
      const fieldAnalyses = {
        age: createFieldAnalysis("age", "number"),
        name: createFieldAnalysis("name", "string"),
        joinDate: createFieldAnalysis("joinDate", "date"),
        active: createFieldAnalysis("active", "boolean"),
        metadata: createFieldAnalysis("metadata", "object")
      };

      const result = analyzeDataset([], fieldAnalyses);
      expect(result.numericFields).to.include("age");
      expect(result.categoricalFields).to.include("name");
      expect(result.categoricalFields).to.include("active");
      expect(result.dateFields).to.include("joinDate");
      expect(result.otherFields).to.include("metadata");
    });
  });

  describe("getFieldEncodingTypeForRecommendation", () => {
    it("should return quantitative for number", () => {
      expect(getFieldEncodingTypeForRecommendation("number")).to.equal("quantitative");
    });

    it("should return temporal for date", () => {
      expect(getFieldEncodingTypeForRecommendation("date")).to.equal("temporal");
    });

    it("should return nominal for other types", () => {
      expect(getFieldEncodingTypeForRecommendation("string")).to.equal("nominal");
      expect(getFieldEncodingTypeForRecommendation("boolean")).to.equal("nominal");
      expect(getFieldEncodingTypeForRecommendation("object")).to.equal("nominal");
      expect(getFieldEncodingTypeForRecommendation("unknown")).to.equal("nominal");
    });
  });

  describe("recommendDatasetPlots - multi-field scenarios", () => {
    describe("numeric × numeric", () => {
      it("should recommend scatter plot for two numeric fields", () => {
        const fieldAnalyses = {
          height: createFieldAnalysis("height", "number"),
          weight: createFieldAnalysis("weight", "number")
        };
        const datasetAnalysis = analyzeDataset([], fieldAnalyses);
        const recommendations = recommendDatasetPlots(datasetAnalysis);

        const numericNumericPlots = recommendations.recommendedPlots.filter(
          (p) => p.plotType === "scatter" && !p.facetField
        );
        expect(numericNumericPlots.length).to.be.greaterThan(0);

        const scatterPlot = numericNumericPlots[0];
        expect(scatterPlot.xEncoding.type).to.equal("quantitative");
        expect(scatterPlot.yEncoding!.type).to.equal("quantitative");
        expect(scatterPlot.vegaLiteMark).to.equal("point");
        expect(scatterPlot.description).to.include("数值×数值");
      });

      it("should identify numeric-numeric field relationships", () => {
        const fieldAnalyses = {
          x: createFieldAnalysis("x", "number"),
          y: createFieldAnalysis("y", "number")
        };
        const datasetAnalysis = analyzeDataset([], fieldAnalyses);
        const recommendations = recommendDatasetPlots(datasetAnalysis);

        const numericRelationship = recommendations.fieldRelationships.find(
          (r) => r.relationshipType === "numeric-numeric"
        );
        expect(numericRelationship).to.exist;
        expect(numericRelationship!.recommendedPlot).to.equal("scatter");
      });
    });

    describe("categorical × numeric", () => {
      it("should recommend bar chart for categorical x numeric", () => {
        const fieldAnalyses = {
          category: createFieldAnalysis("category", "string"),
          value: createFieldAnalysis("value", "number")
        };
        const datasetAnalysis = analyzeDataset([], fieldAnalyses);
        const recommendations = recommendDatasetPlots(datasetAnalysis);

        const barPlots = recommendations.recommendedPlots.filter((p) => p.plotType === "bar");
        expect(barPlots.length).to.be.greaterThan(0);

        const barPlot = barPlots[0];
        expect(barPlot.xEncoding.type).to.equal("nominal");
        expect(barPlot.yEncoding!.type).to.equal("quantitative");
        expect(barPlot.yEncoding!.aggregate).to.equal("mean");
        expect(barPlot.vegaLiteMark).to.equal("bar");
        expect(barPlot.description).to.include("分类×数值");
      });

      it("should work with boolean as categorical", () => {
        const fieldAnalyses = {
          active: createFieldAnalysis("active", "boolean"),
          score: createFieldAnalysis("score", "number")
        };
        const datasetAnalysis = analyzeDataset([], fieldAnalyses);
        const recommendations = recommendDatasetPlots(datasetAnalysis);

        const catNumericRelationship = recommendations.fieldRelationships.find(
          (r) => r.relationshipType === "categorical-numeric"
        );
        expect(catNumericRelationship).to.exist;
      });
    });

    describe("date × numeric", () => {
      it("should recommend line chart for date x numeric", () => {
        const fieldAnalyses = {
          timestamp: createFieldAnalysis("timestamp", "date"),
          value: createFieldAnalysis("value", "number")
        };
        const datasetAnalysis = analyzeDataset([], fieldAnalyses);
        const recommendations = recommendDatasetPlots(datasetAnalysis);

        const linePlots = recommendations.recommendedPlots.filter((p) => p.plotType === "line");
        expect(linePlots.length).to.be.greaterThan(0);

        const linePlot = linePlots[0];
        expect(linePlot.xEncoding.type).to.equal("temporal");
        expect(linePlot.yEncoding!.type).to.equal("quantitative");
        expect(linePlot.vegaLiteMark).to.equal("line");
        expect(linePlot.description).to.include("日期×数值");
      });

      it("should identify date-numeric field relationships", () => {
        const fieldAnalyses = {
          date: createFieldAnalysis("date", "date"),
          value: createFieldAnalysis("value", "number")
        };
        const datasetAnalysis = analyzeDataset([], fieldAnalyses);
        const recommendations = recommendDatasetPlots(datasetAnalysis);

        const dateNumericRelationship = recommendations.fieldRelationships.find(
          (r) => r.relationshipType === "date-numeric"
        );
        expect(dateNumericRelationship).to.exist;
        expect(dateNumericRelationship!.recommendedPlot).to.equal("line");
      });
    });

    describe("categorical × categorical", () => {
      it("should recommend heatmap for two categorical fields", () => {
        const fieldAnalyses = {
          region: createFieldAnalysis("region", "string"),
          product: createFieldAnalysis("product", "string")
        };
        const datasetAnalysis = analyzeDataset([], fieldAnalyses);
        const recommendations = recommendDatasetPlots(datasetAnalysis);

        const heatmapPlots = recommendations.recommendedPlots.filter((p) => p.plotType === "heatmap");
        expect(heatmapPlots.length).to.be.greaterThan(0);

        const heatmap = heatmapPlots[0];
        expect(heatmap.xEncoding.type).to.equal("nominal");
        expect(heatmap.yEncoding!.type).to.equal("nominal");
        expect(heatmap.vegaLiteMark).to.equal("rect");
        expect(heatmap.description).to.include("分类×分类");
      });

      it("should identify categorical-categorical relationships", () => {
        const fieldAnalyses = {
          a: createFieldAnalysis("a", "string"),
          b: createFieldAnalysis("b", "string")
        };
        const datasetAnalysis = analyzeDataset([], fieldAnalyses);
        const recommendations = recommendDatasetPlots(datasetAnalysis);

        const catCatRelationship = recommendations.fieldRelationships.find(
          (r) => r.relationshipType === "categorical-categorical"
        );
        expect(catCatRelationship).to.exist;
        expect(catCatRelationship!.recommendedPlot).to.equal("heatmap");
      });
    });

    describe("categorical faceting", () => {
      it("should recommend faceted scatter when categorical + 2+ numeric fields exist", () => {
        const fieldAnalyses = {
          category: createFieldAnalysis("category", "string"),
          x: createFieldAnalysis("x", "number"),
          y: createFieldAnalysis("y", "number")
        };
        const datasetAnalysis = analyzeDataset([], fieldAnalyses);
        const recommendations = recommendDatasetPlots(datasetAnalysis);

        const facetedPlots = recommendations.recommendedPlots.filter((p) => p.facetField);
        expect(facetedPlots.length).to.be.greaterThan(0);

        const faceted = facetedPlots[0];
        expect(faceted.facetField).to.exist;
        expect(faceted.facetEncoding!.type).to.equal("nominal");
        expect(faceted.plotType).to.equal("scatter");
        expect(faceted.description).to.include("分面");
      });

      it("should not recommend faceting without enough numeric fields", () => {
        const fieldAnalyses = {
          category: createFieldAnalysis("category", "string"),
          x: createFieldAnalysis("x", "number")
        };
        const datasetAnalysis = analyzeDataset([], fieldAnalyses);
        const recommendations = recommendDatasetPlots(datasetAnalysis);

        const facetedPlots = recommendations.recommendedPlots.filter((p) => p.facetField);
        expect(facetedPlots.length).to.equal(0);
      });
    });

    describe("realistic multi-field dataset", () => {
      it("should handle complex dataset with all field types", () => {
        const fieldAnalyses = {
          id: createFieldAnalysis("id", "number"),
          name: createFieldAnalysis("name", "string"),
          age: createFieldAnalysis("age", "number"),
          salary: createFieldAnalysis("salary", "number"),
          department: createFieldAnalysis("department", "string"),
          active: createFieldAnalysis("active", "boolean"),
          joinDate: createFieldAnalysis("joinDate", "date"),
          performance: createFieldAnalysis("performance", "number")
        };
        const datasetAnalysis = analyzeDataset([], fieldAnalyses);
        const recommendations = recommendDatasetPlots(datasetAnalysis);

        expect(recommendations.datasetOverview.numericCount).to.equal(4);
        expect(recommendations.datasetOverview.categoricalCount).to.equal(3);
        expect(recommendations.datasetOverview.dateCount).to.equal(1);

        expect(recommendations.recommendedPlots.length).to.be.greaterThan(0);
        expect(recommendations.fieldRelationships.length).to.be.greaterThan(0);

        const relationshipTypes = recommendations.fieldRelationships.map((r) => r.relationshipType);
        expect(relationshipTypes).to.include("numeric-numeric");
        expect(relationshipTypes).to.include("categorical-numeric");
        expect(relationshipTypes).to.include("date-numeric");
      });
    });
  });
});
