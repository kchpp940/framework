import assert from "node:assert";
import {resolve, dirname} from "node:path";
import {fileURLToPath} from "node:url";
import {build, type BuildOptions} from "esbuild";
import {JSDOM} from "jsdom";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(__dirname, "../../..");

const testTheme = {
  background: "#fff",
  foreground: "#333",
  font: {
    family: "Inter, sans-serif",
    size: 14,
    titleSize: 16,
    labelSize: 12,
    tickSize: 10,
    legendSize: 12
  },
  x: {
    show: true,
    tickCount: 10,
    labelColor: "#666",
    titleColor: "#222",
    tickColor: "#ddd",
    domainColor: "#aaa",
    labelFontSize: 12,
    titleFontSize: 16,
    tickFontSize: 10
  },
  y: {
    show: true,
    tickCount: 8,
    labelColor: "#666",
    titleColor: "#222",
    tickColor: "#ddd",
    domainColor: "#aaa",
    labelFontSize: 12,
    titleFontSize: 16,
    tickFontSize: 10
  },
  grid: {
    show: true,
    color: "#eee",
    width: 2,
    dashed: true,
    opacity: 0.5
  },
  legend: {
    show: true,
    position: "bottom",
    labelColor: "#555",
    titleColor: "#333",
    labelFontSize: 12,
    titleFontSize: 14,
    padding: 16
  },
  tooltip: {
    show: true,
    backgroundColor: "#f9f9f9",
    labelColor: "#333",
    valueColor: "#666",
    titleColor: "#111",
    borderColor: "#ddd",
    padding: 12
  },
  color: {
    strategy: "sequential",
    scheme: ["#000", "#333", "#666", "#999", "#ccc"]
  },
  table: {
    headerBackground: "#f5f5f5",
    headerTextColor: "#222",
    rowBackground: "#fff",
    rowAlternateBackground: "#fafafa"
  }
};

