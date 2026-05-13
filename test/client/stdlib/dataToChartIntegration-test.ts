import assert from "node:assert";
import {JSDOM} from "jsdom";

describe("Data to Chart Integration", () => {
  let dom: any;
  let window: any;
  let document: any;
  let originalGlobals: Record<string, any> = {};

  const testData = [
    {name: "Alice", age: 25, score: 95.5, active: true, date: new Date("2024-01-01")},
    {name: "Bob", age: 30, score: 85.0, active: false, date: new Date("2024-01-02")},
    {name: "Charlie", age: 35, score: 90.5, active: true, date: new Date("2024-01-03")},
    {name: "Alice", age: 25, score: 88.0, active: true, date: new Date("2024-01-04")}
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
          console.warn(`Could not set property ${prop}`);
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

  describe("Variable Discovery", () => {
    it("should identify structured data correctly", async () => {
      const {isStructuredData} = await import("../../../src/client/stdlib/variableDiscovery.js");

      assert.ok(isStructuredData(testData), "Should recognize array of objects as structured data");
      assert.ok(!isStructuredData([]), "Should not recognize empty array as structured data");
      assert.ok(!isStructuredData([1, 2, 3]), "Should not recognize array of primitives as structured data");
      assert.ok(!isStructuredData(null), "Should not recognize null as structured data");
      assert.ok(!isStructuredData(undefined), "Should not recognize undefined as structured data");
      assert.ok(!isStructuredData({}), "Should not recognize object as structured data");
    });

    it("should discover structured data variables in global scope", async () => {
      const {discoverStructuredDataVariables} = await import("../../../src/client/stdlib/variableDiscovery.js");

      const globalScope = {
        myData: testData,
        anotherData: [{x: 1}, {x: 2}],
        notData: [1, 2, 3],
        stringVar: "hello",
        numberVar: 42
      };

      const variables = discoverStructuredDataVariables(globalScope);

      assert.strictEqual(variables.length, 2, "Should find 2 structured data variables");
      assert.ok(variables.find((v) => v.name === "myData"), "Should find myData");
      assert.ok(variables.find((v) => v.name === "anotherData"), "Should find anotherData");
      assert.ok(!variables.find((v) => v.name === "notData"), "Should not find notData");

      const myData = variables.find((v) => v.name === "myData")!;
      assert.strictEqual(myData.rowCount, 4, "Should have correct row count");
      assert.strictEqual(myData.fieldCount, 5, "Should have correct field count");
    });

    it("should handle data with columns property", async () => {
      const {discoverStructuredDataVariables} = await import("../../../src/client/stdlib/variableDiscovery.js");

      const dataWithColumns = [...testData] as any;
      dataWithColumns.columns = ["name", "age", "score", "active", "date"];

      const globalScope = {myData: dataWithColumns};
      const variables = discoverStructuredDataVariables(globalScope);

      assert.strictEqual(variables.length, 1);
      assert.strictEqual(variables[0].fieldCount, 5, "Should use columns property");
    });

    it("should return empty array for null scope", async () => {
      const {discoverStructuredDataVariables} = await import("../../../src/client/stdlib/variableDiscovery.js");

      const variables = discoverStructuredDataVariables(null as any);
      assert.deepStrictEqual(variables, [], "Should return empty array for null scope");
    });
  });

  describe("Data to Chart Button", () => {
    it("should add Data to Chart button to table", async () => {
      const {table} = await import("../../../src/client/stdlib/table.js");

      const tableEl = table(testData);
      document.body.appendChild(tableEl);

      await waitFor(() => document.querySelector(".observablehq-table-chart-button"));

      const chartButton = document.querySelector(".observablehq-table-chart-button");
      assert.ok(chartButton, "Should have Data to Chart button");
      assert.ok(chartButton.textContent?.includes("Data to Chart"), "Button should have correct text");
    });

    it("should not add button for empty data", async () => {
      const {table} = await import("../../../src/client/stdlib/table.js");

      const tableEl = table([]);
      document.body.appendChild(tableEl);

      await new Promise((resolve) => setTimeout(resolve, 200));

      const chartButton = document.querySelector(".observablehq-table-chart-button");
      assert.strictEqual(chartButton, null, "Should not have button for empty data");
    });

    it("clicking button should open data to chart panel", async () => {
      const {table} = await import("../../../src/client/stdlib/table.js");

      const tableEl = table(testData);
      document.body.appendChild(tableEl);

      await waitFor(() => document.querySelector(".observablehq-table-chart-button"));

      const chartButton = document.querySelector(".observablehq-table-chart-button")!;
      const clickEvent = new window.MouseEvent("click", {bubbles: true, cancelable: true});
      chartButton.dispatchEvent(clickEvent);

      await waitFor(() => document.querySelector(".observablehq-data-to-chart-panel"));

      const panel = document.querySelector(".observablehq-data-to-chart-panel");
      assert.ok(panel, "Should open data to chart panel");

      const header = panel.querySelector("h3");
      assert.ok(header?.textContent?.includes("Data to Chart"), "Panel should have correct title");
    });
  });

  describe("Panel Navigation", () => {
    it("should show chart tabs with correct types", async () => {
      const {createDataToChartPanel} = await import("../../../src/client/stdlib/dataToChartPanel.js");

      const panel = createDataToChartPanel(testData);
      document.body.appendChild(panel);

      const tabs = panel.querySelectorAll(".observablehq-chart-tab");
      assert.ok(tabs.length > 0, "Should have chart tabs");

      const tabTypes = Array.from(tabs).map((tab) => tab.getAttribute("data-type"));
      assert.ok(tabTypes.includes("scatter"), "Should have scatter plot tab");
      assert.ok(tabTypes.includes("bar"), "Should have bar chart tab");
      assert.ok(tabTypes.includes("histogram"), "Should have histogram tab");
      assert.ok(tabTypes.includes("summary"), "Should have summary tab");
    });

    it("should have active tab by default", async () => {
      const {createDataToChartPanel} = await import("../../../src/client/stdlib/dataToChartPanel.js");

      const panel = createDataToChartPanel(testData);
      document.body.appendChild(panel);

      const activeTab = panel.querySelector(".observablehq-chart-tab.active");
      assert.ok(activeTab, "Should have an active tab");
    });

    it("clicking tab should switch active state", async () => {
      const {createDataToChartPanel} = await import("../../../src/client/stdlib/dataToChartPanel.js");

      const panel = createDataToChartPanel(testData);
      document.body.appendChild(panel);

      const tabs = panel.querySelectorAll(".observablehq-chart-tab");
      assert.ok(tabs.length >= 2, "Should have at least 2 tabs");

      const firstTab = tabs[0];
      const secondTab = tabs[1];

      assert.ok(firstTab.classList.contains("active"), "First tab should be active initially");
      assert.ok(!secondTab.classList.contains("active"), "Second tab should not be active initially");

      const clickEvent = new window.MouseEvent("click", {bubbles: true, cancelable: true});
      secondTab.dispatchEvent(clickEvent);

      assert.ok(!firstTab.classList.contains("active"), "First tab should not be active after clicking second");
      assert.ok(secondTab.classList.contains("active"), "Second tab should be active after clicking");
    });

    it("switching tabs should update code content", async () => {
      const {createDataToChartPanel} = await import("../../../src/client/stdlib/dataToChartPanel.js");

      const panel = createDataToChartPanel(testData);
      document.body.appendChild(panel);

      const tabs = panel.querySelectorAll(".observablehq-chart-tab");
      assert.ok(tabs.length >= 2, "Should have at least 2 tabs");

      const getCodeContent = () => {
        const codeBlocks = panel.querySelectorAll(".observablehq-code-content");
        return Array.from(codeBlocks).map((block) => block.textContent);
      };

      const firstContent = getCodeContent();

      const clickEvent = new window.MouseEvent("click", {bubbles: true, cancelable: true});
      tabs[1].dispatchEvent(clickEvent);

      const secondContent = getCodeContent();

      assert.notDeepStrictEqual(firstContent, secondContent, "Code content should change when switching tabs");
    });
  });

  describe("Code Copy Functionality", () => {
    it("should have copy buttons for both Plot and Vega-Lite", async () => {
      const {createDataToChartPanel} = await import("../../../src/client/stdlib/dataToChartPanel.js");

      const panel = createDataToChartPanel(testData);
      document.body.appendChild(panel);

      const copyButtons = panel.querySelectorAll(".observablehq-copy-button");
      assert.strictEqual(copyButtons.length, 2, "Should have 2 copy buttons");

      const plotButton = panel.querySelector(".observablehq-copy-button-plot");
      const vegaButton = panel.querySelector(".observablehq-copy-button-vega");

      assert.ok(plotButton, "Should have Plot copy button");
      assert.ok(vegaButton, "Should have Vega-Lite copy button");
    });

    it("clicking copy button should copy Plot code", async () => {
      const {createDataToChartPanel, getCodeFromButton} = await import("../../../src/client/stdlib/dataToChartPanel.js");

      const panel = createDataToChartPanel(testData);
      document.body.appendChild(panel);

      let clipboardText = "";
      let clipboardCalled = false;

      window.navigator.clipboard.writeText = async (text: string) => {
        clipboardCalled = true;
        clipboardText = text;
        return Promise.resolve();
      };

      const plotButton = panel.querySelector(".observablehq-copy-button-plot")!;
      const clickEvent = new window.MouseEvent("click", {bubbles: true, cancelable: true});
      plotButton.dispatchEvent(clickEvent);

      await new Promise((resolve) => setTimeout(resolve, 100));

      assert.ok(clipboardCalled, "Should call clipboard.writeText");
      assert.ok(clipboardText.includes("Plot"), "Clipboard should contain Plot code");
    });

    it("clicking copy button should copy Vega-Lite code", async () => {
      const {createDataToChartPanel} = await import("../../../src/client/stdlib/dataToChartPanel.js");

      const panel = createDataToChartPanel(testData);
      document.body.appendChild(panel);

      let clipboardText = "";
      let clipboardCalled = false;

      window.navigator.clipboard.writeText = async (text: string) => {
        clipboardCalled = true;
        clipboardText = text;
        return Promise.resolve();
      };

      const vegaButton = panel.querySelector(".observablehq-copy-button-vega")!;
      const clickEvent = new window.MouseEvent("click", {bubbles: true, cancelable: true});
      vegaButton.dispatchEvent(clickEvent);

      await new Promise((resolve) => setTimeout(resolve, 100));

      assert.ok(clipboardCalled, "Should call clipboard.writeText");
      assert.ok(clipboardText.includes("$schema") || clipboardText.includes("mark"), "Clipboard should contain Vega-Lite JSON");
    });

    it("should show copied state after successful copy", async () => {
      const {createDataToChartPanel} = await import("../../../src/client/stdlib/dataToChartPanel.js");

      const panel = createDataToChartPanel(testData);
      document.body.appendChild(panel);

      window.navigator.clipboard.writeText = async () => Promise.resolve();

      const copyButton = panel.querySelector(".observablehq-copy-button-plot")!;
      const clickEvent = new window.MouseEvent("click", {bubbles: true, cancelable: true});
      copyButton.dispatchEvent(clickEvent);

      await new Promise((resolve) => setTimeout(resolve, 50));

      assert.ok(copyButton.classList.contains("copied"), "Button should have copied class");
      assert.ok(copyButton.textContent?.includes("Copied!"), "Button should show Copied! text");
    });
  });

  describe("Generated Code Validation", () => {
    it("should generate valid Plot code for scatter plot", async () => {
      const {analyzeDataset, recommendCharts} = await import("../../../src/client/stdlib/fieldAnalyzer.js");

      const analysis = analyzeDataset(testData);
      const recommendations = recommendCharts(analysis!, "data");

      const scatter = recommendations.find((r) => r.type === "scatter");
      assert.ok(scatter, "Should have scatter plot recommendation");

      const plotCode = scatter.plotCode;
      assert.ok(plotCode.includes("Plot.dot"), "Should use Plot.dot for scatter");
      assert.ok(plotCode.includes("x:"), "Should have x encoding");
      assert.ok(plotCode.includes("y:"), "Should have y encoding");
      assert.ok(plotCode.includes("data"), "Should reference data variable");

      try {
        new Function(`const Plot = {dot: () => ({}), plot: () => ({}), linearRegressionY: () => ({})}; ${plotCode}`);
        assert.ok(true, "Plot code should be syntactically valid");
      } catch (error) {
        assert.fail(`Plot code should be valid JavaScript: ${error}`);
      }
    });

    it("should generate valid Plot code for bar chart", async () => {
      const {analyzeDataset, recommendCharts} = await import("../../../src/client/stdlib/fieldAnalyzer.js");

      const analysis = analyzeDataset(testData);
      const recommendations = recommendCharts(analysis!, "data");

      const bar = recommendations.find((r) => r.type === "bar");
      assert.ok(bar, "Should have bar chart recommendation");

      const plotCode = bar.plotCode;
      assert.ok(plotCode.includes("Plot.barY"), "Should use Plot.barY for bar chart");

      try {
        new Function(`const Plot = {barY: () => ({}), plot: () => ({})}; ${plotCode}`);
        assert.ok(true, "Bar chart code should be syntactically valid");
      } catch (error) {
        assert.fail(`Bar chart code should be valid JavaScript: ${error}`);
      }
    });

    it("should generate valid Plot code for line chart", async () => {
      const {analyzeDataset, recommendCharts} = await import("../../../src/client/stdlib/fieldAnalyzer.js");

      const analysis = analyzeDataset(testData);
      const recommendations = recommendCharts(analysis!, "data");

      const line = recommendations.find((r) => r.type === "line");
      assert.ok(line, "Should have line chart recommendation");

      const plotCode = line.plotCode;
      assert.ok(plotCode.includes("Plot.lineY"), "Should use Plot.lineY for line chart");

      try {
        new Function(`const Plot = {lineY: () => ({}), dot: () => ({}), plot: () => ({})}; ${plotCode}`);
        assert.ok(true, "Line chart code should be syntactically valid");
      } catch (error) {
        assert.fail(`Line chart code should be valid JavaScript: ${error}`);
      }
    });

    it("should generate valid Plot code for histogram", async () => {
      const {analyzeDataset, recommendCharts} = await import("../../../src/client/stdlib/fieldAnalyzer.js");

      const analysis = analyzeDataset(testData);
      const recommendations = recommendCharts(analysis!, "data");

      const histogram = recommendations.find((r) => r.type === "histogram");
      assert.ok(histogram, "Should have histogram recommendation");

      const plotCode = histogram.plotCode;
      assert.ok(plotCode.includes("Plot.rectY"), "Should use Plot.rectY for histogram");
      assert.ok(plotCode.includes("Plot.binX"), "Should use Plot.binX for histogram");

      try {
        new Function(`const Plot = {rectY: () => ({}), binX: () => ({}), plot: () => ({})}; ${plotCode}`);
        assert.ok(true, "Histogram code should be syntactically valid");
      } catch (error) {
        assert.fail(`Histogram code should be valid JavaScript: ${error}`);
      }
    });

    it("should generate valid Vega-Lite JSON for all chart types", async () => {
      const {analyzeDataset, recommendCharts} = await import("../../../src/client/stdlib/fieldAnalyzer.js");

      const analysis = analyzeDataset(testData);
      const recommendations = recommendCharts(analysis!, "data");

      for (const rec of recommendations) {
        if (rec.type === "summary") continue;

        try {
          const spec = JSON.parse(rec.vegaLiteCode);
          assert.ok(spec, `Should parse ${rec.type} Vega-Lite code as JSON`);
          assert.ok(spec.$schema || spec.note || spec.hconcat, `Should have valid Vega-Lite structure for ${rec.type}`);

          if (spec.mark) {
            const validMarks = ["bar", "line", "point"];
            assert.ok(
              validMarks.includes(spec.mark) || typeof spec.mark === "object",
              `Should have valid mark type for ${rec.type}`
            );
          }

          if (spec.encoding) {
            const encodings = Object.keys(spec.encoding);
            assert.ok(encodings.length > 0, `Should have at least one encoding for ${rec.type}`);
          }
        } catch (error) {
          assert.fail(`Vega-Lite code for ${rec.type} should be valid JSON: ${error}`);
        }
      }
    });

    it("should use custom variable name in generated code", async () => {
      const {analyzeDataset, recommendCharts} = await import("../../../src/client/stdlib/fieldAnalyzer.js");

      const customVarName = "penguinsData";
      const analysis = analyzeDataset(testData);
      const recommendations = recommendCharts(analysis!, customVarName);

      for (const rec of recommendations) {
        assert.ok(rec.plotCode.includes(customVarName), `Plot code should reference ${customVarName}`);

        if (rec.type !== "summary") {
          const spec = JSON.parse(rec.vegaLiteCode);
          if (spec.data) {
            assert.strictEqual(spec.data.name, customVarName, `Vega-Lite should use ${customVarName}`);
          }
        }
      }
    });

    it("should escape field names with spaces", async () => {
      const {analyzeDataset, recommendCharts} = await import("../../../src/client/stdlib/fieldAnalyzer.js");

      const dataWithSpaces = [
        {"Field Name": 10, "Another Field": 20},
        {"Field Name": 20, "Another Field": 30}
      ];

      const analysis = analyzeDataset(dataWithSpaces);
      const recommendations = recommendCharts(analysis!, "data");

      const scatter = recommendations.find((r) => r.type === "scatter");
      assert.ok(scatter, "Should have scatter plot recommendation");

      assert.ok(scatter.plotCode.includes('"Field Name"'), "Should escape field names in Plot code");
      assert.ok(scatter.plotCode.includes('"Another Field"'), "Should escape all field names");

      const vegaSpec = JSON.parse(scatter.vegaLiteCode);
      assert.ok(vegaSpec.encoding.x.field === "Field Name", "Vega-Lite should use field name");
      assert.ok(vegaSpec.encoding.y.field === "Another Field", "Vega-Lite should use second field name");
    });
  });

  describe("Variable Discovery Panel", () => {
    it("should create variable discovery panel with variables", async () => {
      const {createVariableDiscoveryPanel} = await import("../../../src/client/stdlib/variableDiscovery.js");

      const variables = [
        {name: "myData", value: testData, rowCount: 4, fieldCount: 5},
        {name: "otherData", value: [{x: 1}], rowCount: 1, fieldCount: 1}
      ];

      const panel = createVariableDiscoveryPanel(variables, null);
      document.body.appendChild(panel);

      assert.ok(panel.classList.contains("observablehq-variable-discovery-panel"), "Should have correct class");

      const variableItems = panel.querySelectorAll(".observablehq-variable-item");
      assert.strictEqual(variableItems.length, 2, "Should have 2 variable items");

      const firstItem = variableItems[0];
      assert.ok(firstItem.textContent?.includes("myData"), "Should show variable name");
      assert.ok(firstItem.textContent?.includes("4 rows"), "Should show row count");
    });

    it("should show empty state when no variables found", async () => {
      const {createVariableDiscoveryPanel} = await import("../../../src/client/stdlib/variableDiscovery.js");

      const panel = createVariableDiscoveryPanel([], null);
      document.body.appendChild(panel);

      const emptyState = panel.querySelector(".observablehq-variable-discovery-empty");
      assert.ok(emptyState, "Should show empty state");
      assert.ok(emptyState.textContent?.includes("No structured data variables"), "Should show correct message");
    });

    it("clicking variable should trigger callback", async () => {
      const {createVariableDiscoveryPanel} = await import("../../../src/client/stdlib/variableDiscovery.js");

      let selectedVariable: any = null;
      const onSelect = (variable: any) => {
        selectedVariable = variable;
      };

      const variables = [{name: "myData", value: testData, rowCount: 4, fieldCount: 5}];
      const panel = createVariableDiscoveryPanel(variables, onSelect);
      document.body.appendChild(panel);

      const variableItem = panel.querySelector(".observablehq-variable-item")!;
      const clickEvent = new window.MouseEvent("click", {bubbles: true, cancelable: true});
      variableItem.dispatchEvent(clickEvent);

      assert.ok(selectedVariable, "Should trigger callback");
      assert.strictEqual(selectedVariable.name, "myData", "Should pass correct variable");
    });
  });

  describe("Unified Data to Chart API", () => {
    it("should work with direct data input", async () => {
      const {dataToChart} = await import("../../../src/client/stdlib/dataToChart.js");

      const result = dataToChart(testData);

      assert.ok(result, "Should return result");
      assert.ok(result.analysis, "Should have analysis");
      assert.ok(result.recommendations, "Should have recommendations");
      assert.ok(result.panel, "Should have panel");
      assert.ok(result.recommendations.length > 0, "Should have at least one recommendation");
    });

    it("should work with variable name and global scope", async () => {
      const {dataToChart} = await import("../../../src/client/stdlib/dataToChart.js");

      const globalScope = {myCustomData: testData};
      const result = dataToChart("myCustomData", {globalScope});

      assert.ok(result, "Should return result for variable name");
      assert.ok(result.analysis.totalRows === 4, "Should analyze correct data");
    });

    it("should throw error for non-existent variable", async () => {
      const {dataToChart} = await import("../../../src/client/stdlib/dataToChart.js");

      assert.throws(
        () => dataToChart("nonExistent", {globalScope: {}}),
        /Variable "nonExistent" not found/,
        "Should throw error for non-existent variable"
      );
    });

    it("should throw error for invalid input", async () => {
      const {dataToChart} = await import("../../../src/client/stdlib/dataToChart.js");

      assert.throws(
        () => dataToChart(42 as any),
        /Invalid input/,
        "Should throw error for invalid input type"
      );
    });

    it("should call onCodeGenerated callback", async () => {
      const {dataToChart} = await import("../../../src/client/stdlib/dataToChart.js");

      const generatedCodes: any[] = [];
      const onCodeGenerated = (type: string, codes: any) => {
        generatedCodes.push({type, codes});
      };

      dataToChart(testData, {onCodeGenerated});

      assert.ok(generatedCodes.length > 0, "Should call callback for each chart type");
      assert.ok(generatedCodes[0].codes.plotCode, "Should pass Plot code");
      assert.ok(generatedCodes[0].codes.vegaLiteCode, "Should pass Vega-Lite code");
    });

    it("should auto-select single variable", async () => {
      const {discoverAndShowCharts} = await import("../../../src/client/stdlib/dataToChart.js");

      const globalScope = {onlyData: testData};
      const result = discoverAndShowCharts(globalScope);

      assert.ok(result, "Should return result for single variable");
      assert.ok(result.classList?.contains("observablehq-data-to-chart-panel"), "Should return chart panel");
    });

    it("should show variable selection for multiple variables", async () => {
      const {discoverAndShowCharts} = await import("../../../src/client/stdlib/dataToChart.js");

      const globalScope = {
        data1: testData,
        data2: [{x: 1}, {x: 2}]
      };
      const result = discoverAndShowCharts(globalScope);

      assert.ok(result, "Should return result");
      assert.ok(
        result.classList?.contains("observablehq-variable-discovery-panel"),
        "Should return variable discovery panel for multiple variables"
      );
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
