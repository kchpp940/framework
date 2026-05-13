import assert from "node:assert";
import { build } from "esbuild";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { writeFileSync, mkdirSync, rmSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));

const vegaLiteWrapperPath = resolve(__dirname, "..", "..", "..", "src", "client", "stdlib", "vega-lite.js");
const chartThemePath = resolve(__dirname, "..", "..", "..", "src", "client", "stdlib", "chartTheme.js");
const vgplotWrapperPath = resolve(__dirname, "..", "..", "..", "src", "client", "stdlib", "vgplot.js");

describe("vega-lite wrapper real integration", () => {
  let testDir: string;

  beforeEach(() => {
    testDir = join(tmpdir(), `chart-theme-test-${Date.now()}`);
    mkdirSync(testDir, { recursive: true });
    globalThis.__vegaLiteRenderCalls__ = [];
  });

  afterEach(() => {
    if (testDir) {
      rmSync(testDir, { recursive: true, force: true });
    }
    delete globalThis.__vegaLiteRenderCalls__;
  });

  async function buildTestBundle(testCode: string) {
    const testEntryPath = join(testDir, "test-entry.js");
    writeFileSync(testEntryPath, testCode);

    const result = await build({
      entryPoints: [testEntryPath],
      bundle: true,
      write: false,
      platform: "node",
      format: "esm",
      plugins: [
        {
          name: "mock-npm-modules",
          setup(build) {
            build.onResolve({ filter: /^npm:vega$/ }, () => ({
              path: "npm:vega",
              namespace: "mock"
            }));
            build.onResolve({ filter: /^npm:vega-lite$/ }, () => ({
              path: "npm:vega-lite",
              namespace: "mock"
            }));
            build.onResolve({ filter: /^npm:vega-lite-api$/ }, () => ({
              path: "npm:vega-lite-api",
              namespace: "mock"
            }));
            build.onResolve({ filter: /^observablehq:stdlib\/chartTheme$/ }, () => ({
              path: chartThemePath,
              namespace: "file"
            }));

            build.onLoad({ filter: /.*/, namespace: "mock" }, (args) => {
              if (args.path === "npm:vega") {
                return { contents: `export default {};`, loader: "js" };
              }
              if (args.path === "npm:vega-lite") {
                return { contents: `export default {};`, loader: "js" };
              }
              if (args.path === "npm:vega-lite-api") {
                return {
                  contents: `
                    export function register(vega, vegaLite) {
                      const baseApi = {
                        render: function(el, options = {}) {
                          if (!globalThis.__vegaLiteRenderCalls__) {
                            globalThis.__vegaLiteRenderCalls__ = [];
                          }
                          globalThis.__vegaLiteRenderCalls__.push({ el, options });
                          return { el, options };
                        }
                      };
                      return baseApi;
                    }
                    export default { register };
                  `,
                  loader: "js"
                };
              }
              return { contents: `export default {};`, loader: "js" };
            });
          }
        }
      ],
      logLevel: "silent"
    });

    const code = result.outputFiles[0].text;
    const dataUrl = `data:text/javascript;base64,${Buffer.from(code).toString("base64")}`;
    return await import(dataUrl);
  }

  it("real wrapper: auto-apply enabled - applies theme to render options", async () => {
    const testCode = `
      import { setChartTheme, setAutoApply } from "observablehq:stdlib/chartTheme";
      import vl from "${vegaLiteWrapperPath}";

      setAutoApply(true);
      const testTheme = {
        background: "#1a1a2e",
        foreground: "#eaeaea",
        color: { scheme: "observable10" }
      };
      setChartTheme(testTheme);

      const userOptions = { mark: { type: "bar" } };
      vl.render(null, userOptions);

      export const renderCalls = globalThis.__vegaLiteRenderCalls__;
      export const testThemeValue = testTheme;
    `;

    const module = await buildTestBundle(testCode);

    assert.strictEqual(module.renderCalls.length, 1);
    const finalOptions = module.renderCalls[0].options;
    assert.strictEqual(finalOptions.background, module.testThemeValue.background);
    assert.strictEqual(finalOptions.config?.range?.category, module.testThemeValue.color.scheme);
    assert.strictEqual(finalOptions.mark.type, "bar");
  });

  it("real wrapper: user explicit config takes priority", async () => {
    const testCode = `
      import { setChartTheme, setAutoApply } from "observablehq:stdlib/chartTheme";
      import vl from "${vegaLiteWrapperPath}";

      setAutoApply(true);
      const testTheme = {
        background: "#1a1a2e",
        foreground: "#eaeaea",
        color: { scheme: "observable10" }
      };
      setChartTheme(testTheme);

      const userOptions = {
        background: "#user-bg",
        config: {
          axis: { domainColor: "#user-color" }
        }
      };
      vl.render(null, userOptions);

      export const renderCalls = globalThis.__vegaLiteRenderCalls__;
    `;

    const module = await buildTestBundle(testCode);

    assert.strictEqual(module.renderCalls.length, 1);
    const finalOptions = module.renderCalls[0].options;
    assert.strictEqual(finalOptions.background, "#user-bg");
    assert.strictEqual(finalOptions.config?.axis?.domainColor, "#user-color");
  });

  it("real wrapper: false/null not covered by theme", async () => {
    const testCode = `
      import { setChartTheme, setAutoApply } from "observablehq:stdlib/chartTheme";
      import vl from "${vegaLiteWrapperPath}";

      setAutoApply(true);
      setChartTheme({ background: "#theme-bg" });

      const userOptions = { background: null };
      vl.render(null, userOptions);

      export const renderCalls = globalThis.__vegaLiteRenderCalls__;
    `;

    const module = await buildTestBundle(testCode);

    assert.strictEqual(module.renderCalls.length, 1);
    const finalOptions = module.renderCalls[0].options;
    assert.strictEqual(finalOptions.background, null);
  });

  it("real wrapper: auto-apply disabled - does not apply theme", async () => {
    const testCode = `
      import { setChartTheme, setAutoApply } from "observablehq:stdlib/chartTheme";
      import vl from "${vegaLiteWrapperPath}";

      setAutoApply(false);
      setChartTheme({ background: "#theme-bg", foreground: "#theme-fg" });

      const userOptions = { background: "#user-bg" };
      vl.render(null, userOptions);

      export const renderCalls = globalThis.__vegaLiteRenderCalls__;
    `;

    const module = await buildTestBundle(testCode);

    assert.strictEqual(module.renderCalls.length, 1);
    const finalOptions = module.renderCalls[0].options;
    assert.strictEqual(finalOptions.background, "#user-bg");
  });

  it("real wrapper: no theme - returns user config unchanged", async () => {
    const testCode = `
      import { setChartTheme, setAutoApply } from "observablehq:stdlib/chartTheme";
      import vl from "${vegaLiteWrapperPath}";

      setAutoApply(true);
      setChartTheme(null);

      const userOptions = {
        background: "#white",
        config: { axis: { grid: true } }
      };
      vl.render(null, userOptions);

      export const renderCalls = globalThis.__vegaLiteRenderCalls__;
      export const expectedOptions = userOptions;
    `;

    const module = await buildTestBundle(testCode);

    assert.strictEqual(module.renderCalls.length, 1);
    const finalOptions = module.renderCalls[0].options;
    assert.deepStrictEqual(finalOptions, module.expectedOptions);
  });
});

