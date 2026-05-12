import assert from "node:assert";
import {register} from "node:module";
import {pathToFileURL} from "node:url";
import {fileURLToPath} from "node:url";
import {dirname, resolve as pathResolve, sep} from "node:path";
import fsPromises from "node:fs/promises";
import fs from "node:fs";
import {createRequire} from "node:module";
import {JSDOM} from "jsdom";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const require = createRequire(import.meta.url);

function findProjectRoot(startDir: string): string {
  let currentDir = startDir;
  while (currentDir !== dirname(currentDir)) {
    const packageJsonPath = pathResolve(currentDir, "package.json");
    try {
      if (fs.existsSync(packageJsonPath)) {
        const pkg = JSON.parse(fs.readFileSync(packageJsonPath, "utf-8"));
        if (pkg.name === "@observablehq/framework") {
          return currentDir;
        }
      }
    } catch {
    }
    currentDir = dirname(currentDir);
  }
  return startDir;
}

const projectRoot = findProjectRoot(__dirname);

function findLoaderPath(): string {
  const testMocksPath = pathResolve(projectRoot, "test", "mocks", "observablehq-loader.js");
  const buildMocksPath = pathResolve(projectRoot, "test", "build", "test", "mocks", "observablehq-loader.js");
  
  if (fs.existsSync(buildMocksPath)) {
    return buildMocksPath;
  }
  return testMocksPath;
}

function findPanelScriptPath(): string {
  return pathResolve(projectRoot, "src", "client", "dataHealthPanel.js");
}

register(pathToFileURL(findLoaderPath()), import.meta.url);

function createHealthUpdateEvent(window: any, detail: any) {
  return new window.CustomEvent("data-health-updated", {detail});
}

function patchPanelScript(script: string): string {
  return script
    .replace(
      /import\s*\{\s*dataHealth\s*\}\s*from\s*["']observablehq:stdlib["']\s*;?/,
      "const { dataHealth } = globalThis;"
    )
    .replace(
      /export\s+function\s+/g,
      "function "
    )
    .replace(
      /export\s*\{[^}]*\}\s*;?\s*$/,
      ""
    );
}

