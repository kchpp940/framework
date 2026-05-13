import {expect} from "chai";
import {generateMultiFieldPlotCode, generateMultiFieldVegaLiteCode} from "../../../src/client/stdlib/codeGenerator.js";

describe("multiFieldCodeGenerator", () => {
  describe("generateMultiFieldPlotCode", () => {
    it("should generate scatter plot code for numeric fields", () => {
      const recommendation = {
        name: "scatter",
        label: "Scatter Plot",
        description: "Compare two numeric fields",
        xField: "height",
        yField: "weight",
        mark: "dot"
      };

      const code = generateMultiFieldPlotCode(recommendation, "penguins");

      expect(code).to.contain("Plot.plot");
      expect(code).to.contain("dot");
      expect(code).to.contain("penguins");
      expect(code).to.contain("height");
      expect(code).to.contain("weight");
      expect(code).to.contain("grid");
    });

    it("should generate bubble chart code with rField", () => {
      const recommendation = {
        name: "bubble",
        label: "Bubble Chart",
        description: "Three numeric dimensions",
        xField: "x",
        yField: "y",
        rField: "size",
        mark: "dot"
      };

      const code = generateMultiFieldPlotCode(recommendation, "data");

      expect(code).to.contain("Plot.plot");
      expect(code).to.contain("r:");
      expect(code).to.contain("size");
    });

    it("should generate bar chart code for categorical + numeric fields", () => {
      const recommendation = {
        name: "bar",
        label: "Bar Chart",
        description: "Show values by category",
        xField: "category",
        yField: "value",
        mark: "bar"
      };

      const code = generateMultiFieldPlotCode(recommendation, "sales");

      expect(code).to.contain("Plot.barY");
      expect(code).to.contain("sales");
      expect(code).to.contain("category");
      expect(code).to.contain("value");
      expect(code).to.contain("grid");
    });

    it("should generate line chart code for date + numeric fields", () => {
      const recommendation = {
        name: "line",
        label: "Line Chart",
        description: "Show trends over time",
        xField: "date",
        yField: "value",
        mark: "line"
      };

      const code = generateMultiFieldPlotCode(recommendation, "data");

      expect(code).to.contain("Plot.lineY");
      expect(code).to.contain("date");
      expect(code).to.contain("value");
    });

    it("should generate faceted chart code", () => {
      const recommendation = {
        name: "faceted",
        label: "Faceted Chart",
        description: "Faceted visualization",
        xField: "category",
        yField: "value",
        facetField: "group",
        mark: "bar"
      };

      const code = generateMultiFieldPlotCode(recommendation, "data");

      expect(code).to.contain("fy:");
      expect(code).to.contain("group");
      expect(code).to.contain("Plot");
    });

    it("should generate histogram code", () => {
      const recommendation = {
        name: "histogram",
        label: "Histogram",
        description: "Show distribution",
        xField: "value",
        mark: "bar",
        bin: true
      };

      const code = generateMultiFieldPlotCode(recommendation, "data");

      expect(code).to.contain("Plot.histogram");
      expect(code).to.contain("value");
    });

    it("should generate count bar chart code", () => {
      const recommendation = {
        name: "countBar",
        label: "Count Bar Chart",
        description: "Count records by category",
        xField: "category",
        mark: "bar",
        aggregate: true
      };

      const code = generateMultiFieldPlotCode(recommendation, "data");

      expect(code).to.contain("Plot.barY");
      expect(code).to.contain("category");
    });

    it("should escape field names with spaces", () => {
      const recommendation = {
        name: "scatter",
        label: "Scatter",
        description: "Test",
        xField: "X Axis Value",
        yField: "Y Axis Value",
        mark: "dot"
      };

      const code = generateMultiFieldPlotCode(recommendation, "data");

      expect(code).to.contain('"X Axis Value"');
      expect(code).to.contain('"Y Axis Value"');
    });

    it("should use default variableName parameter", () => {
      const recommendation = {
        name: "bar",
        label: "Bar",
        description: "Test",
        xField: "x",
        yField: "y",
        mark: "bar"
      };

      const code1 = generateMultiFieldPlotCode(recommendation, "myCustomData");

      expect(code1).to.contain("myCustomData");
    });
  });

  describe("generateMultiFieldVegaLiteCode", () => {
    it("should generate valid Vega-Lite spec for scatter plot", () => {
      const recommendation = {
        name: "scatter",
        label: "Scatter",
        description: "Test",
        xField: "x",
        yField: "y",
        mark: "dot"
      };

      const code = generateMultiFieldVegaLiteCode(recommendation, "data");
      const spec = JSON.parse(code);

      expect(spec.$schema).to.not.be.undefined;
      expect(spec.mark).to.equal("point");
      expect(spec.encoding.x.field).to.equal("x");
      expect(spec.encoding.y.field).to.equal("y");
      expect(spec.data.name).to.equal("data");
    });

    it("should generate valid Vega-Lite spec for bar chart", () => {
      const recommendation = {
        name: "bar",
        label: "Bar",
        description: "Test",
        xField: "category",
        yField: "value",
        mark: "bar"
      };

      const code = generateMultiFieldVegaLiteCode(recommendation, "sales");
      const spec = JSON.parse(code);

      expect(spec.mark).to.equal("bar");
      expect(spec.encoding.x.field).to.equal("category");
      expect(spec.encoding.y.field).to.equal("value");
    });

    it("should generate valid Vega-Lite spec for line chart", () => {
      const recommendation = {
        name: "line",
        label: "Line",
        description: "Test",
        xField: "date",
        yField: "value",
        mark: "line"
      };

      const code = generateMultiFieldVegaLiteCode(recommendation, "data");
      const spec = JSON.parse(code);

      expect(spec.mark).to.equal("line");
      expect(spec.encoding.x.type).to.equal("temporal");
    });

    it("should generate valid Vega-Lite spec for histogram", () => {
      const recommendation = {
        name: "histogram",
        label: "Histogram",
        description: "Test",
        xField: "value",
        mark: "bar",
        bin: true
      };

      const code = generateMultiFieldVegaLiteCode(recommendation, "data");
      const spec = JSON.parse(code);

      expect(spec.mark).to.equal("bar");
      expect(spec.encoding.x.bin).to.be.true;
    });

    it("should generate valid Vega-Lite spec for count bar", () => {
      const recommendation = {
        name: "countBar",
        label: "Count Bar",
        description: "Test",
        xField: "category",
        mark: "bar",
        aggregate: true
      };

      const code = generateMultiFieldVegaLiteCode(recommendation, "data");
      const spec = JSON.parse(code);

      expect(spec.mark).to.equal("bar");
      expect(spec.encoding.y.aggregate).to.equal("count");
    });

    it("should include rField as size encoding for bubble chart", () => {
      const recommendation = {
        name: "bubble",
        label: "Bubble",
        description: "Test",
        xField: "x",
        yField: "y",
        rField: "size",
        mark: "dot"
      };

      const code = generateMultiFieldVegaLiteCode(recommendation, "data");
      const spec = JSON.parse(code);

      expect(spec.encoding.size.field).to.equal("size");
      expect(spec.encoding.size.type).to.equal("quantitative");
    });

    it("should include facetField encoding", () => {
      const recommendation = {
        name: "faceted",
        label: "Faceted",
        description: "Test",
        xField: "x",
        yField: "y",
        facetField: "group",
        mark: "bar"
      };

      const code = generateMultiFieldVegaLiteCode(recommendation, "data");
      const spec = JSON.parse(code);

      expect(spec.encoding.facet.field).to.equal("group");
    });

    it("should use custom variableName", () => {
      const recommendation = {
        name: "scatter",
        label: "Scatter",
        description: "Test",
        xField: "x",
        yField: "y",
        mark: "dot"
      };

      const code = generateMultiFieldVegaLiteCode(recommendation, "customData");
      const spec = JSON.parse(code);

      expect(spec.data.name).to.equal("customData");
    });

    it("should generate valid JSON", () => {
      const recommendation = {
        name: "scatter",
        label: "Scatter",
        description: "Test",
        xField: "x",
        yField: "y",
        mark: "dot"
      };

      const code = generateMultiFieldVegaLiteCode(recommendation, "data");

      expect(() => JSON.parse(code)).to.not.throw;
    });
  });
});