describe("vgplot wrapper real integration", () => {
  let testDir: string;

  beforeEach(() => {
    testDir = join(tmpdir(), `chart-theme-test-${Date.now()}`);
    mkdirSync(testDir, { recursive: true });
  });

  afterEach(() => {
    if (testDir) {
      rmSync(testDir, { recursive: true, force: true });
    }
  });

  async function buildTestBundle(testCode: string) {
    const testEntryPath = join(testDir, "test-entry.js");
    writeFileSync(testEntryPath, testCode);

    const result = await build({
      entryPoints: [testEntryPath],
      bundle: true,
      write: false,
      platform: "node",
      format: "esm",
      plugins: [
        {
          name: "mock-npm-modules",
          setup(build) {
            build.onResolve({ filter: /^npm:@uwdata\/vgplot$/ }, () => ({
              path: "npm:@uwdata/vgplot",
              namespace: "mock"
            }));
            build.onResolve({ filter: /^observablehq:stdlib\/chartTheme$/ }, () => ({
              path: chartThemePath,
              namespace: "file"
            }));
            build.onResolve({ filter: /^observablehq:stdlib\/duckdb$/ }, () => ({
              path: "observablehq:stdlib/duckdb",
              namespace: "mock"
            }));

            build.onLoad({ filter: /.*/, namespace: "mock" }, (args) => {
              if (args.path === "npm:@uwdata/vgplot") {
                return {
                  contents: `
                    export class Coordinator {
                      constructor() {}
                      databaseConnector(connector) {
                        this.connector = connector;
                      }
                    }

                    export function createAPIContext(options) {
                      const api = { theme: null };
                      return api;
                    }

                    export function wasmConnector(options) {
                      return { type: 'wasm', ...options };
                    }

                    export default {
                      Coordinator,
                      createAPIContext,
                      wasmConnector
                    };
                  `,
                  loader: "js"
                };
              }
              if (args.path === "observablehq:stdlib/duckdb") {
                return {
                  contents: `
                    export async function getDefaultClient() {
                      return { _db: { type: 'mock-duckdb' } };
                    }
                  `,
                  loader: "js"
                };
              }
              return { contents: `export default {};`, loader: "js" };
            });
          }
        }
      ],
      logLevel: "silent"
    });

    const code = result.outputFiles[0].text;
    const dataUrl = `data:text/javascript;base64,${Buffer.from(code).toString("base64")}`;
    return await import(dataUrl);
  }

  it("real wrapper: auto-apply enabled - applies theme to api.theme", async () => {
    const testCode = `
      import { setChartTheme, setAutoApply } from "observablehq:stdlib/chartTheme";
      import vg from "${vgplotWrapperPath}";

      setAutoApply(true);
      const testTheme = {
        background: "#1a1a2e",
        foreground: "#eaeaea",
        font: { family: "Inter, sans-serif" },
        color: { scheme: "observable10" }
      };
      setChartTheme(testTheme);

      const api = await vg();

      export const apiTheme = api.theme;
      export const testThemeValue = testTheme;
    `;

    const module = await buildTestBundle(testCode);

    assert.strictEqual(module.apiTheme.background, module.testThemeValue.background);
    assert.strictEqual(module.apiTheme.foreground, module.testThemeValue.foreground);
    assert.strictEqual(module.apiTheme.fontFamily, module.testThemeValue.font.family);
    assert.strictEqual(module.apiTheme.colorScheme, module.testThemeValue.color.scheme);
  });

  it("real wrapper: user config takes priority when passed to getVgplotTheme", async () => {
    const testCode = `
      import { setChartTheme, setAutoApply, getVgplotTheme } from "observablehq:stdlib/chartTheme";

      setAutoApply(true);
      const testTheme = {
        background: "#1a1a2e",
        foreground: "#eaeaea"
      };
      setChartTheme(testTheme);

      const userConfig = {
        background: "#user-bg",
        foreground: "#user-fg"
      };
      const result = getVgplotTheme(userConfig);

      export const resultValue = result;
    `;

    const module = await buildTestBundle(testCode);

    assert.strictEqual(module.resultValue.background, "#user-bg");
    assert.strictEqual(module.resultValue.foreground, "#user-fg");
  });

  it("real wrapper: false/null not covered by theme", async () => {
    const testCode = `
      import { setChartTheme, setAutoApply, getVgplotTheme } from "observablehq:stdlib/chartTheme";

      setAutoApply(true);
      setChartTheme({ background: "#theme-bg" });

      const userConfig = { background: null };
      const result = getVgplotTheme(userConfig);

      export const resultValue = result;
    `;

    const module = await buildTestBundle(testCode);

    assert.strictEqual(module.resultValue.background, null);
  });

  it("real wrapper: auto-apply disabled - does not set api.theme", async () => {
    const testCode = `
      import { setChartTheme, setAutoApply } from "observablehq:stdlib/chartTheme";
      import vg from "${vgplotWrapperPath}";

      setAutoApply(false);
      setChartTheme({ background: "#1a1a2e", foreground: "#eaeaea" });

      const api = await vg();

      export const apiTheme = api.theme;
    `;

    const module = await buildTestBundle(testCode);

    assert.strictEqual(module.apiTheme, null);
  });

  it("real wrapper: no theme - does not set api.theme", async () => {
    const testCode = `
      import { setChartTheme, setAutoApply } from "observablehq:stdlib/chartTheme";
      import vg from "${vgplotWrapperPath}";

      setAutoApply(true);
      setChartTheme(null);

      const api = await vg();

      export const apiTheme = api.theme;
    `;

    const module = await buildTestBundle(testCode);

    assert.strictEqual(module.apiTheme, null);
  });
});

