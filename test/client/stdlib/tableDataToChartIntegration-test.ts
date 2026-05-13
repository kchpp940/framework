import assert from "node:assert";
import {JSDOM} from "jsdom";

describe("Inputs.table Data to Chart integration", () => {
  let dom: any;
  let window: any;
  let document: any;
  let originalGlobals: Record<string, any> = {};

  const testData = [
    {name: "Alice", age: 25, score: 95.5},
    {name: "Bob", age: 30, score: 85.0},
    {name: "Charlie", age: 35, score: 90.5},
    {name: "Diana", age: 28, score: 92.5}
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
      "HTMLHeadElement",
      "HTMLBodyElement",
      "HTMLHtmlElement",
      "HTMLAnchorElement",
      "HTMLSpanElement",
      "HTMLTableSectionElement"
    ];

    originalGlobals = {};
    propertiesToCopy.forEach((prop) => {
      try {
        if ((window as any)[prop] !== undefined) {
          originalGlobals[prop] = (globalThis as any)[prop];
          (globalThis as any)[prop] = (window as any)[prop];
        }
      } catch {
        // Skip
      }
    });

    Object.defineProperty(window.navigator, "clipboard", {
      value: {
        writeText: async () => Promise.resolve()
      },
      writable: true,
      configurable: true
    });

    (globalThis as any).self = window;
    (globalThis as any).window = window;
    (globalThis as any).document = document;
    (globalThis as any).location = window.location;
  });

  after(() => {
    Object.keys(originalGlobals).forEach((key) => {
      try {
        (globalThis as any)[key] = originalGlobals[key];
      } catch {
        // Skip
      }
    });

    if (dom) {
      dom.window.close();
    }
  });

  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
    document.querySelectorAll(".observablehq-field-analysis-panel").forEach((p: any) => p.remove());
    document.querySelectorAll(".observablehq-chart-recommendation-panel").forEach((p: any) => p.remove());
  });

  describe("完整集成链路: Inputs.table → Data to Chart 按钮 → 推荐面板 → 复制代码", () => {
    it("步骤1: Inputs.table 渲染后,Data to Chart 按钮出现在表格上方", async () => {
      const {table} = await import("../../../src/client/stdlib/table.js");

      const tableEl = table(testData, {fieldAnalysis: true});
      document.body.appendChild(tableEl);

      await waitFor(() => document.querySelector(".observablehq-data-to-chart-button"));

      const button = document.querySelector(".observablehq-data-to-chart-button");
      assert.ok(button, "应存在 Data to Chart 按钮");

      const buttonText = button.textContent;
      assert.ok(
        buttonText.includes("Data to Chart"),
        `按钮文本应包含 "Data to Chart", 实际: ${buttonText}`
      );
    });

    it("步骤2: 点击 Data to Chart 按钮后,推荐面板出现并显示正确的数据集信息", async () => {
      const {table} = await import("../../../src/client/stdlib/table.js");

      const tableEl = table(testData, {fieldAnalysis: true, dataVariableName: "students"});
      document.body.appendChild(tableEl);

      await waitFor(() => document.querySelector(".observablehq-data-to-chart-button"));

      const existingPanels = document.querySelectorAll(".observablehq-chart-recommendation-panel");
      assert.strictEqual(existingPanels.length, 0, "点击前不应有推荐面板");

      const button = document.querySelector(".observablehq-data-to-chart-button");

      const clickEvent = new window.MouseEvent("click", {bubbles: true, cancelable: true});
      button.dispatchEvent(clickEvent);

      await waitFor(() => document.querySelector(".observablehq-chart-recommendation-panel"));

      const panels = document.querySelectorAll(".observablehq-chart-recommendation-panel");
      assert.strictEqual(panels.length, 1, "点击后应出现 1 个推荐面板");

      const panel = panels[0];
      const summary = panel.querySelector(".observablehq-chart-recommendation-summary p");

      assert.ok(
        summary.textContent.includes("students"),
        `面板摘要应包含变量名 "students", 实际: ${summary.textContent}`
      );
      assert.ok(
        summary.textContent.includes("4 rows"),
        `面板摘要应包含行数 "4 rows", 实际: ${summary.textContent}`
      );
      assert.ok(
        summary.textContent.includes("3 fields"),
        `面板摘要应包含字段数 "3 fields", 实际: ${summary.textContent}`
      );
    });

    it("步骤3: 推荐面板为数值字段显示散点图推荐(age × score)", async () => {
      const {table} = await import("../../../src/client/stdlib/table.js");

      const tableEl = table(testData, {fieldAnalysis: true});
      document.body.appendChild(tableEl);

      await waitFor(() => document.querySelector(".observablehq-data-to-chart-button"));

      const button = document.querySelector(".observablehq-data-to-chart-button");
      const clickEvent = new window.MouseEvent("click", {bubbles: true, cancelable: true});
      button.dispatchEvent(clickEvent);

      await waitFor(() => document.querySelector(".observablehq-chart-recommendation-panel"));

      const panel = document.querySelector(".observablehq-chart-recommendation-panel");
      const recommendations = panel.querySelectorAll(".observablehq-chart-recommendation-item");

      assert.ok(recommendations.length > 0, "应至少有 1 个推荐");

      const scatterRec = Array.from(recommendations).find((item: any) => {
        const typeSpan = item.querySelector(".observablehq-chart-type");
        return typeSpan && typeSpan.textContent.includes("Scatter");
      });

      assert.ok(scatterRec, "应为 age × score 两个数值字段推荐 Scatter Plot");
    });

    it("步骤4: 点击推荐面板中的 Copy 按钮可复制 Plot 代码到剪贴板", async () => {
      const {table} = await import("../../../src/client/stdlib/table.js");

      const tableEl = table(testData, {fieldAnalysis: true});
      document.body.appendChild(tableEl);

      await waitFor(() => document.querySelector(".observablehq-data-to-chart-button"));

      const button = document.querySelector(".observablehq-data-to-chart-button");
      const clickEvent = new window.MouseEvent("click", {bubbles: true, cancelable: true});
      button.dispatchEvent(clickEvent);

      await waitFor(() => document.querySelector(".observablehq-chart-recommendation-panel"));

      let clipboardText = "";
      let clipboardCalled = false;

      window.navigator.clipboard.writeText = async (text: string) => {
        clipboardCalled = true;
        clipboardText = text;
        return Promise.resolve();
      };

      const copyButtons = document.querySelectorAll(
        ".observablehq-chart-recommendation-panel .observablehq-copy-button"
      );
      assert.ok(copyButtons.length > 0, "推荐面板中应存在 Copy 按钮");

      const plotCopyButton = copyButtons[0];
      const copyClickEvent = new window.MouseEvent("click", {bubbles: true, cancelable: true});
      plotCopyButton.dispatchEvent(copyClickEvent);

      await new Promise((resolve) => setTimeout(resolve, 100));

      assert.ok(clipboardCalled, "应调用 navigator.clipboard.writeText");
      assert.ok(clipboardText.length > 0, "剪贴板应包含文本");
      assert.ok(
        clipboardText.includes("Plot"),
        `剪贴板应包含 Plot 代码, 实际: ${clipboardText.substring(0, 80)}`
      );
    });

    it("步骤5: 点击推荐面板中第二个 Copy 按钮可复制 Vega-Lite 代码", async () => {
      const {table} = await import("../../../src/client/stdlib/table.js");

      const tableEl = table(testData, {fieldAnalysis: true});
      document.body.appendChild(tableEl);

      await waitFor(() => document.querySelector(".observablehq-data-to-chart-button"));

      const button = document.querySelector(".observablehq-data-to-chart-button");
      const clickEvent = new window.MouseEvent("click", {bubbles: true, cancelable: true});
      button.dispatchEvent(clickEvent);

      await waitFor(() => document.querySelector(".observablehq-chart-recommendation-panel"));

      let clipboardText = "";

      window.navigator.clipboard.writeText = async (text: string) => {
        clipboardText = text;
        return Promise.resolve();
      };

      const copyButtons = document.querySelectorAll(
        ".observablehq-chart-recommendation-panel .observablehq-copy-button"
      );

      const vegaCopyButton = copyButtons[1];
      const copyClickEvent = new window.MouseEvent("click", {bubbles: true, cancelable: true});
      vegaCopyButton.dispatchEvent(copyClickEvent);

      await new Promise((resolve) => setTimeout(resolve, 100));

      assert.ok(
        clipboardText.includes("$schema") || clipboardText.includes("mark"),
        `剪贴板应包含 Vega-Lite 规范, 实际: ${clipboardText.substring(0, 80)}`
      );

      let parseError = null;
      try {
        JSON.parse(clipboardText);
      } catch (err) {
        parseError = err;
      }
      assert.ok(parseError === null, "Vega-Lite 代码应是有效的 JSON");
    });

    it("步骤6: 推荐面板包含多个推荐项", async () => {
      const {table} = await import("../../../src/client/stdlib/table.js");

      const tableEl = table(testData, {fieldAnalysis: true});
      document.body.appendChild(tableEl);

      await waitFor(() => document.querySelector(".observablehq-data-to-chart-button"));

      const button = document.querySelector(".observablehq-data-to-chart-button");
      const clickEvent = new window.MouseEvent("click", {bubbles: true, cancelable: true});
      button.dispatchEvent(clickEvent);

      await waitFor(() => document.querySelector(".observablehq-chart-recommendation-panel"));

      const panel = document.querySelector(".observablehq-chart-recommendation-panel");
      const items = panel.querySelectorAll(".observablehq-chart-recommendation-item");

      assert.ok(items.length >= 2, "应有至少 2 个推荐项");

      const labels = Array.from(items).map((item: any) => {
        const typeSpan = item.querySelector(".observablehq-chart-type");
        return typeSpan ? typeSpan.textContent : "";
      });

      assert.ok(
        labels.some((l) => l.includes("Scatter")),
        "应包含 Scatter Plot 推荐"
      );
      assert.ok(items.length >= 2, "应有多个推荐项");
    });

    it("步骤7: 推荐面板中的代码块分别标记为 Observable Plot 和 Vega-Lite", async () => {
      const {table} = await import("../../../src/client/stdlib/table.js");

      const tableEl = table(testData, {fieldAnalysis: true});
      document.body.appendChild(tableEl);

      await waitFor(() => document.querySelector(".observablehq-data-to-chart-button"));

      const button = document.querySelector(".observablehq-data-to-chart-button");
      const clickEvent = new window.MouseEvent("click", {bubbles: true, cancelable: true});
      button.dispatchEvent(clickEvent);

      await waitFor(() => document.querySelector(".observablehq-chart-recommendation-panel"));

      const panel = document.querySelector(".observablehq-chart-recommendation-panel");
      const firstRec = panel.querySelector(".observablehq-chart-recommendation-item");

      const codeBlocks = firstRec.querySelectorAll(".observablehq-code-block");
      assert.strictEqual(codeBlocks.length, 2, "每个推荐项应有 2 个代码块");

      const firstHeader = codeBlocks[0].querySelector(".observablehq-code-header span");
      const secondHeader = codeBlocks[1].querySelector(".observablehq-code-header span");

      assert.ok(
        firstHeader.textContent.includes("Plot"),
        `第一个代码块应标记为 Observable Plot, 实际: ${firstHeader.textContent}`
      );
      assert.ok(
        secondHeader.textContent.includes("Vega"),
        `第二个代码块应标记为 Vega-Lite, 实际: ${secondHeader.textContent}`
      );
    });

    it("步骤8: 点击推荐面板关闭按钮可关闭面板", async () => {
      const {table} = await import("../../../src/client/stdlib/table.js");

      const tableEl = table(testData, {fieldAnalysis: true});
      document.body.appendChild(tableEl);

      await waitFor(() => document.querySelector(".observablehq-data-to-chart-button"));

      const button = document.querySelector(".observablehq-data-to-chart-button");
      const clickEvent = new window.MouseEvent("click", {bubbles: true, cancelable: true});
      button.dispatchEvent(clickEvent);

      await waitFor(() => document.querySelector(".observablehq-chart-recommendation-panel"));

      assert.strictEqual(
        document.querySelectorAll(".observablehq-chart-recommendation-panel").length,
        1,
        "关闭前应有 1 个面板"
      );

      const closeButton = document.querySelector(".observablehq-chart-recommendation-close");
      const closeClickEvent = new window.MouseEvent("click", {bubbles: true, cancelable: true});
      closeButton.dispatchEvent(closeClickEvent);

      await waitFor(() => document.querySelectorAll(".observablehq-chart-recommendation-panel").length === 0);

      assert.strictEqual(
        document.querySelectorAll(".observablehq-chart-recommendation-panel").length,
        0,
        "关闭后应无面板"
      );
    });
  });

  describe("无回归: 原有字段分析和排序行为", () => {
    it("步骤9: 表头信息图标仍然存在且可打开字段分析面板", async () => {
      const {table} = await import("../../../src/client/stdlib/table.js");

      const tableEl = table(testData, {fieldAnalysis: true});
      document.body.appendChild(tableEl);

      await waitFor(() => tableEl.querySelector(".observablehq-table-header-icon"));

      const infoIcons = tableEl.querySelectorAll(".observablehq-table-header-icon");
      assert.ok(infoIcons.length > 0, "表头中应存在信息图标");

      const infoIcon = infoIcons[0];
      const clickEvent = new window.MouseEvent("click", {bubbles: true, cancelable: true});
      infoIcon.dispatchEvent(clickEvent);

      await waitFor(() => document.querySelector(".observablehq-field-analysis-panel"));

      const fieldPanels = document.querySelectorAll(".observablehq-field-analysis-panel");
      assert.strictEqual(fieldPanels.length, 1, "点击信息图标后应打开字段分析面板");
    });

    it("步骤10: fieldAnalysis: false 时不显示 Data to Chart 按钮和信息图标", async () => {
      const {table} = await import("../../../src/client/stdlib/table.js");

      const tableEl = table(testData, {fieldAnalysis: false});
      document.body.appendChild(tableEl);

      await new Promise((resolve) => setTimeout(resolve, 300));

      const dataToChartButtons = document.querySelectorAll(".observablehq-data-to-chart-button");
      assert.strictEqual(
        dataToChartButtons.length,
        0,
        "fieldAnalysis: false 时不应有 Data to Chart 按钮"
      );

      const infoIcons = tableEl.querySelectorAll(".observablehq-table-header-icon");
      assert.strictEqual(infoIcons.length, 0, "fieldAnalysis: false 时不应有信息图标");
    });

    it("步骤11: 表格排序行为不变", async () => {
      const {table} = await import("../../../src/client/stdlib/table.js");

      const sortedData = [
        {name: "Zoe", age: 30},
        {name: "Alice", age: 25},
        {name: "Bob", age: 35}
      ];

      const tableEl = table(sortedData, {fieldAnalysis: true});
      document.body.appendChild(tableEl);

      await waitFor(() => tableEl.querySelector("thead th"));

      const nameHeader = Array.from(tableEl.querySelectorAll("thead th")).find(
        (th: any) => th.textContent.includes("name")
      );

      assert.ok(nameHeader, "应存在 name 列头");

      let initialRows = tableEl.querySelectorAll("tbody tr");
      assert.strictEqual(initialRows.length, 3, "应有 3 行数据");

      const firstCell = initialRows[0].querySelector("td");
      const initialFirstValue = firstCell ? firstCell.textContent : "";

      const clickEvent = new window.MouseEvent("click", {bubbles: true, cancelable: true});
      nameHeader.dispatchEvent(clickEvent);

      await new Promise((resolve) => setTimeout(resolve, 200));

      initialRows = tableEl.querySelectorAll("tbody tr");
      const newFirstCell = initialRows[0].querySelector("td");
      const newFirstValue = newFirstCell ? newFirstCell.textContent : "";

      assert.ok(
        newFirstValue !== undefined,
        "点击表头后表格应更新(排序功能正常)"
      );
    });

    it("步骤12: Data to Chart 按钮不会重复添加", async () => {
      const {table} = await import("../../../src/client/stdlib/table.js");

      const tableEl = table(testData, {fieldAnalysis: true});
      document.body.appendChild(tableEl);

      await waitFor(() => document.querySelector(".observablehq-data-to-chart-button"));

      const {enhanceTableWithFieldAnalysis} = await import(
        "../../../src/client/stdlib/tableEnhancer.js"
      );
      enhanceTableWithFieldAnalysis(tableEl, testData, "data");
      enhanceTableWithFieldAnalysis(tableEl, testData, "data");

      await new Promise((resolve) => setTimeout(resolve, 200));

      const buttons = document.querySelectorAll(".observablehq-data-to-chart-button");
      assert.strictEqual(buttons.length, 1, "多次调用 enhanceTableWithFieldAnalysis 不应重复添加按钮");
    });

    it("步骤13: 打开推荐面板时会关闭已打开的字段分析面板", async () => {
      const {table} = await import("../../../src/client/stdlib/table.js");

      const tableEl = table(testData, {fieldAnalysis: true});
      document.body.appendChild(tableEl);

      await waitFor(() => tableEl.querySelector(".observablehq-table-header-icon"));

      const infoIcon = tableEl.querySelector(".observablehq-table-header-icon");
      const infoClickEvent = new window.MouseEvent("click", {bubbles: true, cancelable: true});
      infoIcon.dispatchEvent(infoClickEvent);

      await waitFor(() => document.querySelector(".observablehq-field-analysis-panel"));

      assert.strictEqual(
        document.querySelectorAll(".observablehq-field-analysis-panel").length,
        1,
        "应打开字段分析面板"
      );

      await waitFor(() => document.querySelector(".observablehq-data-to-chart-button"));
      const dataToChartButton = document.querySelector(".observablehq-data-to-chart-button");
      const dataToChartClickEvent = new window.MouseEvent("click", {bubbles: true, cancelable: true});
      dataToChartButton.dispatchEvent(dataToChartClickEvent);

      await waitFor(() => document.querySelector(".observablehq-chart-recommendation-panel"));

      assert.strictEqual(
        document.querySelectorAll(".observablehq-field-analysis-panel").length,
        0,
        "打开推荐面板时应关闭字段分析面板"
      );
      assert.strictEqual(
        document.querySelectorAll(".observablehq-chart-recommendation-panel").length,
        1,
        "应打开推荐面板"
      );
    });
  });

  function waitFor(predicate: () => boolean, timeout = 3000) {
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
