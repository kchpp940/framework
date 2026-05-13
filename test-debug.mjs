import {build} from "esbuild";
import path from "path";
import os from "os";
import fs from "fs/promises";

const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "chart-theme-test-"));
const mocksDir = path.join(tempDir, "mocks");
await fs.mkdir(mocksDir, {recursive: true});

await fs.writeFile(
  path.join(mocksDir, "mock-vega-lite-api.js"),
  `
globalThis._vegaLiteCapturedRenderArgs = globalThis._vegaLiteCapturedRenderArgs || [];

const mockApi = {
  render(el, options) {
    globalThis._vegaLiteCapturedRenderArgs.push({el, options});
    return Promise.resolve();
  },
  register(vega, vegaLite) {
    return Object.create(mockApi);
  }
};

export function getCapturedRenderArgs() {
  return globalThis._vegaLiteCapturedRenderArgs;
}

export function clearCapturedRenderArgs() {
  globalThis._vegaLiteCapturedRenderArgs = [];
}

export default mockApi;
`
);

await fs.writeFile(path.join(mocksDir, "mock-vega-lite.js"), `export default {};`);

await fs.writeFile(path.join(mocksDir, "mock-vega.js"), `export default {};`);

const buildOptions = {
  entryPoints: ["/Users/pkcha/framework/src/client/stdlib/vega-lite.js"],
  bundle: true,
  format: "esm",
  platform: "browser",
  outfile: path.join(tempDir, "vega-lite-bundle.js"),
  logLevel: "info",
  alias: {
    "npm:vega-lite-api": path.join(mocksDir, "mock-vega-lite-api.js"),
    "npm:vega-lite": path.join(mocksDir, "mock-vega-lite.js"),
    "npm:vega": path.join(mocksDir, "mock-vega.js"),
    "observablehq:stdlib/chartTheme": "/Users/pkcha/framework/src/client/stdlib/chartTheme.js"
  }
};

await build(buildOptions);
const content = await fs.readFile(path.join(tempDir, "vega-lite-bundle.js"), "utf-8");
console.log("File content:");
console.log(content);