describe("plot adapter real integration", () => {
  let testDir: string;

  beforeEach(() => {
    testDir = join(tmpdir(), `chart-theme-test-${Date.now()}`);
    mkdirSync(testDir, { recursive: true });
  });

  afterEach(() => {
    if (testDir) {
      rmSync(testDir, { recursive: true, force: true });
    }
  });

  async function buildTestBundle(testCode: string) {
    const testEntryPath = join(testDir, "test-entry.js");
    writeFileSync(testEntryPath, testCode);

    const result = await build({
      entryPoints: [testEntryPath],
      bundle: true,
      write: false,
      platform: "node",
      format: "esm",
      plugins: [
        {
          name: "mock-observablehq-stdlib",
          setup(build) {
            build.onResolve({ filter: /^observablehq:stdlib\/chartTheme$/ }, () => ({
              path: chartThemePath,
              namespace: "file"
            }));
          }
        }
      ],
      logLevel: "silent"
    });

    const code = result.outputFiles[0].text;
    const dataUrl = `data:text/javascript;base64,${Buffer.from(code).toString("base64")}`;
    return await import(dataUrl);
  }

  it("Plot adapter: only available via getPlotTheme() - basic usage", async () => {
    const testCode = `
      import { setChartTheme, setAutoApply, getPlotTheme } from "observablehq:stdlib/chartTheme";

      setAutoApply(true);
      const testTheme = {
        background: "#1a1a2e",
        foreground: "#eaeaea",
        font: { family: "Inter, sans-serif" },
        color: { scheme: "observable10" }
      };
      setChartTheme(testTheme);

      const plotConfig = {
        marks: [{ type: "bar", data: [{ x: 1, y: 10 }] }],
        x: { label: "X Axis" },
        y: { label: "Y Axis" }
      };

      const themedConfig = getPlotTheme(plotConfig);

      export const themedConfigValue = themedConfig;
      export const testThemeValue = testTheme;
      export const originalConfig = plotConfig;
    `;

    const module = await buildTestBundle(testCode);

    assert.strictEqual(module.themedConfigValue.style.background, module.testThemeValue.background);
    assert.strictEqual(module.themedConfigValue.style.color, module.testThemeValue.foreground);
    assert.strictEqual(module.themedConfigValue.style.fontFamily, module.testThemeValue.font.family);
    assert.strictEqual(module.themedConfigValue.color, module.testThemeValue.color.scheme);
    assert.strictEqual(module.themedConfigValue.marks[0].type, "bar");
    assert.strictEqual(module.themedConfigValue.x.label, "X Axis");
  });

  it("Plot adapter: user explicit config takes priority", async () => {
    const testCode = `
      import { setChartTheme, setAutoApply, getPlotTheme } from "observablehq:stdlib/chartTheme";

      setAutoApply(true);
      const testTheme = {
        background: "#1a1a2e",
        foreground: "#eaeaea",
        color: { scheme: "observable10" }
      };
      setChartTheme(testTheme);

      const plotConfig = {
        style: {
          background: "#user-bg",
          color: "#user-fg"
        },
        color: "user-scheme",
        marks: [{ type: "line" }]
      };

      const themedConfig = getPlotTheme(plotConfig);

      export const themedConfigValue = themedConfig;
    `;

    const module = await buildTestBundle(testCode);

    assert.strictEqual(module.themedConfigValue.style.background, "#user-bg");
    assert.strictEqual(module.themedConfigValue.style.color, "#user-fg");
    assert.strictEqual(module.themedConfigValue.color, "user-scheme");
  });

  it("Plot adapter: false/null values preserved", async () => {
    const testCode = `
      import { setChartTheme, setAutoApply, getPlotTheme } from "observablehq:stdlib/chartTheme";

      setAutoApply(true);
      setChartTheme({ background: "#theme-bg" });

      const plotConfig = {
        style: {
          background: null
        }
      };

      const themedConfig = getPlotTheme(plotConfig);

      export const themedConfigValue = themedConfig;
    `;

    const module = await buildTestBundle(testCode);

    assert.strictEqual(module.themedConfigValue.style.background, null);
  });

  it("Plot adapter: no theme - returns config unchanged", async () => {
    const testCode = `
      import { setChartTheme, setAutoApply, getPlotTheme } from "observablehq:stdlib/chartTheme";

      setAutoApply(true);
      setChartTheme(null);

      const plotConfig = {
        style: { background: "#white" },
        marks: [{ type: "bar" }]
      };

      const themedConfig = getPlotTheme(plotConfig);

      export const themedConfigValue = themedConfig;
      export const originalConfig = plotConfig;
    `;

    const module = await buildTestBundle(testCode);

    assert.deepStrictEqual(module.themedConfigValue, module.originalConfig);
  });

  it("Plot adapter: auto-apply toggle does not affect getPlotTheme", async () => {
    const testCode = `
      import { setChartTheme, setAutoApply, getPlotTheme } from "observablehq:stdlib/chartTheme";

      setAutoApply(false);
      const testTheme = { background: "#1a1a2e", foreground: "#eaeaea" };
      setChartTheme(testTheme);

      const plotConfig = { marks: [{ type: "dot" }] };
      const themedConfig = getPlotTheme(plotConfig);

      export const themedConfigValue = themedConfig;
      export const testThemeValue = testTheme;
    `;

    const module = await buildTestBundle(testCode);

    assert.strictEqual(module.themedConfigValue.style.background, module.testThemeValue.background);
    assert.strictEqual(module.themedConfigValue.style.color, module.testThemeValue.foreground);
  });
});