describe("dataHealthPanel 真实 DOM 初始化", () => {
  let dom: JSDOM;
  let window: any;
  let document: any;
  let dataHealth: any;
  let panelScript: string;

  before(async () => {
    const stdlibModule = await import("observablehq:stdlib");
    dataHealth = stdlibModule.dataHealth;
    
    const panelScriptPath = findPanelScriptPath();
    panelScript = await fsPromises.readFile(panelScriptPath, "utf-8");
  });

  beforeEach(() => {
    dataHealth.clear();

    dom = new JSDOM("<!DOCTYPE html><html><head></head><body></body></html>", {
      runScripts: "dangerously",
      resources: "usable",
      url: "http://localhost:3000/",
      beforeParse: (window: any) => {
        (window as any).dataHealth = dataHealth;
      }
    });
    window = dom.window;
    document = window.document;

    const patchedScript = patchPanelScript(panelScript);

    const scriptElement = document.createElement("script");
    scriptElement.textContent = patchedScript;
    document.head.appendChild(scriptElement);
  });

  afterEach(() => {
    delete (globalThis as any).dataHealth;
    dom.window.close();
  });

  describe("面板初始化", () => {
    it("应该创建浮动按钮", () => {
      const toggle = document.getElementById("observablehq-data-health-toggle");
      assert.ok(toggle, "应该创建浮动按钮");
    });

    it("浮动按钮应该有徽章", () => {
      const badge = document.getElementById("observablehq-data-health-badge");
      assert.ok(badge, "应该有徽章元素");
    });

    it("浮动按钮应该有 tooltip", () => {
      const toggle = document.getElementById("observablehq-data-health-toggle");
      assert.ok(toggle?.hasAttribute("title"), "应该有 title 属性");
    });

    it("面板容器应该存在", () => {
      const panel = document.getElementById("observablehq-data-health-panel");
      assert.ok(panel, "应该创建面板容器");
    });

    it("面板初始时应该是关闭的", () => {
      const panel = document.getElementById("observablehq-data-health-panel");
      assert.ok(panel, "面板应该存在");
      assert.ok(!panel.classList.contains("observablehq-data-health-open"), "面板初始时应该关闭");
    });
  });

  describe("徽章更新", () => {
    it("触发 data-health-updated 事件后应该更新面板统计", () => {
      const healthData = [
        {
          name: "data.csv",
          type: "csv",
          rowCount: 100,
          fieldCount: 5,
          size: 1024,
          lastModified: Date.now(),
          parseTime: 10,
          fields: ["A", "B", "C"],
          warnings: [],
          errors: []
        },
        {
          name: "data.json",
          type: "json",
          rowCount: 50,
          fieldCount: 3,
          size: 512,
          lastModified: Date.now(),
          parseTime: 5,
          fields: ["X", "Y"],
          warnings: ["包含 null 值"],
          errors: []
        }
      ];

      dataHealth.set(healthData[0].name, healthData[0]);
      dataHealth.set(healthData[1].name, healthData[1]);

      const event = createHealthUpdateEvent(window, {
        data: Array.from(dataHealth.values()),
        total: 2,
        errors: 0,
        warnings: 1
      });
      window.dispatchEvent(event);

      const countElement = document.getElementById("observablehq-data-health-count");
      assert.strictEqual(countElement?.textContent?.trim(), "2", "面板统计应该显示文件数量");
    });

    it("数据清空后应该重置面板统计", () => {
      dataHealth.set("test.csv", {
        name: "test.csv",
        type: "csv",
        rowCount: 10,
        fieldCount: 2,
        size: 100,
        lastModified: Date.now(),
        parseTime: 1,
        fields: ["A", "B"],
        warnings: [],
        errors: []
      });

      const event1 = createHealthUpdateEvent(window, {
        data: Array.from(dataHealth.values()),
        total: 1,
        errors: 0,
        warnings: 0
      });
      window.dispatchEvent(event1);

      let countElement = document.getElementById("observablehq-data-health-count");
      assert.strictEqual(countElement?.textContent?.trim(), "1", "应该显示 1");

      dataHealth.clear();

      const event2 = createHealthUpdateEvent(window, {
        data: [],
        total: 0,
        errors: 0,
        warnings: 0
      });
      window.dispatchEvent(event2);

      countElement = document.getElementById("observablehq-data-health-count");
      assert.strictEqual(countElement?.textContent?.trim(), "0", "清空后应该显示 0");
    });
  });

  describe("面板统计", () => {
    it("面板应该显示总文件数统计", () => {
      const healthData = [
        {
          name: "data1.csv",
          type: "csv",
          rowCount: 100,
          fieldCount: 5,
          size: 1024,
          lastModified: Date.now(),
          parseTime: 10,
          fields: ["A", "B", "C", "D", "E"],
          warnings: [],
          errors: []
        },
        {
          name: "data2.json",
          type: "json",
          rowCount: 50,
          fieldCount: 3,
          size: 512,
          lastModified: Date.now(),
          parseTime: 5,
          fields: ["X", "Y", "Z"],
          warnings: ["包含空值"],
          errors: []
        }
      ];

      for (const h of healthData) {
        dataHealth.set(h.name, h);
      }

      const event = createHealthUpdateEvent(window, {
        data: Array.from(dataHealth.values()),
        total: 2,
        errors: 0,
        warnings: 1
      });
      window.dispatchEvent(event);

      const toggle = document.getElementById("observablehq-data-health-toggle");
      toggle?.click();

      const countElement = document.getElementById("observablehq-data-health-count");
      assert.strictEqual(countElement?.textContent?.trim(), "2", "应该显示总文件数");
    });

    it("面板应该显示警告计数", () => {
      const healthData = [
        {
          name: "warning1.csv",
          type: "csv",
          rowCount: 100,
          fieldCount: 5,
          size: 1024,
          lastModified: Date.now(),
          parseTime: 10,
          fields: ["A", "B", "C", "D", "E"],
          warnings: ["包含空值", "数据量较大"],
          errors: []
        },
        {
          name: "warning2.json",
          type: "json",
          rowCount: 50,
          fieldCount: 3,
          size: 512,
          lastModified: Date.now(),
          parseTime: 5,
          fields: ["X", "Y", "Z"],
          warnings: ["嵌套结构"],
          errors: []
        }
      ];

      for (const h of healthData) {
        dataHealth.set(h.name, h);
      }

      const event = createHealthUpdateEvent(window, {
        data: Array.from(dataHealth.values()),
        total: 2,
        errors: 0,
        warnings: 3
      });
      window.dispatchEvent(event);

      const toggle = document.getElementById("observablehq-data-health-toggle");
      toggle?.click();

      const warningsElement = document.getElementById("observablehq-data-health-warnings");
      assert.strictEqual(warningsElement?.textContent?.trim(), "3", "应该显示警告数量");
    });

    it("面板应该显示错误计数", () => {
      const healthData = [
        {
          name: "error.csv",
          type: "csv",
          rowCount: 0,
          fieldCount: 0,
          size: 100,
          lastModified: Date.now(),
          parseTime: 1,
          fields: [],
          warnings: [],
          errors: ["解析失败"],
          error: "文件格式错误"
        }
      ];

      for (const h of healthData) {
        dataHealth.set(h.name, h);
      }

      const event = createHealthUpdateEvent(window, {
        data: Array.from(dataHealth.values()),
        total: 1,
        errors: 1,
        warnings: 0
      });
      window.dispatchEvent(event);

      const toggle = document.getElementById("observablehq-data-health-toggle");
      toggle?.click();

      const errorsElement = document.getElementById("observablehq-data-health-errors");
      assert.strictEqual(errorsElement?.textContent?.trim(), "1", "应该显示错误数量");
    });
  });

  describe("告警摘要", () => {
    it("有错误时徽章应该显示错误计数", () => {
      const healthData = [
        {
          name: "error.csv",
          type: "csv",
          rowCount: 0,
          fieldCount: 0,
          size: 100,
          lastModified: Date.now(),
          parseTime: 1,
          fields: [],
          warnings: [],
          errors: ["解析失败"],
          error: "文件格式错误"
        }
      ];

      for (const h of healthData) {
        dataHealth.set(h.name, h);
      }

      const event = createHealthUpdateEvent(window, {
        data: Array.from(dataHealth.values()),
        total: 1,
        errors: 1,
        warnings: 0
      });
      window.dispatchEvent(event);

      const badge = document.getElementById("observablehq-data-health-badge");
      assert.strictEqual(badge?.style.display, "inline-flex", "徽章应该显示");
      assert.strictEqual(badge?.textContent?.trim(), "1", "徽章应该显示 1");
    });

    it("有警告时徽章应该显示警告计数", () => {
      const healthData = [
        {
          name: "warning1.csv",
          type: "csv",
          rowCount: 100,
          fieldCount: 5,
          size: 1024,
          lastModified: Date.now(),
          parseTime: 10,
          fields: ["A", "B", "C", "D", "E"],
          warnings: ["包含空值", "数据量较大"],
          errors: []
        }
      ];

      for (const h of healthData) {
        dataHealth.set(h.name, h);
      }

      const event = createHealthUpdateEvent(window, {
        data: Array.from(dataHealth.values()),
        total: 1,
        errors: 0,
        warnings: 2
      });
      window.dispatchEvent(event);

      const badge = document.getElementById("observablehq-data-health-badge");
      assert.strictEqual(badge?.style.display, "inline-flex", "徽章应该显示");
      assert.strictEqual(badge?.textContent?.trim(), "2", "徽章应该显示 2");
    });

    it("没有告警时徽章应该隐藏", () => {
      const healthData = [
        {
          name: "clean.csv",
          type: "csv",
          rowCount: 100,
          fieldCount: 5,
          size: 1024,
          lastModified: Date.now(),
          parseTime: 10,
          fields: ["A", "B", "C", "D", "E"],
          warnings: [],
          errors: []
        }
      ];

      for (const h of healthData) {
        dataHealth.set(h.name, h);
      }

      const event = createHealthUpdateEvent(window, {
        data: Array.from(dataHealth.values()),
        total: 1,
        errors: 0,
        warnings: 0
      });
      window.dispatchEvent(event);

      const badge = document.getElementById("observablehq-data-health-badge");
      assert.strictEqual(badge?.style.display, "none", "徽章应该隐藏");
    });
  });

  describe("DOM 更新行为", () => {
    it("触发多次事件后 DOM 应该正确更新", () => {
      const initialData = [
        {
          name: "file1.csv",
          type: "csv",
          rowCount: 100,
          fieldCount: 5,
          size: 1024,
          lastModified: Date.now(),
          parseTime: 10,
          fields: ["A", "B", "C", "D", "E"],
          warnings: [],
          errors: []
        }
      ];

      for (const h of initialData) {
        dataHealth.set(h.name, h);
      }

      const event1 = createHealthUpdateEvent(window, {
        data: Array.from(dataHealth.values()),
        total: 1,
        errors: 0,
        warnings: 0
      });
      window.dispatchEvent(event1);

      let countElement = document.getElementById("observablehq-data-health-count");
      assert.strictEqual(countElement?.textContent?.trim(), "1", "第一次更新后应该是 1");

      const newData = [
        {
          name: "file2.json",
          type: "json",
          rowCount: 50,
          fieldCount: 3,
          size: 512,
          lastModified: Date.now(),
          parseTime: 5,
          fields: ["X", "Y", "Z"],
          warnings: ["警告"],
          errors: []
        }
      ];

      for (const h of newData) {
        dataHealth.set(h.name, h);
      }

      const event2 = createHealthUpdateEvent(window, {
        data: Array.from(dataHealth.values()),
        total: 2,
        errors: 0,
        warnings: 1
      });
      window.dispatchEvent(event2);

      countElement = document.getElementById("observablehq-data-health-count");
      assert.strictEqual(countElement?.textContent?.trim(), "2", "第二次更新后应该是 2");
    });

    it("清空数据后 DOM 应该恢复初始状态", () => {
      const healthData = [
        {
          name: "file1.csv",
          type: "csv",
          rowCount: 100,
          fieldCount: 5,
          size: 1024,
          lastModified: Date.now(),
          parseTime: 10,
          fields: ["A", "B", "C", "D", "E"],
          warnings: ["警告1"],
          errors: []
        },
        {
          name: "file2.csv",
          type: "csv",
          rowCount: 50,
          fieldCount: 3,
          size: 512,
          lastModified: Date.now(),
          parseTime: 5,
          fields: ["X", "Y", "Z"],
          warnings: [],
          errors: ["错误1"]
        }
      ];

      for (const h of healthData) {
        dataHealth.set(h.name, h);
      }

      const event1 = createHealthUpdateEvent(window, {
        data: Array.from(dataHealth.values()),
        total: 2,
        errors: 1,
        warnings: 1
      });
      window.dispatchEvent(event1);

      let countElement = document.getElementById("observablehq-data-health-count");
      assert.strictEqual(countElement?.textContent?.trim(), "2", "应该显示 2 个文件");

      dataHealth.clear();

      const event2 = createHealthUpdateEvent(window, {
        data: [],
        total: 0,
        errors: 0,
        warnings: 0
      });
      window.dispatchEvent(event2);

      countElement = document.getElementById("observablehq-data-health-count");
      assert.strictEqual(countElement?.textContent?.trim(), "0", "清空后应该显示 0");
    });
  });
});