describe("Chart theme wrapper integration", () => {
  let dom: any;
  let window: any;
  let document: any;
  let originalGlobals: Record<string, any> = {};
  let testModule: any;
  let tempDir: string;

  async function createTempDir(): Promise<string> {
    return await fs.mkdtemp(path.join(os.tmpdir(), "chart-theme-test-"));
  }

  async function createMockFiles(mocksDir: string) {
    await fs.mkdir(mocksDir, {recursive: true});

    await fs.writeFile(
      path.join(mocksDir, "mock-plot.js"),
      `
globalThis._plotCapturedArgs = globalThis._plotCapturedArgs || [];

export function plot(...args) {
  globalThis._plotCapturedArgs.push(args[0]);
  return document.createElement("div");
}

export function getCapturedArgs() {
  return globalThis._plotCapturedArgs;
}

export function clearCapturedArgs() {
  globalThis._plotCapturedArgs = [];
}

export default {
  plot,
  getCapturedArgs,
  clearCapturedArgs
};
`
    );

    await fs.writeFile(
      path.join(mocksDir, "mock-vega-lite-api.js"),
      `
globalThis._vegaLiteCapturedRenderArgs = globalThis._vegaLiteCapturedRenderArgs || [];

export function render(el, options) {
  globalThis._vegaLiteCapturedRenderArgs.push({el, options});
  return Promise.resolve();
}

export function register(vega, vegaLite) {
  return mockApi;
}

export function getCapturedRenderArgs() {
  return globalThis._vegaLiteCapturedRenderArgs;
}

export function clearCapturedRenderArgs() {
  globalThis._vegaLiteCapturedRenderArgs = [];
}

const mockApi = {
  render,
  register
};

export default mockApi;
`
    );

    await fs.writeFile(
      path.join(mocksDir, "mock-vega-lite.js"),
      `
export default {};
`
    );

    await fs.writeFile(
      path.join(mocksDir, "mock-vega.js"),
      `
export default {};
`
    );

    await fs.writeFile(
      path.join(mocksDir, "mock-chartTheme.js"),
      `
export {
  DEFAULT_CHART_THEME,
  toPlotOptions,
  toVegaLiteConfig,
  mergeDeep,
  mergePlotOptions,
  getCategoricalColors,
  getSequentialColors,
  getDivergingColors,
  setChartTheme,
  getChartTheme,
  refreshChartTheme
} from "CHART_THEME_PATH";
`.replace("CHART_THEME_PATH", resolve(projectRoot, "src/client/stdlib/chartTheme.js"))
    );
  }

  async function buildTestModule(mocksDir: string, outFile: string): Promise<any> {
    const testEntry = path.join(mocksDir, "test-entry.js");

    await fs.writeFile(
      testEntry,
      `
export {
  setChartTheme,
  getChartTheme,
  refreshChartTheme,
  DEFAULT_CHART_THEME,
  toPlotOptions,
  toVegaLiteConfig
} from "observablehq:stdlib/chartTheme";

export {default as plotModule} from "PLOT_PATH";
export {default as vegaLiteModule} from "VEGA_LITE_PATH";

export function getPlotCapturedArgs() {
  return globalThis._plotCapturedArgs || [];
}

export function clearPlotCapturedArgs() {
  globalThis._plotCapturedArgs = [];
}

export function getVegaLiteCapturedRenderArgs() {
  return globalThis._vegaLiteCapturedRenderArgs || [];
}

export function clearVegaLiteCapturedRenderArgs() {
  globalThis._vegaLiteCapturedRenderArgs = [];
}
`
        .replace("PLOT_PATH", resolve(projectRoot, "src/client/stdlib/plot.js"))
        .replace("VEGA_LITE_PATH", resolve(projectRoot, "src/client/stdlib/vega-lite.js"))
    );

    const buildOptions: BuildOptions = {
      entryPoints: [testEntry],
      bundle: true,
      format: "esm",
      platform: "browser",
      outfile: outFile,
      logLevel: "silent",
      alias: {
        "npm:@observablehq/plot": path.join(mocksDir, "mock-plot.js"),
        "npm:vega-lite-api": path.join(mocksDir, "mock-vega-lite-api.js"),
        "npm:vega-lite": path.join(mocksDir, "mock-vega-lite.js"),
        "npm:vega": path.join(mocksDir, "mock-vega.js"),
        "observablehq:stdlib/chartTheme": resolve(projectRoot, "src/client/stdlib/chartTheme.js")
      }
    };

    await build(buildOptions);

    const fileUrl = new URL("file://" + outFile);
    const module = await import(fileUrl.toString() + "?t=" + Date.now());
    return module;
  }

  before(async () => {
    tempDir = await createTempDir();
    const mocksDir = path.join(tempDir, "mocks");
    await createMockFiles(mocksDir);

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
        // Skip properties that cannot be assigned
      }
    });

    const style = document.createElement("style");
    style.textContent = `
      :root {
        --theme-foreground: #333;
        --theme-foreground-muted: #666;
        --theme-foreground-fainter: #999;
        --theme-foreground-faintest: #ddd;
        --theme-background: #fff;
        --theme-background-alt: #f5f5f5;
        --sans-serif: system-ui, sans-serif;
        --plot-background: transparent;
        --plot-foreground: var(--theme-foreground);
        --plot-font-family: var(--sans-serif);
        --plot-font-size: 12px;
        --plot-x-show: true;
        --plot-x-tick-count: 5;
        --plot-x-label-color: var(--theme-foreground-muted);
        --plot-x-title-color: var(--theme-foreground);
        --plot-x-tick-color: var(--theme-foreground-faintest);
        --plot-x-domain-color: var(--theme-foreground-fainter);
        --plot-y-show: true;
        --plot-y-tick-count: 5;
        --plot-y-label-color: var(--theme-foreground-muted);
        --plot-y-title-color: var(--theme-foreground);
        --plot-y-tick-color: var(--theme-foreground-faintest);
        --plot-y-domain-color: var(--theme-foreground-fainter);
        --plot-grid-show: true;
        --plot-grid-color: var(--theme-foreground-faintest);
        --plot-grid-width: 1px;
        --plot-grid-dashed: false;
        --plot-grid-opacity: 0.1;
        --plot-legend-show: true;
        --plot-legend-position: top;
        --plot-legend-label-color: var(--theme-foreground);
        --plot-legend-title-color: var(--theme-foreground);
        --plot-legend-label-font-size: 11px;
        --plot-legend-title-font-size: 12px;
        --plot-legend-padding: 8px;
        --plot-tooltip-show: true;
        --plot-tooltip-background: var(--theme-background-alt);
        --plot-tooltip-label-color: var(--theme-foreground);
        --plot-tooltip-value-color: var(--theme-foreground-alt);
        --plot-tooltip-title-color: var(--theme-foreground);
        --plot-tooltip-border-color: var(--theme-foreground-fainter);
        --plot-tooltip-padding: 8px;
        --plot-color-strategy: categorical;
        --plot-color-scheme: ;
        --plot-table-header-background: var(--theme-background);
        --plot-table-header-text-color: var(--theme-foreground);
        --plot-table-row-background: transparent;
        --plot-table-row-alternate-background: var(--theme-background-alt);
      }
    `;
    document.head.appendChild(style);

    globalThis._plotCapturedArgs = [];
    globalThis._vegaLiteCapturedRenderArgs = [];

    testModule = await buildTestModule(mocksDir, path.join(tempDir, "test-bundle.js"));
  });

  after(async () => {
    Object.keys(originalGlobals).forEach((key) => {
      try {
        (globalThis as any)[key] = originalGlobals[key];
      } catch {
        // Skip properties that cannot be restored
      }
    });

    if (dom) {
      dom.window.close();
    }

    if (tempDir) {
      try {
        await fs.rm(tempDir, {recursive: true, force: true});
      } catch {
        // ignore cleanup errors
      }
    }
  });

  afterEach(async () => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }

    testModule.refreshChartTheme();
    testModule.clearPlotCapturedArgs();
    testModule.clearVegaLiteCapturedRenderArgs();
    globalThis._plotCapturedArgs = [];
    globalThis._vegaLiteCapturedRenderArgs = [];
  });

  describe("Plot wrapper", () => {
    it("should apply theme to Plot.plot() calls", async () => {
      testModule.setChartTheme(testTheme);

      const userOptions = {
        marks: [
          {
            type: "dot",
            data: [
              {x: 1, y: 2},
              {x: 2, y: 4}
            ]
          }
        ]
      };

      testModule.plotModule.plot(userOptions);

      const capturedArgs = testModule.getPlotCapturedArgs();

      assert.ok(capturedArgs.length > 0, "Plot.plot() should have been called");

      const receivedOptions = capturedArgs[0];

      assert.strictEqual(receivedOptions.style?.fontFamily, "Inter, sans-serif");
      assert.strictEqual(receivedOptions.style?.fontSize, 14);
      assert.strictEqual(receivedOptions.style?.backgroundColor, "#fff");

      assert.strictEqual(receivedOptions.x?.ticks, 10);
      assert.strictEqual(receivedOptions.x?.labelColor, "#666");
      assert.strictEqual(receivedOptions.x?.titleColor, "#222");

      assert.strictEqual(receivedOptions.y?.ticks, 8);

      assert.strictEqual(typeof receivedOptions.grid, "object");
      assert.strictEqual(receivedOptions.grid?.color, "#eee");
      assert.strictEqual(receivedOptions.grid?.strokeWidth, 2);
      assert.deepStrictEqual(receivedOptions.grid?.strokeDash, [4, 4]);
      assert.strictEqual(receivedOptions.grid?.opacity, 0.5);

      assert.strictEqual(typeof receivedOptions.legend, "object");
      assert.strictEqual(receivedOptions.legend?.position, "bottom");
      assert.strictEqual(receivedOptions.legend?.labelColor, "#555");
      assert.strictEqual(receivedOptions.legend?.titleColor, "#333");
      assert.strictEqual(receivedOptions.legend?.padding, 16);

      assert.deepStrictEqual(receivedOptions.color?.scheme, ["#000", "#333", "#666", "#999", "#ccc"]);

      assert.ok(receivedOptions.marks, "Marks should be preserved");
    });

    it("should respect user explicit false values", async () => {
      testModule.setChartTheme(testTheme);

      const userOptions = {
        grid: false,
        legend: false,
        x: false,
        marks: [
          {
            type: "dot",
            data: [
              {x: 1, y: 2},
              {x: 2, y: 4}
            ]
          }
        ]
      };

      testModule.plotModule.plot(userOptions);

      const capturedArgs = testModule.getPlotCapturedArgs();
      const receivedOptions = capturedArgs[0];

      assert.strictEqual(receivedOptions.grid, false, "grid:false should not be overridden");
      assert.strictEqual(receivedOptions.legend, false, "legend:false should not be overridden");
      assert.strictEqual(receivedOptions.x, false, "x:false should not be overridden");
    });

    it("should merge user partial config with theme", async () => {
      testModule.setChartTheme(testTheme);

      const userOptions = {
        style: {
          fontSize: 16
        },
        x: {
          ticks: 20,
          labelColor: "#000"
        },
        grid: {
          color: "#ff0000"
        },
        legend: {
          position: "top-right"
        },
        marks: [
          {
            type: "dot",
            data: [{x: 1, y: 2}]
          }
        ]
      };

      testModule.plotModule.plot(userOptions);

      const capturedArgs = testModule.getPlotCapturedArgs();
      const receivedOptions = capturedArgs[0];

      assert.strictEqual(receivedOptions.style?.fontSize, 16, "User fontSize should be used");
      assert.strictEqual(receivedOptions.style?.fontFamily, "Inter, sans-serif", "Theme fontFamily should be merged");

      assert.strictEqual(receivedOptions.x?.ticks, 20, "User x.ticks should be used");
      assert.strictEqual(receivedOptions.x?.labelColor, "#000", "User x.labelColor should be used");
      assert.strictEqual(receivedOptions.x?.titleColor, "#222", "Theme x.titleColor should be merged");

      assert.strictEqual(receivedOptions.grid?.color, "#ff0000", "User grid.color should be used");
      assert.strictEqual(receivedOptions.grid?.strokeWidth, 2, "Theme grid.strokeWidth should be merged");

      assert.strictEqual(receivedOptions.legend?.position, "top-right", "User legend.position should be used");
      assert.strictEqual(receivedOptions.legend?.labelColor, "#555", "Theme legend.labelColor should be merged");
    });
  });

  describe("Vega-Lite wrapper", () => {
    it("should apply theme to render() calls", async () => {
      testModule.setChartTheme(testTheme);

      const el = document.createElement("div");
      const userOptions = {
        $schema: "https://vega.github.io/schema/vega-lite/v5.json",
        data: {values: [{a: 1, b: 2}]},
        mark: "point",
        encoding: {
          x: {field: "a"},
          y: {field: "b"}
        }
      };

      await testModule.vegaLiteModule.render(el, userOptions);

      const capturedArgs = testModule.getVegaLiteCapturedRenderArgs();

      assert.ok(capturedArgs.length > 0, "render() should have been called");

      const receivedOptions = capturedArgs[0].options;

      assert.strictEqual(receivedOptions.background, "#fff");
      assert.strictEqual(receivedOptions.font, "Inter, sans-serif");
      assert.strictEqual(receivedOptions.fontSize, 14);

      assert.strictEqual(receivedOptions.config?.axis?.labelColor, "#666");
      assert.strictEqual(receivedOptions.config?.axis?.titleColor, "#222");
      assert.strictEqual(receivedOptions.config?.axis?.tickColor, "#ddd");
      assert.strictEqual(receivedOptions.config?.axis?.domainColor, "#aaa");

      assert.strictEqual(receivedOptions.config?.axisX?.ticks, true);
      assert.strictEqual(receivedOptions.config?.axisX?.tickCount, 10);

      assert.strictEqual(receivedOptions.config?.axisY?.ticks, true);
      assert.strictEqual(receivedOptions.config?.axisY?.tickCount, 8);

      assert.strictEqual(receivedOptions.config?.legend?.disable, false);
      assert.strictEqual(receivedOptions.config?.legend?.orient, "bottom");
      assert.strictEqual(receivedOptions.config?.legend?.labelColor, "#555");
      assert.strictEqual(receivedOptions.config?.legend?.titleColor, "#333");

      assert.strictEqual(receivedOptions.config?.grid?.color, "#eee");
      assert.strictEqual(receivedOptions.config?.grid?.strokeWidth, 2);
      assert.deepStrictEqual(receivedOptions.config?.grid?.strokeDash, [4, 4]);
      assert.strictEqual(receivedOptions.config?.grid?.opacity, 0.5);

      assert.deepStrictEqual(receivedOptions.config?.range?.category, ["#000", "#333", "#666", "#999", "#ccc"]);
      assert.deepStrictEqual(receivedOptions.config?.range?.ramp, ["#000", "#333", "#666", "#999", "#ccc"]);
    });

    it("should respect user explicit false values", async () => {
      testModule.setChartTheme(testTheme);

      const el = document.createElement("div");
      const userOptions = {
        $schema: "https://vega.github.io/schema/vega-lite/v5.json",
        data: {values: [{a: 1, b: 2}]},
        mark: "point",
        encoding: {
          x: {field: "a"},
          y: {field: "b"}
        },
        config: {
          tooltip: false
        }
      };

      await testModule.vegaLiteModule.render(el, userOptions);

      const capturedArgs = testModule.getVegaLiteCapturedRenderArgs();
      const receivedOptions = capturedArgs[0].options;

      assert.strictEqual(receivedOptions.config?.tooltip, false, "tooltip:false should not be overridden");
    });

    it("should merge user partial config with theme", async () => {
      testModule.setChartTheme(testTheme);

      const el = document.createElement("div");
      const userOptions = {
        $schema: "https://vega.github.io/schema/vega-lite/v5.json",
        data: {values: [{a: 1, b: 2}]},
        mark: "point",
        fontSize: 18,
        config: {
          axis: {
            labelColor: "#000"
          },
          legend: {
            orient: "left"
          },
          grid: {
            color: "#0000ff"
          }
        }
      };

      await testModule.vegaLiteModule.render(el, userOptions);

      const capturedArgs = testModule.getVegaLiteCapturedRenderArgs();
      const receivedOptions = capturedArgs[0].options;

      assert.strictEqual(receivedOptions.fontSize, 18, "User fontSize should be used");
      assert.strictEqual(receivedOptions.font, "Inter, sans-serif", "Theme font should be merged");

      assert.strictEqual(receivedOptions.config?.axis?.labelColor, "#000", "User axis.labelColor should be used");
      assert.strictEqual(receivedOptions.config?.axis?.titleColor, "#222", "Theme axis.titleColor should be merged");

      assert.strictEqual(receivedOptions.config?.legend?.orient, "left", "User legend.orient should be used");
      assert.strictEqual(
        receivedOptions.config?.legend?.labelColor,
        "#555",
        "Theme legend.labelColor should be merged"
      );

      assert.strictEqual(receivedOptions.config?.grid?.color, "#0000ff", "User grid.color should be used");
      assert.strictEqual(receivedOptions.config?.grid?.strokeWidth, 2, "Theme grid.strokeWidth should be merged");
    });
  });

  describe("Table wrapper", () => {
    it("should apply theme to table DOM and CSS", async () => {
      const {table} = await import("../../../src/client/stdlib/table.js");
      const {setChartTheme} = await import("../../../src/client/stdlib/chartTheme.js");

      setChartTheme(testTheme);

      const testData = [
        {name: "Alice", age: 25},
        {name: "Bob", age: 30}
      ];

      const tableEl = table(testData, {fieldAnalysis: false});
      document.body.appendChild(tableEl);

      assert.ok(tableEl.classList.contains("__ns__-table"));

      assert.ok(tableEl.style.getPropertyValue("--table-header-background"));
      assert.ok(tableEl.style.getPropertyValue("--table-header-text-color"));
      assert.ok(tableEl.style.getPropertyValue("--table-row-background"));
      assert.ok(tableEl.style.getPropertyValue("--table-row-alternate-background"));
    });
  });
});
