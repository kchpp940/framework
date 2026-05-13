import assert from "node:assert";
import {JSDOM} from "jsdom";
import {analyzeDataset} from "../../../src/client/stdlib/datasetAnalyzer.js";
import {recommendChartsForDataset} from "../../../src/client/stdlib/multiFieldChartRecommender.js";
import {generateMultiFieldPlotCode, generateMultiFieldVegaLiteCode} from "../../../src/client/stdlib/codeGenerator.js";

describe("Chart recommendation panel DOM rendering", () => {
  let dom: any;
  let window: any;
  let document: any;
  let originalGlobals: Record<string, any> = {};

  const testData = [
    {category: "A", value: 10},
    {category: "B", value: 20},
    {category: "C", value: 30}
  ];

  let createChartRecommendationPanel: any;
  let setupRecommendationPanelCopyButtons: any;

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

    const module = await import("../../../src/client/stdlib/chartRecommendationPanel.js");
    createChartRecommendationPanel = module.createChartRecommendationPanel;
    setupRecommendationPanelCopyButtons = module.setupRecommendationPanelCopyButtons;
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

  describe("Chart recommendation panel rendering", () => {
    it("renders panel with correct structure", () => {
      const analysis = analyzeDataset(testData)!;
      const recommendations = recommendChartsForDataset(analysis);

      const panel = createChartRecommendationPanel(
        analysis,
        recommendations,
        "data",
        generateMultiFieldPlotCode,
        generateMultiFieldVegaLiteCode
      );
      document.body.appendChild(panel);

      setupRecommendationPanelCopyButtons(
        panel,
        recommendations,
        "data",
        generateMultiFieldPlotCode,
        generateMultiFieldVegaLiteCode
      );

      assert.ok(panel.classList.contains("observablehq-chart-recommendation-panel"), "Should have correct class");

      const header = panel.querySelector(".observablehq-chart-recommendation-header");
      assert.ok(header, "Should have header");

      const headerTitle = header.querySelector("h3");
      assert.ok(
        headerTitle.textContent.includes("Chart Recommendations"),
        `Header should include "Chart Recommendations", got: ${headerTitle.textContent}`
      );

      const closeButton = header.querySelector(".observablehq-chart-recommendation-close");
      assert.ok(closeButton, "Should have close button");

      const content = panel.querySelector(".observablehq-chart-recommendation-content");
      assert.ok(content, "Should have content");
    });

    it("displays summary with correct dataset info", () => {
      const analysis = analyzeDataset(testData)!;
      const recommendations = recommendChartsForDataset(analysis);

      const panel = createChartRecommendationPanel(
        analysis,
        recommendations,
        "myData",
        generateMultiFieldPlotCode,
        generateMultiFieldVegaLiteCode
      );
      document.body.appendChild(panel);

      setupRecommendationPanelCopyButtons(
        panel,
        recommendations,
        "myData",
        generateMultiFieldPlotCode,
        generateMultiFieldVegaLiteCode
      );

      const summary = panel.querySelector(".observablehq-chart-recommendation-summary p");
      assert.ok(summary, "Should have summary");
      assert.ok(summary.textContent.includes("myData"), `Summary should include variable name, got: ${summary.textContent}`);
      assert.ok(summary.textContent.includes("3 rows"), `Summary should include row count, got: ${summary.textContent}`);
      assert.ok(summary.textContent.includes("2 fields"), `Summary should include field count, got: ${summary.textContent}`);
    });

    it("renders recommendation list for valid dataset", () => {
      const analysis = analyzeDataset(testData)!;
      const recommendations = recommendChartsForDataset(analysis);

      const panel = createChartRecommendationPanel(
        analysis,
        recommendations,
        "data",
        generateMultiFieldPlotCode,
        generateMultiFieldVegaLiteCode
      );
      document.body.appendChild(panel);

      setupRecommendationPanelCopyButtons(
        panel,
        recommendations,
        "data",
        generateMultiFieldPlotCode,
        generateMultiFieldVegaLiteCode
      );

      const list = panel.querySelector(".observablehq-chart-recommendation-list");
      assert.ok(list, "Should have recommendation list");

      const items = panel.querySelectorAll(".observablehq-chart-recommendation-item");
      assert.ok(items.length > 0, "Should have recommendation items");
      assert.strictEqual(items.length, recommendations.length, "Should have same number of items as recommendations");
    });

    it("displays each recommendation with label and description", () => {
      const analysis = analyzeDataset(testData)!;
      const recommendations = recommendChartsForDataset(analysis);

      const panel = createChartRecommendationPanel(
        analysis,
        recommendations,
        "data",
        generateMultiFieldPlotCode,
        generateMultiFieldVegaLiteCode
      );
      document.body.appendChild(panel);

      setupRecommendationPanelCopyButtons(
        panel,
        recommendations,
        "data",
        generateMultiFieldPlotCode,
        generateMultiFieldVegaLiteCode
      );

      const items = panel.querySelectorAll(".observablehq-chart-recommendation-item");

      items.forEach((item: any, index: number) => {
        const rec = recommendations[index];

        const header = item.querySelector(".observablehq-chart-recommendation-item-header");
        assert.ok(header, `Item ${index} should have header`);

        const typeSpan = header.querySelector(".observablehq-chart-type");
        assert.ok(typeSpan, `Item ${index} should have type`);
        assert.ok(
          typeSpan.textContent.includes(rec.label),
          `Item ${index} should have correct label, got: ${typeSpan.textContent}`
        );

        const descSpan = header.querySelector(".observablehq-chart-description");
        assert.ok(descSpan, `Item ${index} should have description`);
        assert.ok(
          descSpan.textContent.includes(rec.description),
          `Item ${index} should have correct description, got: ${descSpan.textContent}`
        );
      });
    });

    it("displays Plot and Vega-Lite code blocks for each recommendation", () => {
      const analysis = analyzeDataset(testData)!;
      const recommendations = recommendChartsForDataset(analysis);

      const panel = createChartRecommendationPanel(
        analysis,
        recommendations,
        "data",
        generateMultiFieldPlotCode,
        generateMultiFieldVegaLiteCode
      );
      document.body.appendChild(panel);

      setupRecommendationPanelCopyButtons(
        panel,
        recommendations,
        "data",
        generateMultiFieldPlotCode,
        generateMultiFieldVegaLiteCode
      );

      const items = panel.querySelectorAll(".observablehq-chart-recommendation-item");

      items.forEach((item: any, index: number) => {
        const codeBlocks = item.querySelectorAll(".observablehq-code-block");
        assert.strictEqual(codeBlocks.length, 2, `Item ${index} should have 2 code blocks`);

        const plotBlock = codeBlocks[0];
        const plotHeader = plotBlock.querySelector(".observablehq-code-header span");
        assert.ok(plotHeader.textContent.includes("Plot"), `Item ${index} first should be Plot`);

        const vegaBlock = codeBlocks[1];
        const vegaHeader = vegaBlock.querySelector(".observablehq-code-header span");
        assert.ok(vegaHeader.textContent.includes("Vega"), `Item ${index} second should be Vega-Lite`);

        const copyButtons = item.querySelectorAll(".observablehq-copy-button");
        assert.strictEqual(copyButtons.length, 2, `Item ${index} should have 2 copy buttons`);
      });
    });

    it("generates valid Plot and Vega-Lite code", () => {
      const data = [
        {x: 1, y: 2},
        {x: 2, y: 3},
        {x: 3, y: 4}
      ];

      const analysis = analyzeDataset(data)!;
      const recommendations = recommendChartsForDataset(analysis);

      const panel = createChartRecommendationPanel(
        analysis,
        recommendations,
        "data",
        generateMultiFieldPlotCode,
        generateMultiFieldVegaLiteCode
      );
      document.body.appendChild(panel);

      setupRecommendationPanelCopyButtons(
        panel,
        recommendations,
        "data",
        generateMultiFieldPlotCode,
        generateMultiFieldVegaLiteCode
      );

      const items = panel.querySelectorAll(".observablehq-chart-recommendation-item");
      const scatterItem = items[0];

      const codeContents = scatterItem.querySelectorAll(".observablehq-code-content");
      const plotCode = codeContents[0].textContent;
      const vegaCode = codeContents[1].textContent;

      assert.ok(plotCode.includes("Plot"), `Plot code should include Plot, got: ${plotCode}`);
      assert.ok(plotCode.includes("dot"), `Scatter plot code should include dot, got: ${plotCode}`);
      assert.ok(plotCode.includes("x"), `Plot code should include x field, got: ${plotCode}`);
      assert.ok(plotCode.includes("y"), `Plot code should include y field, got: ${plotCode}`);

      const vegaSpec = JSON.parse(vegaCode);
      assert.ok(vegaSpec.$schema, "Vega-Lite should have $schema");
      assert.strictEqual(vegaSpec.mark, "point", "Scatter should use point mark");
      assert.ok(vegaSpec.encoding.x, "Vega-Lite should have x encoding");
      assert.ok(vegaSpec.encoding.y, "Vega-Lite should have y encoding");
    });

    it("displays empty state for no recommendations", () => {
      const emptyData = [{value: 1}];
      const analysis = analyzeDataset(emptyData)!;
      const recommendations: any[] = [];

      const panel = createChartRecommendationPanel(
        analysis,
        recommendations,
        "data",
        generateMultiFieldPlotCode,
        generateMultiFieldVegaLiteCode
      );
      document.body.appendChild(panel);

      setupRecommendationPanelCopyButtons(
        panel,
        recommendations,
        "data",
        generateMultiFieldPlotCode,
        generateMultiFieldVegaLiteCode
      );

      const emptyState = panel.querySelector(".observablehq-chart-recommendation-empty");
      assert.ok(emptyState, "Should have empty state");

      const hint = panel.querySelector(".observablehq-field-analysis-hint");
      assert.ok(hint, "Should have hint text");
    });

    it("close button removes panel from DOM", () => {
      const analysis = analyzeDataset(testData)!;
      const recommendations = recommendChartsForDataset(analysis);

      const panel = createChartRecommendationPanel(
        analysis,
        recommendations,
        "data",
        generateMultiFieldPlotCode,
        generateMultiFieldVegaLiteCode
      );
      document.body.appendChild(panel);

      setupRecommendationPanelCopyButtons(
        panel,
        recommendations,
        "data",
        generateMultiFieldPlotCode,
        generateMultiFieldVegaLiteCode
      );

      assert.strictEqual(
        document.querySelectorAll(".observablehq-chart-recommendation-panel").length,
        1,
        "Should have 1 panel before close"
      );

      const closeButton = panel.querySelector(".observablehq-chart-recommendation-close");

      const clickEvent = new window.MouseEvent("click", {
        bubbles: true,
        cancelable: true
      });
      closeButton.dispatchEvent(clickEvent);

      assert.strictEqual(
        document.querySelectorAll(".observablehq-chart-recommendation-panel").length,
        0,
        "Should have 0 panels after close"
      );
    });

    it("uses custom dataVariableName in generated code", () => {
      const analysis = analyzeDataset(testData)!;
      const recommendations = recommendChartsForDataset(analysis);

      const panel = createChartRecommendationPanel(
        analysis,
        recommendations,
        "penguins",
        generateMultiFieldPlotCode,
        generateMultiFieldVegaLiteCode
      );
      document.body.appendChild(panel);

      setupRecommendationPanelCopyButtons(
        panel,
        recommendations,
        "penguins",
        generateMultiFieldPlotCode,
        generateMultiFieldVegaLiteCode
      );

      const items = panel.querySelectorAll(".observablehq-chart-recommendation-item");
      const firstItem = items[0];
      const codeContents = firstItem.querySelectorAll(".observablehq-code-content");
      const plotCode = codeContents[0].textContent;

      assert.ok(
        plotCode.includes("penguins"),
        `Plot code should use custom variable name "penguins", got: ${plotCode}`
      );
    });
  });
});
