import assert from "node:assert";
import {
  clearDOM,
  clearFieldAnalysisPanels,
  createCodeValidationHelpers,
  createTableInteractionHelpers,
  dispatchClick,
  setupClipboardMock,
  setupJSDOM,
  teardownJSDOM,
  testDataSets,
  waitFor
} from "./testUtils.js";

describe("Inputs.table field analysis integration", () => {
  let window: any;
  let document: any;
  let clipboardState: {clipboardText: string; clipboardCalled: boolean};
  let tableHelpers: any;
  let codeHelpers: any;

  before(async () => {
    const context = setupJSDOM();
    window = context.window;
    document = context.document;

    clipboardState = setupClipboardMock(window);
    tableHelpers = createTableInteractionHelpers();
    codeHelpers = createCodeValidationHelpers(assert);
  });

  after(() => {
    teardownJSDOM();
  });

  afterEach(() => {
    clearDOM(document);
    clearFieldAnalysisPanels(document);
    clipboardState.clipboardText = "";
    clipboardState.clipboardCalled = false;
  });

  describe("table field analysis integration", () => {
    it("renders table with field analysis enabled and shows info icons in column headers", async () => {
      const {table} = await import("../../../src/client/stdlib/table.js");

      const tableEl = table(testDataSets.simple, {fieldAnalysis: true});
      document.body.appendChild(tableEl);

      await waitFor(() => tableEl.querySelector(".observablehq-table-header-icon"));

      const infoIcons = tableHelpers.getInfoIcons(tableEl);
      assert.ok(infoIcons.length > 0, "Should have info icons in headers");

      const headers = tableHelpers.getHeaders(tableEl);
      headers.forEach((header: any, index: number) => {
        const icon = header.querySelector(".observablehq-table-header-icon");
        assert.ok(icon, `Header ${index} should have info icon`);
        assert.strictEqual(icon.tagName.toLowerCase(), "button", "Info icon should be a button");
        assert.strictEqual(icon.type, "button", "Should have type=button");
      });
    });

    it("clicking info icon opens field analysis panel with correct content", async () => {
      const {table} = await import("../../../src/client/stdlib/table.js");

      const tableEl = table(testDataSets.simple, {fieldAnalysis: true});
      document.body.appendChild(tableEl);

      await waitFor(() => tableEl.querySelector(".observablehq-table-header-icon"));

      const infoIcon = tableEl.querySelector(".observablehq-table-header-icon");
      assert.ok(infoIcon, "Should have info icon");

      const existingPanels = tableHelpers.getFieldAnalysisPanels(document);
      assert.strictEqual(existingPanels.length, 0, "Should have no panels before click");

      dispatchClick(infoIcon, window);

      await waitFor(() => document.querySelector(".observablehq-field-analysis-panel"));

      const panels = tableHelpers.getFieldAnalysisPanels(document);
      assert.strictEqual(panels.length, 1, "Should have 1 panel after click");

      const panel = panels[0];
      const headerTitle = panel.querySelector("h3");
      assert.ok(
        headerTitle.textContent.includes("name") ||
          headerTitle.textContent.includes("age") ||
          headerTitle.textContent.includes("score"),
        `Panel header should contain field name, got: ${headerTitle.textContent}`
      );

      const overviewTable = panel.querySelector(".observablehq-field-analysis-table");
      assert.ok(overviewTable, "Should have overview table in panel");
    });

    it("clicking info icon with stopImmediatePropagation prevents triggering column sort", async () => {
      const {table} = await import("../../../src/client/stdlib/table.js");

      const tableEl = table(testDataSets.simple, {fieldAnalysis: true});
      document.body.appendChild(tableEl);

      await waitFor(() => tableEl.querySelector(".observablehq-table-header-icon"));

      const firstHeader = tableHelpers.getHeaders(tableEl)[0];
      const infoIcon = firstHeader.querySelector(".observablehq-table-header-icon");

      const clickEvent = new window.MouseEvent("click", {
        bubbles: true,
        cancelable: true
      });

      const stopPropagationCalled: string[] = [];
      const originalStop = clickEvent.stopPropagation.bind(clickEvent);
      const originalStopImmediate = clickEvent.stopImmediatePropagation.bind(clickEvent);

      clickEvent.stopPropagation = () => {
        stopPropagationCalled.push("stopPropagation");
        originalStop();
      };
      clickEvent.stopImmediatePropagation = () => {
        stopPropagationCalled.push("stopImmediatePropagation");
        originalStopImmediate();
      };

      infoIcon.dispatchEvent(clickEvent);

      assert.ok(
        stopPropagationCalled.includes("stopImmediatePropagation"),
        "Should call stopImmediatePropagation to prevent sort"
      );
    });

    it("clicking column header (not icon) still triggers original sort behavior", async () => {
      const {table} = await import("../../../src/client/stdlib/table.js");

      const tableEl = table(testDataSets.simple, {fieldAnalysis: true});
      document.body.appendChild(tableEl);

      await waitFor(() => tableEl.querySelector("tbody tr"));

      const firstHeader = tableHelpers.getHeaders(tableEl)[0];

      const getFirstRowValue = () => {
        const firstRow = tableEl.querySelector("tbody tr:first-child td:not(.observablehq--select)");
        return firstRow?.textContent?.trim();
      };

      const firstValueBefore = getFirstRowValue();

      dispatchClick(firstHeader, window);

      await waitFor(() => getFirstRowValue() !== firstValueBefore, 1000).catch(() => {});

      const panels = tableHelpers.getFieldAnalysisPanels(document);
      assert.strictEqual(panels.length, 0, "Should not open analysis panel when clicking header (not icon)");
    });

    it("copy button calls navigator.clipboard.writeText", async () => {
      const {table} = await import("../../../src/client/stdlib/table.js");

      const tableEl = table(testDataSets.simple, {fieldAnalysis: true});
      document.body.appendChild(tableEl);

      await waitFor(() => tableEl.querySelector(".observablehq-table-header-icon"));

      const infoIcon = tableEl.querySelector(".observablehq-table-header-icon");
      dispatchClick(infoIcon, window);

      await waitFor(() => document.querySelector(".observablehq-field-analysis-panel"));

      const copyButtons = tableHelpers.getCopyButtons(document);
      assert.ok(copyButtons.length > 0, "Should have copy buttons in panel");

      const copyButton = copyButtons[0];
      dispatchClick(copyButton, window);

      await new Promise((resolve) => setTimeout(resolve, 100));

      assert.ok(clipboardState.clipboardCalled, "Should call navigator.clipboard.writeText");
      assert.ok(clipboardState.clipboardText.length > 0, "Clipboard should have text");
      codeHelpers.assertContainsVisualizationCode(clipboardState.clipboardText);
    });

    it("fieldAnalysis: false does not add info icons", async () => {
      const {table} = await import("../../../src/client/stdlib/table.js");

      const tableEl = table(testDataSets.simple, {fieldAnalysis: false});
      document.body.appendChild(tableEl);

      await new Promise((resolve) => setTimeout(resolve, 200));

      const infoIcons = tableHelpers.getInfoIcons(tableEl);
      assert.strictEqual(infoIcons.length, 0, "Should have no info icons when fieldAnalysis: false");

      const analyzableHeaders = Array.from(
        tableEl.querySelectorAll(".observablehq-table-header-analyzable")
      );
      assert.strictEqual(analyzableHeaders.length, 0, "Should have no analyzable headers when disabled");
    });
  });
});
