import assert from "node:assert";
import {JSDOM} from "jsdom";

describe("Chart Helpers - Framework Environment", () => {
  let dom: any;
  let window: any;
  let document: any;
  let originalGlobals: Record<string, any> = {};

  const testData = [
    {name: "Alice", age: 25, score: 95.5, active: true},
    {name: "Bob", age: 30, score: 85.0, active: false},
    {name: "Charlie", age: 35, score: 90.5, active: true}
  ];

  before(async () => {
    dom = new JSDOM("<!DOCTYPE html><html><body></body></html>", {
      runScripts: "dangerously",
      pretendToBeVisual: true
    });

    window = dom.window;
    document = window.document;

    const propertiesToCopy = [
      "window",
      "document",
      "HTMLElement",
      "customElements",
      "MutationObserver",
      "requestAnimationFrame",
      "cancelAnimationFrame",
      "Node",
      "Document",
      "Element",
      "Text",
      "Comment",
      "DOMParser",
      "XMLSerializer",
      "getComputedStyle",
      "NodeList",
      "HTMLCollection",
      "Event",
      "MouseEvent",
      "DOMTokenList",
      "NamedNodeMap",
      "CSSStyleDeclaration",
      "SVGElement",
      "SVGSVGElement",
      "HTMLDivElement",
      "HTMLTableElement",
      "HTMLTableRowElement",
      "HTMLTableCellElement",
      "HTMLButtonElement",
      "HTMLPreElement",
      "HTMLElement",
      "HTMLHeadElement",
      "HTMLBodyElement",
      "HTMLHtmlElement",
      "HTMLAnchorElement",
      "HTMLSpanElement",
      "HTMLTableSectionElement",
      "Map",
      "Set",
      "WeakMap",
      "WeakSet",
      "Array",
      "Object",
      "String",
      "Number",
      "Boolean",
      "Symbol",
      "Promise",
      "Error",
      "TypeError",
      "RangeError",
      "ReferenceError",
      "SyntaxError",
      "Date",
      "Math",
      "JSON",
      "console",
      "location",
      "history",
      "screen",
      "innerWidth",
      "innerHeight",
      "outerWidth",
      "outerHeight",
      "scrollX",
      "scrollY",
      "pageXOffset",
      "pageYOffset",
      "requestIdleCallback",
      "cancelIdleCallback",
      "IntersectionObserver",
      "ResizeObserver",
      "Performance"
    ];

    const skipProperties = ["navigator"];

    originalGlobals = {};
    propertiesToCopy.forEach((prop) => {
      if (!skipProperties.includes(prop) && prop in globalThis) {
        originalGlobals[prop] = (globalThis as any)[prop];
      }
    });

    propertiesToCopy.forEach((prop) => {
      if (!skipProperties.includes(prop) && prop in window) {
        try {
          (globalThis as any)[prop] = window[prop];
        } catch (e) {
        }
      }
    });

    (globalThis as any).window = window;
    (globalThis as any).document = document;
    (globalThis as any).HTMLElement = window.HTMLElement;
    (globalThis as any).customElements = window.customElements;
    (globalThis as any).MutationObserver = window.MutationObserver;

    Object.defineProperty(window.navigator, "clipboard", {
      value: {
        writeText: async () => Promise.resolve()
      },
      writable: true,
      configurable: true
    });
  });

  after(() => {
    Object.keys(originalGlobals).forEach((key) => {
      (globalThis as any)[key] = originalGlobals[key];
    });

    if (dom) {
      dom.window.close();
    }
  });

  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
  });

  describe("chartFrom - Main API", () => {
    it("should work with direct data input (Framework module scope pattern)", async () => {
      const {chartFrom} = await import("../../../src/client/stdlib/chartHelpers.js");

      const moduleScopeData = [
        {category: "A", value: 10},
        {category: "B", value: 20}
      ];

      const result = chartFrom(moduleScopeData, {variableName: "moduleScopeData"});

      assert.ok(result, "Should return result for module scope data");
      assert.ok(result.analysis, "Should have analysis");
      assert.ok(result.recommendations, "Should have recommendations");
      assert.ok(result.recommendations.length > 0, "Should have at least one recommendation");
      assert.strictEqual(result.analysis.totalRows, 2, "Should have correct row count");
    });

    it("should use custom variable name in generated code", async () => {
      const {chartFrom} = await import("../../../src/client/stdlib/chartHelpers.js");

      const customName = "myDataset";
      const result = chartFrom(testData, {variableName: customName});

      assert.ok(result);

      const scatterCode = result.getCode("scatter");
      assert.ok(scatterCode, "Should have scatter code");
      assert.ok(scatterCode.plot.includes(customName), "Plot code should use custom variable name");
    });

    it("should provide show() method to display panel", async () => {
      const {chartFrom} = await import("../../../src/client/stdlib/chartHelpers.js");

      const result = chartFrom(testData);
      const panel = result.show();

      assert.ok(panel, "Should return panel element");
      assert.ok(panel.classList.contains("observablehq-data-to-chart-panel"), "Should have correct class");

      const existingPanels = document.querySelectorAll(".observablehq-data-to-chart-panel");
      assert.strictEqual(existingPanels.length, 1, "Should have one panel in DOM");
    });

    it("should provide getCode() method for specific chart type", async () => {
      const {chartFrom} = await import("../../../src/client/stdlib/chartHelpers.js");

      const result = chartFrom(testData);

      const scatterCode = result.getCode("scatter");
      assert.ok(scatterCode, "Should get scatter code");
      assert.ok(scatterCode.plot, "Should have Plot code");
      assert.ok(scatterCode.vegaLite, "Should have Vega-Lite code");

      const barCode = result.getCode("bar");
      assert.ok(barCode, "Should get bar code");
    });

    it("should provide getAllCodes() method", async () => {
      const {chartFrom} = await import("../../../src/client/stdlib/chartHelpers.js");

      const result = chartFrom(testData);

      const allCodes = result.getAllCodes();

      assert.ok(Array.isArray(allCodes), "Should return array");
      assert.ok(allCodes.length > 0, "Should have codes");

      allCodes.forEach((code) => {
        assert.ok(code.type, "Each code should have type");
        assert.ok(code.name, "Each code should have name");
        assert.ok(code.plot, "Each code should have Plot code");
        assert.ok(code.vegaLite, "Each code should have Vega-Lite code");
      });
    });

    it("should call onCodeGenerated callback", async () => {
      const {chartFrom} = await import("../../../src/client/stdlib/chartHelpers.js");

      const generatedCodes: any[] = [];
      const onCodeGenerated = (type: string, codes: any) => {
        generatedCodes.push({type, codes});
      };

      chartFrom(testData, {onCodeGenerated});

      assert.ok(generatedCodes.length > 0, "Should call callback for each chart type");
      assert.ok(generatedCodes[0].codes.plotCode, "Should pass Plot code");
      assert.ok(generatedCodes[0].codes.vegaLiteCode, "Should pass Vega-Lite code");
    });

    it("should return null for empty data", async () => {
      const {chartFrom} = await import("../../../src/client/stdlib/chartHelpers.js");

      const result1 = chartFrom([]);
      assert.strictEqual(result1, null, "Should return null for empty array");

      const result2 = chartFrom([1, 2, 3]);
      assert.strictEqual(result2, null, "Should return null for array of primitives");

      const result3 = chartFrom(null as any);
      assert.strictEqual(result3, null, "Should return null for null");
    });
  });

  describe("quickChart - Quick API", () => {
    it("should return code for specific chart type", async () => {
      const {quickChart} = await import("../../../src/client/stdlib/chartHelpers.js");

      const codes = quickChart(testData, "scatter");

      assert.ok(codes, "Should return codes");
      assert.ok(codes.plot, "Should have Plot code");
      assert.ok(codes.vegaLite, "Should have Vega-Lite code");
      assert.ok(codes.plot.includes("Plot.dot"), "Should use Plot.dot for scatter");
    });

    it("should use custom variable name", async () => {
      const {quickChart} = await import("../../../src/client/stdlib/chartHelpers.js");

      const codes = quickChart(testData, "bar", {variableName: "penguins"});

      assert.ok(codes.plot.includes("penguins"), "Should use custom variable name");
    });

    it("should return null for non-existent chart type", async () => {
      const {quickChart} = await import("../../../src/client/stdlib/chartHelpers.js");

      const codes = quickChart(testData, "nonExistentType");
      assert.strictEqual(codes, null, "Should return null for non-existent chart type");
    });
  });

  describe("analyzeAndRecommend - Analysis API", () => {
    it("should return analysis and recommendations", async () => {
      const {analyzeAndRecommend} = await import("../../../src/client/stdlib/chartHelpers.js");

      const result = analyzeAndRecommend(testData);

      assert.ok(result, "Should return result");
      assert.ok(result.analysis, "Should have analysis");
      assert.ok(result.recommendations, "Should have recommendations");

      assert.strictEqual(result.analysis.totalRows, 3, "Should have correct row count");
      assert.strictEqual(result.analysis.totalFields, 4, "Should have correct field count");
      assert.ok(result.analysis.fields.length === 4, "Should have fields");

      assert.ok(result.analysis.fieldTypes, "Should have field types");
      result.analysis.fieldTypes.forEach((field) => {
        assert.ok(field.name, "Each field should have name");
        assert.ok(field.type, "Each field should have type");
      });

      assert.ok(result.recommendations.length > 0, "Should have recommendations");
      result.recommendations.forEach((rec) => {
        assert.ok(rec.type, "Each recommendation should have type");
        assert.ok(rec.name, "Each recommendation should have name");
        assert.ok(rec.description, "Each recommendation should have description");
      });
    });

    it("should use custom variable name", async () => {
      const {analyzeAndRecommend} = await import("../../../src/client/stdlib/chartHelpers.js");

      const result = analyzeAndRecommend(testData, {variableName: "myData"});
      assert.ok(result);
    });

    it("should return null for invalid data", async () => {
      const {analyzeAndRecommend} = await import("../../../src/client/stdlib/chartHelpers.js");

      const result = analyzeAndRecommend([]);
      assert.strictEqual(result, null, "Should return null for empty data");
    });
  });

  describe("discoverFromRegistry - Registry Discovery Pattern", () => {
    it("should discover variables from user-managed registry", async () => {
      const {discoverFromRegistry} = await import("../../../src/client/stdlib/chartHelpers.js");

      const dataRegistry = {
        myData: testData,
        anotherData: [{x: 1}, {x: 2}],
        notData: [1, 2, 3],
        stringVar: "hello"
      };

      const variables = discoverFromRegistry(dataRegistry);

      assert.strictEqual(variables.length, 2, "Should find 2 structured data variables");
      assert.ok(variables.find((v) => v.name === "myData"), "Should find myData");
      assert.ok(variables.find((v) => v.name === "anotherData"), "Should find anotherData");
      assert.ok(!variables.find((v) => v.name === "notData"), "Should not find notData");

      const myData = variables.find((v) => v.name === "myData")!;
      assert.strictEqual(myData.rowCount, 3, "Should have correct row count");
      assert.strictEqual(myData.fieldCount, 4, "Should have correct field count");
    });

    it("should sort variables by row count", async () => {
      const {discoverFromRegistry} = await import("../../../src/client/stdlib/chartHelpers.js");

      const smallData = [{x: 1}];
      const largeData = [
        {x: 1}, {x: 2}, {x: 3}];

      const dataRegistry = {
        small: smallData,
        large: largeData
      };

      const variables = discoverFromRegistry(dataRegistry);

      assert.strictEqual(variables.length, 2);
      assert.strictEqual(variables[0].name, "large", "Larger dataset should come first");
      assert.strictEqual(variables[1].name, "small", "Smaller dataset should come second");
    });

    it("should handle data with columns property", async () => {
      const {discoverFromRegistry} = await import("../../../src/client/stdlib/chartHelpers.js");

      const dataWithColumns = [...testData] as any;
      dataWithColumns.columns = ["name", "age", "score", "active"];

      const dataRegistry = {
        myData: dataWithColumns
      };

      const variables = discoverFromRegistry(dataRegistry);

      assert.strictEqual(variables.length, 1);
      assert.strictEqual(variables[0].fieldCount, 4, "Should use columns property");
    });

    it("should return empty array for empty registry", async () => {
      const {discoverFromRegistry} = await import("../../../src/client/stdlib/chartHelpers.js");

      const variables = discoverFromRegistry({});
      assert.deepStrictEqual(variables, [], "Should return empty array for empty registry");
    });

    it("should return empty array for registry with no structured data", async () => {
      const {discoverFromRegistry} = await import("../../../src/client/stdlib/chartHelpers.js");

      const variables = discoverFromRegistry({
        numbers: [1, 2, 3],
        strings: ["a", "b"],
        obj: {x: 1}
      });

      assert.deepStrictEqual(variables, [], "Should return empty array");
    });
  });

  describe("Framework Module Scope Pattern - Realistic Usage", () => {
    it("should work with typical Framework module pattern", async () => {
      const {chartFrom, discoverFromRegistry} = await import("../../../src/client/stdlib/chartHelpers.js");

      const moduleScopeVariables = {
        penguins: [
          {species: "Adelie", bill_length: 38.1},
          {species: "Adelie", bill_length: 39.5},
          {species: "Chinstrap", bill_length: 48.0}
        ],
        cars: [
          {mpg: 18, cylinders: 8},
          {mpg: 15, cylinders: 8}
        ]
      };

      const discovered = discoverFromRegistry(moduleScopeVariables);

      assert.strictEqual(discovered.length, 2, "Should discover both datasets");

      const penguins = discovered.find((v) => v.name === "penguins")!;

      const result = chartFrom(penguins.value, {variableName: "penguins"});

      assert.ok(result, "Should generate recommendations for penguins");
      assert.ok(result.recommendations.length > 0, "Should have recommendations");
    });

    it("should support user explicitly passing data directly", async () => {
      const {chartFrom, analyzeAndRecommend} = await import("../../../src/client/stdlib/chartHelpers.js");

      const usersData = [
        {month: "Jan", sales: 1000},
        {month: "Feb", sales: 1200},
        {month: "Mar", sales: 1500}
      ];

      const analysis = analyzeAndRecommend(usersData, {variableName: "usersData"});

      assert.ok(analysis, "Should analyze user's data");

      const chartResult = chartFrom(usersData, {variableName: "usersData"});

      assert.ok(chartResult, "Should generate chart codes");

      const barCode = chartResult.getCode("bar");

      assert.ok(barCode, "Should have bar chart code");
      assert.ok(barCode.plot.includes("usersData"), "Should use correct variable name");
    });

    it("should generate valid code for all chart types", async () => {
      const {chartFrom} = await import("../../../src/client/stdlib/chartHelpers.js");

      const data = [
        {x: 1, y: 2, z: 100},
        {x: 2, y: 4, z: 200},
        {x: 3, y: 6, z: 300}
      ];

      const result = chartFrom(data, {variableName: "data"});

      const allCodes = result.getAllCodes();

      allCodes.forEach((code) => {
        assert.ok(code.plot.length > 0, "Plot code should not be empty");
        assert.ok(code.vegaLite.length > 0, "Vega-Lite code should not be empty");

        try {
          new Function(`const Plot = {dot: () => ({}), plot: () => ({}), barY: () => ({}), lineY: () => ({}), rectY: () => ({}), binX: () => ({}), linearRegressionY: () => ({})}; ${code.plot}`);
          assert.ok(true, `Plot code for ${code.type} should be valid JavaScript`);
        } catch (error) {
          assert.fail(`Plot code for ${code.type} should be valid: ${error}`);
        }

        try {
          JSON.parse(code.vegaLite);
          assert.ok(true, `Vega-Lite code for ${code.type} should be valid JSON`);
        } catch (error) {
          if (code.type !== "summary") {
            assert.fail(`Vega-Lite code for ${code.type} should be valid JSON: ${error}`);
          }
        }
      });
    });
  });

  describe("Integration with stdlib exports", () => {
    it("should export all functions from stdlib", async () => {
      const stdlib = await import("../../../src/client/stdlib.js");

      assert.ok(stdlib.chartFrom, "Should export chartFrom");
      assert.ok(stdlib.quickChart, "Should export quickChart");
      assert.ok(stdlib.analyzeAndRecommend, "Should export analyzeAndRecommend");
      assert.ok(stdlib.discoverFromRegistry, "Should export discoverFromRegistry");
      assert.ok(stdlib.dataToChart, "Should export dataToChart");
      assert.ok(stdlib.discoverAndShowCharts, "Should export discoverAndShowCharts");
      assert.ok(stdlib.analyzeDataset, "Should export analyzeDataset");
      assert.ok(stdlib.recommendCharts, "Should export recommendCharts");
      assert.ok(stdlib.createDataToChartPanel, "Should export createDataToChartPanel");
      assert.ok(stdlib.analyzeField, "Should export analyzeField");
    });

    it("should work with stdlib imports", async () => {
      const {chartFrom} = await import("../../../src/client/stdlib.js");

      const result = chartFrom(testData);

      assert.ok(result, "Should work when imported from stdlib");
    });
  });

  function waitFor(predicate: () => boolean, timeout = 2000) {
    return new Promise<void>((resolve, reject) => {
      const startTime = Date.now();
      const check = () => {
        if (predicate()) {
          resolve();
        } else if (Date.now() - startTime > timeout) {
          reject(new Error("Timeout waiting for condition"));
        } else {
          setTimeout(check, 50);
        }
      };
      check();
    });
  }
});
