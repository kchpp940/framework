import assert from "node:assert";
import {JSDOM} from "jsdom";

describe("Data to Chart - Real Page Level Test", () => {
  let dom: any;
  let window: any;
  let document: any;
  let originalGlobals: Record<string, any> = {};

  const testData = [
    {name: "Alice", age: 25, score: 95.5, active: true},
    {name: "Bob", age: 30, score: 85.0, active: false},
    {name: "Charlie", age: 35, score: 90.5, active: true},
    {name: "Alice", age: 25, score: 88.0, active: true}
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
        writeText: async (text: string) => Promise.resolve()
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

  describe("Full Integration Workflow", () => {
    it("should work with real page pattern: Inputs.table entry", async () => {
      const {table} = await import("../../../src/client/stdlib/table.js");

      const pageData = [
        {month: "Jan", sales: 1200, expenses: 800},
        {month: "Feb", sales: 1500, expenses: 950},
        {month: "Mar", sales: 1800, expenses: 1100}
      ];

      const tableEl = table(pageData, {
        dataVariableName: "pageData"
      });
      document.body.appendChild(tableEl);

      await waitFor(() => document.querySelector(".observablehq-table-chart-button"));

      const chartButton = document.querySelector(".observablehq-table-chart-button")!;
      assert.ok(chartButton, "Should have Data to Chart button");
      assert.ok(chartButton.textContent?.includes("Data to Chart"), "Button should have correct text");

      const clickEvent = new window.MouseEvent("click", {bubbles: true, cancelable: true});
      chartButton.dispatchEvent(clickEvent);

      await waitFor(() => document.querySelector(".observablehq-data-to-chart-panel"));

      const panel = document.querySelector(".observablehq-data-to-chart-panel")!;
      assert.ok(panel, "Should open data to chart panel");

      const tabs = panel.querySelectorAll(".observablehq-chart-tab");
      assert.ok(tabs.length > 0, "Should have chart tabs");

      const tabTypes = Array.from(tabs).map((tab) => tab.getAttribute("data-type"));
      assert.ok(tabTypes.includes("scatter"), "Should have scatter plot");
      assert.ok(tabTypes.includes("bar"), "Should have bar chart");
      assert.ok(tabTypes.includes("histogram"), "Should have histogram");
      assert.ok(tabTypes.includes("summary"), "Should have summary");

      const firstTab = tabs[0];
      assert.ok(firstTab.classList.contains("active"), "First tab should be active");
    });

    it("should work with real page pattern: chartFrom entry", async () => {
      const {chartFrom} = await import("../../../src/client/stdlib/chartHelpers.js");

      const pageData = [
        {x: 1, y: 2, z: 100},
        {x: 2, y: 4, z: 200},
        {x: 3, y: 6, z: 300},
        {x: 4, y: 8, z: 400}
      ];

      const result = chartFrom(pageData, {variableName: "pageData"});

      assert.ok(result, "Should return result");
      assert.ok(result.analysis, "Should have analysis");
      assert.strictEqual(result.analysis.totalRows, 4, "Should have correct row count");
      assert.ok(result.recommendations, "Should have recommendations");
      assert.ok(result.recommendations.length > 0, "Should have at least one recommendation");

      const panel = result.show();
      assert.ok(panel, "Should show panel");
      assert.ok(panel.classList.contains("observablehq-data-to-chart-panel"), "Should have correct class");

      const inDOM = document.querySelector(".observablehq-data-to-chart-panel");
      assert.ok(inDOM, "Panel should be in DOM");
    });

    it("should work with real page pattern: quickChart entry", async () => {
      const {quickChart} = await import("../../../src/client/stdlib/chartHelpers.js");

      const timeSeriesData = [
        {date: new Date("2024-01-01"), value: 100},
        {date: new Date("2024-02-01"), value: 120},
        {date: new Date("2024-03-01"), value: 90}
      ];

      const codes = quickChart(timeSeriesData, "line", {
        variableName: "timeSeriesData"
      });

      assert.ok(codes, "Should return codes");
      assert.ok(codes.plot, "Should have Plot code");
      assert.ok(codes.vegaLite, "Should have Vega-Lite code");

      assert.ok(codes.plot.includes("timeSeriesData"), "Plot code should use variable name");
      assert.ok(codes.plot.includes("Plot.lineY"), "Should use Plot.lineY for line chart");

      try {
        JSON.parse(codes.vegaLite);
        assert.ok(true, "Vega-Lite code should be valid JSON");
      } catch (error) {
        assert.fail("Vega-Lite code should be valid JSON");
      }
    });
  });

  describe("Panel Interaction Tests", () => {
    it("should switch between chart tabs and update content", async () => {
      const {createDataToChartPanel} = await import("../../../src/client/stdlib/dataToChartPanel.js");

      const panel = createDataToChartPanel(testData);
      document.body.appendChild(panel);

      const tabs = panel.querySelectorAll(".observablehq-chart-tab");
      assert.ok(tabs.length >= 3, "Should have at least 3 tabs");

      const firstTab = tabs[0] as HTMLElement;
      const secondTab = tabs[1] as HTMLElement;
      const thirdTab = tabs[2] as HTMLElement;

      assert.ok(firstTab.classList.contains("active"), "First tab should be active initially");

      const getPlotCodeContent = () => {
        const codeBlock = panel.querySelector(".observablehq-code-block-plot .observablehq-code-content");
        return codeBlock?.textContent || "";
      };

      const firstContent = getPlotCodeContent();
      assert.ok(firstContent.length > 0, "Should have code content");

      const clickEvent = new window.MouseEvent("click", {bubbles: true, cancelable: true});
      secondTab.dispatchEvent(clickEvent);

      assert.ok(!firstTab.classList.contains("active"), "First tab should not be active");
      assert.ok(secondTab.classList.contains("active"), "Second tab should be active");

      const secondContent = getPlotCodeContent();
      assert.notStrictEqual(firstContent, secondContent, "Content should change after switching tabs");

      thirdTab.dispatchEvent(clickEvent);
      assert.ok(!secondTab.classList.contains("active"), "Second tab should not be active");
      assert.ok(thirdTab.classList.contains("active"), "Third tab should be active");

      const thirdContent = getPlotCodeContent();
      assert.notStrictEqual(secondContent, thirdContent, "Content should change again");
    });

    it("should copy Plot code to clipboard", async () => {
      const {createDataToChartPanel} = await import("../../../src/client/stdlib/dataToChartPanel.js");

      const panel = createDataToChartPanel(testData);
      document.body.appendChild(panel);

      let copiedText = "";
      let copyCount = 0;

      Object.defineProperty(window.navigator, "clipboard", {
        value: {
          writeText: async (text: string) => {
            copiedText = text;
            copyCount++;
            return Promise.resolve();
          }
        },
        writable: true,
        configurable: true
      });

      const plotCopyButton = panel.querySelector(".observablehq-copy-button-plot")!;
      assert.ok(plotCopyButton, "Should have Plot copy button");

      const clickEvent = new window.MouseEvent("click", {bubbles: true, cancelable: true});
      plotCopyButton.dispatchEvent(clickEvent);

      await new Promise((resolve) => setTimeout(resolve, 100));

      assert.strictEqual(copyCount, 1, "Should call clipboard.writeText once");
      assert.ok(copiedText.includes("Plot"), "Copied text should contain Plot code");
      assert.ok(copiedText.includes("data"), "Copied text should reference data");

      assert.ok(plotCopyButton.classList.contains("copied"), "Button should have copied class");
      assert.ok(plotCopyButton.textContent?.includes("Copied!"), "Button should show copied state");
    });

    it("should copy Vega-Lite code to clipboard", async () => {
      const {createDataToChartPanel} = await import("../../../src/client/stdlib/dataToChartPanel.js");

      const panel = createDataToChartPanel(testData);
      document.body.appendChild(panel);

      let copiedText = "";

      Object.defineProperty(window.navigator, "clipboard", {
        value: {
          writeText: async (text: string) => {
            copiedText = text;
            return Promise.resolve();
          }
        },
        writable: true,
        configurable: true
      });

      const vegaCopyButton = panel.querySelector(".observablehq-copy-button-vega")!;
      assert.ok(vegaCopyButton, "Should have Vega-Lite copy button");

      const clickEvent = new window.MouseEvent("click", {bubbles: true, cancelable: true});
      vegaCopyButton.dispatchEvent(clickEvent);

      await new Promise((resolve) => setTimeout(resolve, 100));

      assert.ok(copiedText.length > 0, "Should copy something");

      try {
        const spec = JSON.parse(copiedText);
        assert.ok(spec, "Copied text should be valid JSON");
        assert.ok(spec.$schema || spec.mark || spec.hconcat, "Should have Vega-Lite structure");
      } catch (error) {
        assert.fail("Copied text should be valid JSON");
      }

      assert.ok(vegaCopyButton.classList.contains("copied"), "Button should have copied class");
    });

    it("should show chart descriptions", async () => {
      const {createDataToChartPanel} = await import("../../../src/client/stdlib/dataToChartPanel.js");

      const panel = createDataToChartPanel(testData);
      document.body.appendChild(panel);

      const tabs = panel.querySelectorAll(".observablehq-chart-tab");
      assert.ok(tabs.length > 0);

      for (const tab of tabs) {
        const clickEvent = new window.MouseEvent("click", {bubbles: true, cancelable: true});
        tab.dispatchEvent(clickEvent);

        const description = panel.querySelector(".observablehq-chart-description");
        assert.ok(description, "Should have chart description");
        assert.ok(description.textContent?.length > 0, "Description should not be empty");
      }
    });
  });

  describe("Code Execution Validation", () => {
    it("should generate valid Plot code that can be executed", async () => {
      const {chartFrom} = await import("../../../src/client/stdlib/chartHelpers.js");

      const data = [
        {x: 1, y: 2},
        {x: 2, y: 4},
        {x: 3, y: 6}
      ];

      const result = chartFrom(data, {variableName: "myData"});
      const scatterCode = result.getCode("scatter");

      assert.ok(scatterCode, "Should have scatter code");

      const mockPlot = {
        dot: () => ({mark: "dot"}),
        plot: () => ({chart: true}),
        linearRegressionY: () => ({mark: "regression"})
      };

      try {
        const code = `
          const Plot = ${JSON.stringify(mockPlot)};
          const myData = ${JSON.stringify(data)};
          ${scatterCode.plot}
        `;

        new Function("Plot", "myData", `return ${scatterCode.plot}`)(mockPlot, data);
        assert.ok(true, "Plot code should be executable");
      } catch (error) {
        assert.fail(`Plot code should be executable: ${error}`);
      }
    });

    it("should generate valid Vega-Lite JSON that can be parsed", async () => {
      const {chartFrom} = await import("../../../src/client/stdlib/chartHelpers.js");

      const data = [
        {category: "A", value: 10},
        {category: "B", value: 20},
        {category: "C", value: 30}
      ];

      const result = chartFrom(data, {variableName: "chartData"});
      const barCode = result.getCode("bar");

      assert.ok(barCode, "Should have bar code");

      try {
        const spec = JSON.parse(barCode.vegaLite);
        assert.ok(spec, "Should parse as JSON");

        assert.ok(spec.data, "Should have data property");
        assert.strictEqual(spec.data.name, "chartData", "Should use correct variable name");

        assert.ok(spec.mark, "Should have mark");
        const validMarks = ["bar", "line", "point"];
        assert.ok(
          validMarks.includes(spec.mark) || typeof spec.mark === "object",
          "Should have valid mark type"
        );

        assert.ok(spec.encoding, "Should have encoding");
        assert.ok(Object.keys(spec.encoding).length > 0, "Should have at least one encoding");
      } catch (error) {
        assert.fail(`Vega-Lite code should be valid: ${error}`);
      }
    });

    it("should generate valid histogram code", async () => {
      const {chartFrom} = await import("../../../src/client/stdlib/chartHelpers.js");

      const data = [
        {value: 10},
        {value: 20},
        {value: 15},
        {value: 25},
        {value: 30}
      ];

      const result = chartFrom(data, {variableName: "values"});
      const histogramCode = result.getCode("histogram");

      assert.ok(histogramCode, "Should have histogram code");
      assert.ok(histogramCode.plot.includes("Plot.rectY"), "Should use Plot.rectY");
      assert.ok(histogramCode.plot.includes("Plot.binX"), "Should use Plot.binX");

      try {
        const mockPlot = {
          rectY: () => ({mark: "rectY"}),
          binX: () => ({transform: "binX"}),
          plot: () => ({chart: true})
        };

        new Function("Plot", "values", `return ${histogramCode.plot}`)(mockPlot, data);
        assert.ok(true, "Histogram Plot code should be executable");
      } catch (error) {
        assert.fail(`Histogram code should be executable: ${error}`);
      }
    });

    it("should generate valid line chart code for time series", async () => {
      const {chartFrom} = await import("../../../src/client/stdlib/chartHelpers.js");

      const data = [
        {date: new Date("2024-01-01"), value: 100},
        {date: new Date("2024-02-01"), value: 120},
        {date: new Date("2024-03-01"), value: 90}
      ];

      const result = chartFrom(data, {variableName: "timeData"});
      const lineCode = result.getCode("line");

      if (lineCode) {
        assert.ok(lineCode.plot.includes("Plot.lineY"), "Should use Plot.lineY");

        try {
          const mockPlot = {
            lineY: () => ({mark: "lineY"}),
            dot: () => ({mark: "dot"}),
            plot: () => ({chart: true})
          };

          new Function("Plot", "timeData", `return ${lineCode.plot}`)(mockPlot, data);
          assert.ok(true, "Line chart code should be executable");
        } catch (error) {
          assert.fail(`Line chart code should be executable: ${error}`);
        }
      }
    });
  });

  describe("Framework Module Scope Pattern", () => {
    it("should work with typical Framework module pattern", async () => {
      const {chartFrom, quickChart, discoverFromRegistry} = await import("../../../src/client/stdlib/chartHelpers.js");

      const moduleData1 = [
        {species: "Adelie", bill_length: 38.1},
        {species: "Chinstrap", bill_length: 48.0},
        {species: "Gentoo", bill_length: 47.5}
      ];

      const moduleData2 = [
        {mpg: 18, cylinders: 8},
        {mpg: 15, cylinders: 8},
        {mpg: 24, cylinders: 4}
      ];

      const result1 = chartFrom(moduleData1, {variableName: "moduleData1"});
      assert.ok(result1, "Should work with first module data");
      assert.ok(result1.recommendations.length > 0);

      const result2 = chartFrom(moduleData2, {variableName: "moduleData2"});
      assert.ok(result2, "Should work with second module data");

      const registry = {
        penguins: moduleData1,
        cars: moduleData2
      };

      const discovered = discoverFromRegistry(registry);
      assert.strictEqual(discovered.length, 2, "Should discover both datasets");

      const code = quickChart(moduleData1, "bar", {variableName: "penguins"});
      assert.ok(code, "Should get bar chart code");
      assert.ok(code.plot.includes("penguins"), "Should use correct variable name");
    });

    it("should work with data loaded from file attachment pattern", async () => {
      const {chartFrom} = await import("../../../src/client/stdlib/chartHelpers.js");

      const fileData = [
        {country: "USA", gdp: 21433226, population: 331002651},
        {country: "China", gdp: 14342903, population: 1439323776},
        {country: "Japan", gdp: 5081770, population: 126476461}
      ];

      const result = chartFrom(fileData, {variableName: "fileData"});

      assert.ok(result, "Should analyze file-like data");

      const bubbleCode = result.getCode("bubble");
      if (bubbleCode) {
        assert.ok(bubbleCode.plot.includes("Plot.dot"), "Should use Plot.dot for bubble");
        assert.ok(bubbleCode.plot.includes("r:"), "Should have size encoding");
      }

      const panel = result.show();
      assert.ok(panel, "Should show panel");

      const inDOM = document.querySelector(".observablehq-data-to-chart-panel");
      assert.ok(inDOM, "Panel should be in DOM");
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
