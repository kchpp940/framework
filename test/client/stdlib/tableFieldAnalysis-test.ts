import assert from "node:assert";
import {
  clearDOM,
  createCodeValidationHelpers,
  createPanelAssertionHelpers,
  dispatchClick,
  setupJSDOM,
  teardownJSDOM,
  testDataSets
} from "./testUtils.js";

describe("Field analysis panel DOM rendering", () => {
  let window: any;
  let document: any;

  let createFieldAnalysisPanel: any;
  let getCodeFromButton: any;
  let panelHelpers: any;
  let codeHelpers: any;

  before(async () => {
    const context = setupJSDOM();
    window = context.window;
    document = context.document;

    panelHelpers = createPanelAssertionHelpers(assert);
    codeHelpers = createCodeValidationHelpers(assert);

    const module = await import("../../../src/client/stdlib/fieldAnalysisPanel.js");
    createFieldAnalysisPanel = module.createFieldAnalysisPanel;
    getCodeFromButton = module.getCodeFromButton;
  });

  after(() => {
    teardownJSDOM();
  });

  afterEach(() => {
    clearDOM(document);
  });

  describe("Field analysis panel rendering", () => {
    it("renders panel with correct structure", () => {
      const panel = createFieldAnalysisPanel(testDataSets.withMissing, "age");
      document.body.appendChild(panel);

      panelHelpers.assertPanelStructure(panel);
      panelHelpers.assertPanelHasFieldName(panel, "age");
    });

    it("displays overview section with correct data", () => {
      const panel = createFieldAnalysisPanel(testDataSets.withMissing, "age");
      document.body.appendChild(panel);

      panelHelpers.assertOverviewTableExists(panel);

      const overviewTable = panel.querySelector(".observablehq-field-analysis-table");
      const rows = overviewTable.querySelectorAll("tr");
      const overview: Record<string, string> = {};
      rows.forEach((row: any) => {
        const cells = row.querySelectorAll("td");
        if (cells.length >= 2) {
          const label = cells[0].textContent.trim();
          const value = cells[1].textContent.trim();
          overview[label] = value;
        }
      });

      assert.ok(Object.prototype.hasOwnProperty.call(overview, "Inferred Type:"), "Should have Inferred Type");
      assert.ok(
        overview["Inferred Type:"].includes("number"),
        `Inferred Type should be number, got: ${overview["Inferred Type:"]}`
      );

      assert.ok(Object.prototype.hasOwnProperty.call(overview, "Total Rows:"), "Should have Total Rows");
      assert.ok(overview["Total Rows:"].includes("5"), `Total Rows should be 5, got: ${overview["Total Rows:"]}`);

      assert.ok(Object.prototype.hasOwnProperty.call(overview, "Missing Values:"), "Should have Missing Values");
      assert.ok(
        overview["Missing Values:"].includes("0.0%"),
        `Missing Values should be 0.0%, got: ${overview["Missing Values:"]}`
      );

      assert.ok(Object.prototype.hasOwnProperty.call(overview, "Unique Values:"), "Should have Unique Values");
      assert.ok(
        overview["Unique Values:"].includes("4"),
        `Unique Values should include 4, got: ${overview["Unique Values:"]}`
      );
    });

    it("displays numeric statistics section", () => {
      const panel = createFieldAnalysisPanel(testDataSets.withMissing, "age");
      document.body.appendChild(panel);

      const sections = panel.querySelectorAll(".observablehq-field-analysis-section");

      let foundStats = false;
      sections.forEach((section: any) => {
        const heading = section.querySelector("h4");
        if (heading && heading.textContent === "Numeric Statistics") {
          foundStats = true;
          const statsTable = section.querySelector(".observablehq-field-analysis-table");
          assert.ok(statsTable, "Should have stats table");

          const stats: Record<string, string> = {};
          const statsRows = statsTable.querySelectorAll("tr");
          statsRows.forEach((row: any) => {
            const cells = row.querySelectorAll("td");
            if (cells.length >= 2) {
              stats[cells[0].textContent.trim()] = cells[1].textContent.trim();
            }
          });

          assert.ok(Object.prototype.hasOwnProperty.call(stats, "Minimum:"), "Should have min");
          assert.ok(Object.prototype.hasOwnProperty.call(stats, "Maximum:"), "Should have max");
          assert.ok(Object.prototype.hasOwnProperty.call(stats, "Mean:"), "Should have mean");
          assert.ok(Object.prototype.hasOwnProperty.call(stats, "Median:"), "Should have median");
          assert.ok(Object.prototype.hasOwnProperty.call(stats, "Std Deviation:"), "Should have std dev");
          assert.ok(Object.prototype.hasOwnProperty.call(stats, "Sum:"), "Should have sum");
          assert.ok(Object.prototype.hasOwnProperty.call(stats, "Range:"), "Should have range");

          assert.strictEqual(stats["Minimum:"], "25", `Min should be 25, got: ${stats["Minimum:"]}`);
          assert.strictEqual(stats["Maximum:"], "40", `Max should be 40, got: ${stats["Maximum:"]}`);
          assert.strictEqual(stats["Sum:"], "155", `Sum should be 155, got: ${stats["Sum:"]}`);
        }
      });

      assert.ok(foundStats, "Should have found Numeric Statistics section");
    });

    it("displays top values section with distribution bars", () => {
      const panel = createFieldAnalysisPanel(testDataSets.withMissing, "name");
      document.body.appendChild(panel);

      const topValuesSection = panel.querySelector(".observablehq-top-values");
      assert.ok(topValuesSection, "Should have Top Values section");

      const topValueItems = topValuesSection.querySelectorAll(".observablehq-top-value-item");
      assert.ok(topValueItems.length > 0, "Should have top value items");

      const firstItem = topValueItems[0];
      const nameSpan = firstItem.querySelector(".observablehq-top-value-name");
      const countSpan = firstItem.querySelector(".observablehq-top-value-count");

      assert.ok(nameSpan, "Should have value name");
      assert.ok(countSpan, "Should have count");

      assert.ok(nameSpan.textContent.includes("Alice"), `Top value should include Alice, got: ${nameSpan.textContent}`);
      assert.ok(countSpan.textContent.includes("2"), `Top count should include 2, got: ${countSpan.textContent}`);
      assert.ok(
        countSpan.textContent.includes("50.0%"),
        `Top percentage should be 50.0%, got: ${countSpan.textContent}`
      );

      const barFill = firstItem.querySelector(".observablehq-top-value-bar-fill");
      assert.ok(barFill, "Should have bar fill");
      assert.ok(barFill.getAttribute("style").includes("width"), "Bar should have width style");
    });

    it("displays code examples section", () => {
      const panel = createFieldAnalysisPanel(testDataSets.withMissing, "age");
      document.body.appendChild(panel);

      panelHelpers.assertCodeBlocksExist(panel);
      panelHelpers.assertCopyButtonsExist(panel);

      const codeBlocks = panel.querySelectorAll(".observablehq-code-block");
      const plotBlock = codeBlocks[0];
      const plotHeader = plotBlock.querySelector(".observablehq-code-header span");
      assert.ok(plotHeader.textContent.includes("Plot"), `First should be Plot, got: ${plotHeader.textContent}`);

      const vegaBlock = codeBlocks[1];
      const vegaHeader = vegaBlock.querySelector(".observablehq-code-header span");
      assert.ok(vegaHeader.textContent.includes("Vega"), `Second should be Vega-Lite, got: ${vegaHeader.textContent}`);

      const copyButtons = panel.querySelectorAll(".observablehq-copy-button");
      copyButtons.forEach((button: any) => {
        const code = getCodeFromButton(button);
        assert.ok(code && code.length > 0, "Code should not be empty");
      });
    });

    it("copy button contains correct code for numeric fields", () => {
      const panel = createFieldAnalysisPanel(testDataSets.withMissing, "age");
      document.body.appendChild(panel);

      const copyButtons = panel.querySelectorAll(".observablehq-copy-button");

      const plotCode = getCodeFromButton(copyButtons[0]);
      const vegaCode = getCodeFromButton(copyButtons[1]);

      codeHelpers.assertValidPlotCode(plotCode, "age");
      assert.ok(plotCode.includes("histogram"), `Plot code should include histogram, got: ${plotCode}`);

      codeHelpers.assertValidVegaLiteCode(vegaCode, "age", "quantitative");
      const vegaSpec = JSON.parse(vegaCode);
      assert.strictEqual(vegaSpec.mark, "bar");
      assert.ok(vegaSpec.encoding.x.bin, "Vega-Lite should have bin for numeric");
    });

    it("copy button contains correct code for categorical fields", () => {
      const panel = createFieldAnalysisPanel(testDataSets.withMissing, "name");
      document.body.appendChild(panel);

      const copyButtons = panel.querySelectorAll(".observablehq-copy-button");

      const plotCode = getCodeFromButton(copyButtons[0]);
      const vegaCode = getCodeFromButton(copyButtons[1]);

      codeHelpers.assertValidPlotCode(plotCode, "name");
      assert.ok(plotCode.includes("barY"), `Plot code should include barY, got: ${plotCode}`);

      codeHelpers.assertValidVegaLiteCode(vegaCode, "name", "nominal");
      const vegaSpec = JSON.parse(vegaCode);
      assert.strictEqual(vegaSpec.mark, "bar");
    });

    it("displays correct missing rate for field with nulls", () => {
      const panel = createFieldAnalysisPanel(testDataSets.withMissing, "score");
      document.body.appendChild(panel);

      const overviewTable = panel.querySelector(".observablehq-field-analysis-table");
      const rows = overviewTable.querySelectorAll("tr");

      let foundMissing = false;
      rows.forEach((row: any) => {
        const cells = row.querySelectorAll("td");
        if (cells.length >= 2 && cells[0].textContent.includes("Missing Values")) {
          foundMissing = true;
          assert.ok(
            cells[1].textContent.includes("20.0%"),
            `Missing rate should be 20.0%, got: ${cells[1].textContent}`
          );
        }
      });
      assert.ok(foundMissing, "Should have found Missing Values row");
    });

    it("handles all-null field gracefully", () => {
      const panel = createFieldAnalysisPanel(testDataSets.allNull, "value");
      document.body.appendChild(panel);

      assert.ok(panel, "Panel should exist for all-null field");

      const overviewTable = panel.querySelector(".observablehq-field-analysis-table");
      if (overviewTable) {
        const rows = overviewTable.querySelectorAll("tr");
        let foundMissing = false;
        let foundType = false;
        rows.forEach((row: any) => {
          const cells = row.querySelectorAll("td");
          if (cells.length >= 2) {
            if (cells[0].textContent.includes("Missing Values")) {
              foundMissing = true;
              assert.ok(
                cells[1].textContent.includes("100.0%"),
                `Missing rate should be 100%, got: ${cells[1].textContent}`
              );
            }
            if (cells[0].textContent.includes("Inferred Type")) {
              foundType = true;
              const typeSpan = cells[1].querySelector("span");
              assert.ok(
                typeSpan.classList.contains("observablehq-field-type-empty") || typeSpan.textContent === "empty",
                `Type should be empty, got: ${typeSpan.textContent}`
              );
            }
          }
        });
        assert.ok(foundMissing, "Should have Missing Values");
        assert.ok(foundType, "Should have Inferred Type");
      }
    });

    it("uses custom dataVariableName in generated code", () => {
      const panel = createFieldAnalysisPanel(testDataSets.withMissing, "age", "penguins");
      document.body.appendChild(panel);

      const copyButtons = panel.querySelectorAll(".observablehq-copy-button");
      const plotCode = getCodeFromButton(copyButtons[0]);

      assert.ok(
        plotCode.includes("penguins"),
        `Plot code should use custom variable name "penguins", got: ${plotCode}`
      );
    });

    it("close button removes panel from DOM", () => {
      const panel = createFieldAnalysisPanel(testDataSets.withMissing, "age");
      document.body.appendChild(panel);

      assert.strictEqual(
        document.querySelectorAll(".observablehq-field-analysis-panel").length,
        1,
        "Should have 1 panel before close"
      );

      const closeButton = panel.querySelector(".observablehq-field-analysis-close");
      dispatchClick(closeButton, window);

      assert.strictEqual(
        document.querySelectorAll(".observablehq-field-analysis-panel").length,
        0,
        "Should have 0 panels after close"
      );
    });
  });
});
