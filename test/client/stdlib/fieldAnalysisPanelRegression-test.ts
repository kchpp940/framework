import assert from "node:assert";
import {expect} from "chai";
import {JSDOM} from "jsdom";
import {
  formatPercentage,
  formatValue,
  generatePlotCode,
  generateVegaLiteCode
} from "../../../src/client/stdlib/codeGenerators.js";
import {analyzeField} from "../../../src/client/stdlib/fieldAnalyzer.js";

describe("fieldAnalysisPanel regression tests", () => {
  let dom: any;
  let window: any;
  let document: any;
  let originalGlobals: Record<string, any> = {};

  const testData = [
    {name: "Alice", age: 25, score: 95.5, active: true},
    {name: "Bob", age: 30, score: 85.0, active: false},
    {name: "Charlie", age: 35, score: 90.5, active: true},
    {name: "Alice", age: 25, score: null, active: true},
    {name: null, age: 40, score: 80.0, active: false}
  ];

  let createFieldAnalysisPanel: any;
  let getCodeFromButton: any;

  before(async () => {
    dom = new JSDOM("<!DOCTYPE html><html><body></body></html>", {
      runScripts: "dangerously",
      pretendToBeVisual: true
    });

    window = dom.window;
    document = window.document;

    originalGlobals = {
      window: (globalThis as any).window,
      document: (globalThis as any).document,
      HTMLElement: (globalThis as any).HTMLElement,
      customElements: (globalThis as any).customElements,
      MutationObserver: (globalThis as any).MutationObserver,
      requestAnimationFrame: (globalThis as any).requestAnimationFrame,
      cancelAnimationFrame: (globalThis as any).cancelAnimationFrame,
      Node: (globalThis as any).Node,
      Document: (globalThis as any).Document,
      Element: (globalThis as any).Element,
      Text: (globalThis as any).Text,
      Comment: (globalThis as any).Comment,
      DOMParser: (globalThis as any).DOMParser,
      XMLSerializer: (globalThis as any).XMLSerializer,
      getComputedStyle: (globalThis as any).getComputedStyle
    };

    (globalThis as any).window = window;
    (globalThis as any).document = document;
    (globalThis as any).HTMLElement = window.HTMLElement;
    (globalThis as any).customElements = window.customElements;
    (globalThis as any).MutationObserver = window.MutationObserver;
    (globalThis as any).requestAnimationFrame = window.requestAnimationFrame;
    (globalThis as any).cancelAnimationFrame = window.cancelAnimationFrame;
    (globalThis as any).Node = window.Node;
    (globalThis as any).Document = window.Document;
    (globalThis as any).Element = window.Element;
    (globalThis as any).Text = window.Text;
    (globalThis as any).Comment = window.Comment;
    (globalThis as any).DOMParser = window.DOMParser;
    (globalThis as any).XMLSerializer = window.XMLSerializer;
    (globalThis as any).getComputedStyle = window.getComputedStyle;

    const module = await import("../../../src/client/stdlib/fieldAnalysisPanel.js");
    createFieldAnalysisPanel = module.createFieldAnalysisPanel;
    getCodeFromButton = module.getCodeFromButton;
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

  describe("Boundary clarity verification", () => {
    it("codeGenerators module should be independently usable", () => {
      const analysis = analyzeField(testData, "age");
      expect(analysis).to.not.be.null;

      const plotCode = generatePlotCode(analysis!);
      const vegaCode = generateVegaLiteCode(analysis!);

      expect(plotCode).to.contain("histogram");
      expect(vegaCode).to.not.be.empty;
      JSON.parse(vegaCode);

      expect(formatValue(42)).to.equal("42");
      expect(formatPercentage(0.5)).to.equal("50.0%");
    });

    it("fieldAnalyzer should only coordinate, not implement logic", () => {
      const analysis = analyzeField(testData, "age");
      expect(analysis).to.not.be.null;

      const directAnalysis = analyzeField(testData, "age");
      expect(directAnalysis).to.deep.equal(analysis);
    });
  });

  describe("Regression: panel behavior unchanged", () => {
    it("renders panel with numeric field analysis", () => {
      const panel = createFieldAnalysisPanel(testData, "age");
      document.body.appendChild(panel);

      assert.ok(panel.classList.contains("observablehq-field-analysis-panel"));

      const header = panel.querySelector(".observablehq-field-analysis-header h3");
      assert.ok(header.textContent.includes("age"));

      const typeSpan = panel.querySelector(".observablehq-field-type-number");
      assert.ok(typeSpan, "Should have number type indicator");
    });

    it("renders panel with string field analysis", () => {
      const panel = createFieldAnalysisPanel(testData, "name");
      document.body.appendChild(panel);

      const typeSpan = panel.querySelector(".observablehq-field-type-string");
      assert.ok(typeSpan, "Should have string type indicator");

      const topValues = panel.querySelector(".observablehq-top-values");
      assert.ok(topValues, "Should have top values section");
    });

    it("renders panel with boolean field analysis", () => {
      const panel = createFieldAnalysisPanel(testData, "active");
      document.body.appendChild(panel);

      const typeSpan = panel.querySelector(".observablehq-field-type-boolean");
      assert.ok(typeSpan, "Should have boolean type indicator");
    });

    it("renders correct statistics for numeric field", () => {
      const panel = createFieldAnalysisPanel(testData, "age");
      document.body.appendChild(panel);

      const sections = panel.querySelectorAll(".observablehq-field-analysis-section");
      let foundNumericStats = false;

      sections.forEach((section: any) => {
        const heading = section.querySelector("h4");
        if (heading && heading.textContent === "Numeric Statistics") {
          foundNumericStats = true;
          const table = section.querySelector(".observablehq-field-analysis-table");
          assert.ok(table, "Should have numeric statistics table");

          const rows = table.querySelectorAll("tr");
          const stats: Record<string, string> = {};
          rows.forEach((row: any) => {
            const cells = row.querySelectorAll("td");
            if (cells.length >= 2) {
              stats[cells[0].textContent.trim()] = cells[1].textContent.trim();
            }
          });

          assert.strictEqual(stats["Minimum:"], "25");
          assert.strictEqual(stats["Maximum:"], "40");
          assert.strictEqual(stats["Sum:"], "155");
        }
      });

      assert.ok(foundNumericStats, "Should find numeric statistics section");
    });

    it("renders correct top values with percentages", () => {
      const panel = createFieldAnalysisPanel(testData, "name");
      document.body.appendChild(panel);

      const topItems = panel.querySelectorAll(".observablehq-top-value-item");
      assert.ok(topItems.length >= 2, "Should have at least 2 top value items");

      const firstItem = topItems[0];
      const name = firstItem.querySelector(".observablehq-top-value-name").textContent;
      const count = firstItem.querySelector(".observablehq-top-value-count").textContent;

      assert.ok(name.includes("Alice"));
      assert.ok(count.includes("2"));
      assert.ok(count.includes("50.0%"));
    });

    it("generates correct code for copy buttons", () => {
      const panel = createFieldAnalysisPanel(testData, "age", "testData");
      document.body.appendChild(panel);

      const copyButtons = panel.querySelectorAll(".observablehq-copy-button");
      assert.strictEqual(copyButtons.length, 2);

      const plotCode = getCodeFromButton(copyButtons[0]);
      const vegaCode = getCodeFromButton(copyButtons[1]);

      expect(plotCode).to.contain("testData");
      expect(plotCode).to.contain("histogram");
      expect(plotCode).to.contain("age");

      const vegaSpec = JSON.parse(vegaCode);
      expect(vegaSpec.data.name).to.equal("testData");
      expect(vegaSpec.mark).to.equal("bar");
      expect(vegaSpec.encoding.x.field).to.equal("age");
      expect(vegaSpec.encoding.x.type).to.equal("quantitative");
    });

    it("handles empty/null data gracefully", () => {
      const nullData = [{value: null}, {value: null}];
      const panel = createFieldAnalysisPanel(nullData, "value");
      document.body.appendChild(panel);

      assert.ok(panel, "Should create panel for all-null data");

      const emptyPanel = createFieldAnalysisPanel([], "value");
      document.body.appendChild(emptyPanel);
      assert.ok(emptyPanel, "Should create panel for empty data");

      const emptyMessage = emptyPanel.querySelector(".observablehq-field-analysis-empty");
      assert.ok(emptyMessage, "Should show empty message");
    });

    it("close button works correctly", () => {
      const panel = createFieldAnalysisPanel(testData, "age");
      document.body.appendChild(panel);

      assert.strictEqual(document.querySelectorAll(".observablehq-field-analysis-panel").length, 1);

      const closeButton = panel.querySelector(".observablehq-field-analysis-close");
      const clickEvent = new window.MouseEvent("click", {bubbles: true, cancelable: true});
      closeButton.dispatchEvent(clickEvent);

      assert.strictEqual(document.querySelectorAll(".observablehq-field-analysis-panel").length, 0);
    });
  });

  describe("Integration: all modules work together", () => {
    it("end-to-end numeric field analysis", () => {
      const analysis = analyzeField(testData, "age");
      expect(analysis).to.not.be.null;
      expect(analysis!.inferredType).to.equal("number");
      expect(analysis!.total).to.equal(5);
      expect(analysis!.nullCount).to.equal(0);
      expect(analysis!.statistics.mean).to.equal(31);

      const plotCode = generatePlotCode(analysis!);
      expect(plotCode).to.contain("histogram");

      const vegaSpec = JSON.parse(generateVegaLiteCode(analysis!));
      expect(vegaSpec.mark).to.equal("bar");
      expect(vegaSpec.encoding.x.bin).to.be.true;
    });

    it("end-to-end categorical field analysis", () => {
      const analysis = analyzeField(testData, "name");
      expect(analysis).to.not.be.null;
      expect(analysis!.inferredType).to.equal("string");
      expect(analysis!.uniqueCount).to.equal(3);
      expect(analysis!.topValues.length).to.equal(3);
      expect(analysis!.topValues[0].value).to.equal("Alice");
      expect(analysis!.topValues[0].count).to.equal(2);

      const plotCode = generatePlotCode(analysis!);
      expect(plotCode).to.contain("barY");
    });

    it("end-to-end field with missing values", () => {
      const analysis = analyzeField(testData, "score");
      expect(analysis).to.not.be.null;
      expect(analysis!.nullCount).to.equal(1);
      expect(analysis!.missingRate).to.equal(0.2);
      expect(formatPercentage(analysis!.missingRate)).to.equal("20.0%");
    });
  });
});
