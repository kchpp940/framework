import {expect} from "chai";
import {chartFrom, quickChart, discoverFromRegistry} from "../../../src/client/stdlib/chartFrom.js";

describe("chartFrom API", () => {
  const testData = [
    {category: "A", value: 10},
    {category: "B", value: 20},
    {category: "C", value: 30}
  ];

  describe("chartFrom", () => {
    it("should return result with analysis and recommendations", () => {
      const result = chartFrom(testData);

      expect(result.analysis).to.not.be.null;
      expect(result.analysis!.totalRows).to.equal(3);
      expect(result.recommendations).to.be.an("array");
      expect(result.recommendations.length).to.be.greaterThan(0);
    });

    it("should use custom variableName", () => {
      const result = chartFrom(testData, {variableName: "myData"});

      expect(result.variableName).to.equal("myData");

      const codes = result.getAllCodes();
      expect(codes).to.be.an("object");

      for (const chartType of Object.keys(codes)) {
        const plotCode = codes[chartType].plot;
        if (plotCode) {
          expect(plotCode).to.contain("myData");
        }
      }
    });

    it("should return result with empty recommendations for empty data", () => {
      const result = chartFrom([]);

      expect(result.analysis).to.be.null;
      expect(result.recommendations).to.deep.equal([]);
      expect(result.variableName).to.equal("data");
    });

    it("should return null for getCode when chartType doesn't exist", () => {
      const result = chartFrom(testData);
      const code = result.getCode("nonexistent");

      expect(code).to.be.null;
    });

    it("should return code for valid chartType via getCode", () => {
      const result = chartFrom(testData);

      const barRec = result.recommendations.find((r) => r.name === "bar");
      if (barRec) {
        const code = result.getCode("bar");
        expect(code).to.not.be.null;
        expect(code!.plot).to.contain("Plot");
        expect(code!.vegaLite).to.contain("mark");
      }
    });

    it("should return all codes via getAllCodes", () => {
      const result = chartFrom(testData);
      const codes = result.getAllCodes();

      expect(codes).to.be.an("object");

      for (const rec of result.recommendations) {
        expect(codes).to.have.property(rec.name);
        expect(codes[rec.name]).to.have.property("plot");
        expect(codes[rec.name]).to.have.property("vegaLite");
      }
    });

    it("should handle result methods on empty dataset", () => {
      const result = chartFrom([]);

      expect(result.getCode("bar")).to.be.null;
      expect(result.getAllCodes()).to.deep.equal({});
    });
  });

  describe("quickChart", () => {
    it("should return chart code for valid chartType", () => {
      const code = quickChart(testData, "bar");

      if (code) {
        expect(code.plot).to.not.be.undefined;
        expect(code.vegaLite).to.not.be.undefined;
        expect(code.plot).to.contain("Plot");
      }
    });

    it("should return null for invalid chartType", () => {
      const code = quickChart(testData, "nonexistent");

      expect(code).to.be.null;
    });

    it("should use custom variableName", () => {
      const code = quickChart(testData, "bar", {variableName: "customData"});

      if (code) {
        expect(code.plot).to.contain("customData");
      }
    });

    it("should return null for empty data", () => {
      const code = quickChart([], "bar");

      expect(code).to.be.null;
    });
  });

  describe("discoverFromRegistry", () => {
    it("should discover all array datasets in registry", () => {
      const registry = {
        sales: [
          {month: "Jan", amount: 100},
          {month: "Feb", amount: 200}
        ],
        users: [
          {id: 1, name: "Alice"},
          {id: 2, name: "Bob"}
        ],
        notArray: "this is not data",
        alsoNotArray: 123
      };

      const discovered = discoverFromRegistry(registry);

      expect(discovered).to.be.an("array");
      expect(discovered.length).to.equal(2);

      const names = discovered.map((d) => d.name);
      expect(names).to.include("sales");
      expect(names).to.include("users");
    });

    it("should include analysis for each discovered dataset", () => {
      const registry = {
        data: [
          {a: 1, b: "x"},
          {a: 2, b: "y"}
        ]
      };

      const discovered = discoverFromRegistry(registry);

      expect(discovered.length).to.equal(1);
      expect(discovered[0].name).to.equal("data");
      expect(discovered[0].analysis).to.not.be.null;
      expect(discovered[0].analysis!.totalRows).to.equal(2);
    });

    it("should include chartFrom result for each discovered dataset", () => {
      const registry = {
        data: [
          {a: 1, b: "x"},
          {a: 2, b: "y"}
        ]
      };

      const discovered = discoverFromRegistry(registry);

      expect(discovered[0].chartFrom).to.not.be.undefined;
      expect(discovered[0].chartFrom.recommendations).to.be.an("array");
      expect(discovered[0].chartFrom.variableName).to.equal("data");
    });

    it("should return empty array for empty registry", () => {
      const discovered = discoverFromRegistry({});

      expect(discovered).to.deep.equal([]);
    });

    it("should return empty array for null/undefined registry", () => {
      expect(discoverFromRegistry(null as any)).to.deep.equal([]);
      expect(discoverFromRegistry(undefined as any)).to.deep.equal([]);
    });

    it("should skip non-array values", () => {
      const registry = {
        valid: [{a: 1}],
        string: "hello",
        number: 42,
        object: {key: "value"},
        func: () => {}
      };

      const discovered = discoverFromRegistry(registry);

      expect(discovered.length).to.equal(1);
      expect(discovered[0].name).to.equal("valid");
    });
  });
});
