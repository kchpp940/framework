import assert from "node:assert";
import {
  Diagnostic,
  DiagnosticManager,
  createDiagnostic,
  createConfigError,
  createDependencyError,
  createPageError,
  createHotReloadError,
  createModuleLoadError,
  createStyleInjectError,
  createRuntimeError,
  createStartupError,
  formatDiagnostic,
  globalDiagnosticManager
} from "../src/diagnostic.js";
import {
  DiagnosticError,
  ConfigError,
  DependencyError,
  PageError,
  HotReloadError,
  ModuleLoadError,
  StyleInjectError,
  RuntimeError,
  isDiagnosticError
} from "../src/error.js";

describe("Diagnostic System", () => {
  let manager: DiagnosticManager;

  beforeEach(() => {
    manager = new DiagnosticManager();
  });

  describe("Diagnostic Categories", () => {
    it("should create config error with structured fields", () => {
      const error = new ConfigError("配置文件解析失败", {
        file: "observablehq.config.ts",
        line: 15,
        column: 8
      });

      assert.ok(error instanceof DiagnosticError);
      assert.ok(isDiagnosticError(error));
      assert.strictEqual(error.message, "配置文件解析失败");
      assert.strictEqual(error.diagnostic.category, "config");
      assert.strictEqual(error.diagnostic.location?.file, "observablehq.config.ts");
      assert.strictEqual(error.diagnostic.location?.line, 15);
      assert.strictEqual(error.diagnostic.location?.column, 8);
      assert.ok(error.diagnostic.suggestion);
      assert.ok(error.diagnostic.suggestion!.includes("配置"));
    });

    it("should create dependency error with structured fields", () => {
      const error = new DependencyError("npm 包未安装: lodash");

      assert.ok(error instanceof DiagnosticError);
      assert.strictEqual(error.message, "npm 包未安装: lodash");
      assert.strictEqual(error.diagnostic.category, "dependency");
      assert.ok(error.diagnostic.suggestion);
      assert.ok(error.diagnostic.suggestion!.includes("npm install"));
    });

    it("should create page error with structured fields", () => {
      const error = new PageError("页面语法错误", {
        path: "/dashboard",
        file: "src/index.md"
      });

      assert.strictEqual(error.diagnostic.category, "page");
      assert.strictEqual(error.diagnostic.location?.path, "/dashboard");
      assert.strictEqual(error.diagnostic.location?.file, "src/index.md");
      assert.ok(error.diagnostic.suggestion);
    });

    it("should create hot-reload error with structured fields", () => {
      const error = new HotReloadError("文件变更检测失败");

      assert.strictEqual(error.diagnostic.category, "hot-reload");
      assert.ok(error.diagnostic.suggestion);
    });

    it("should create module-load error with structured fields", () => {
      const error = new ModuleLoadError("无法加载模块: ./utils.js");

      assert.strictEqual(error.diagnostic.category, "module-load");
      assert.ok(error.diagnostic.suggestion);
    });

    it("should create style-inject error with structured fields", () => {
      const error = new StyleInjectError("样式文件编译失败");

      assert.strictEqual(error.diagnostic.category, "style-inject");
      assert.ok(error.diagnostic.suggestion);
    });

    it("should create runtime error with structured fields", () => {
      const error = new RuntimeError("变量未定义: data");

      assert.strictEqual(error.diagnostic.category, "runtime");
      assert.ok(error.diagnostic.suggestion);
    });
  });

  describe("Diagnostic Creation Functions", () => {
    it("should create startup diagnostic with all fields", () => {
      const diagnostic = createStartupError("服务器启动失败，端口被占用", {
        details: "端口 3000 已被另一个进程占用",
        location: {path: "/"}
      });

      assert.strictEqual(diagnostic.category, "startup");
      assert.strictEqual(diagnostic.severity, "error");
      assert.strictEqual(diagnostic.message, "服务器启动失败，端口被占用");
      assert.strictEqual(diagnostic.details, "端口 3000 已被另一个进程占用");
      assert.strictEqual(diagnostic.location?.path, "/");
      assert.ok(diagnostic.suggestion);
    });

    it("should create config diagnostic with all fields", () => {
      const diagnostic = createConfigError("无效的配置值", {
        location: {file: "observablehq.config.ts", line: 20},
        suggestion: "请检查 base 路径配置"
      });

      assert.strictEqual(diagnostic.category, "config");
      assert.strictEqual(diagnostic.severity, "error");
      assert.strictEqual(diagnostic.message, "无效的配置值");
      assert.strictEqual(diagnostic.location?.line, 20);
    });

    it("should create module-load diagnostic with all fields", () => {
      const diagnostic = createModuleLoadError("模块导入失败", {
        details: "SyntaxError: Unexpected token",
        location: {path: "/_import/foo.js", line: 10},
        stack: "Error: ..."
      });

      assert.strictEqual(diagnostic.category, "module-load");
      assert.strictEqual(diagnostic.details, "SyntaxError: Unexpected token");
      assert.strictEqual(diagnostic.stack, "Error: ...");
    });

    it("should create style-inject diagnostic with all fields", () => {
      const diagnostic = createStyleInjectError("CSS 编译错误", {
        location: {path: "/styles/main.css"},
        details: "Invalid property value"
      });

      assert.strictEqual(diagnostic.category, "style-inject");
      assert.strictEqual(diagnostic.location?.path, "/styles/main.css");
    });
  });

  describe("DiagnosticManager", () => {
    it("should add and retrieve diagnostics", () => {
      const diagnostic = manager.add(createConfigError("测试错误"));
      
      assert.strictEqual(diagnostic.category, "config");
      assert.strictEqual(diagnostic.severity, "error");
      assert.ok(diagnostic.timestamp > 0);

      const all = manager.getAll();
      assert.strictEqual(all.length, 1);
      assert.strictEqual(all[0].id, diagnostic.id);
    });

    it("should categorize diagnostics", () => {
      manager.add(createConfigError("配置错误"));
      manager.add(createModuleLoadError("模块错误"));
      manager.add(createStyleInjectError("样式错误"));

      assert.strictEqual(manager.getByCategory("config").length, 1);
      assert.strictEqual(manager.getByCategory("module-load").length, 1);
      assert.strictEqual(manager.getByCategory("style-inject").length, 1);
      assert.strictEqual(manager.getAll().length, 3);
    });

    it("should check for errors", () => {
      assert.strictEqual(manager.hasErrors(), false);
      
      manager.add(createConfigError("测试错误"));
      assert.strictEqual(manager.hasErrors(), true);
    });

    it("should clear diagnostics", () => {
      manager.add(createConfigError("错误1"));
      manager.add(createModuleLoadError("错误2"));
      
      manager.clear("config");
      assert.strictEqual(manager.getAll().length, 1);
      assert.strictEqual(manager.getByCategory("config").length, 0);
      
      manager.clear();
      assert.strictEqual(manager.getAll().length, 0);
    });

    it("should notify listeners", () => {
      let received: Diagnostic | null = null;
      const remove = manager.addListener((d) => {
        received = d;
      });

      const diagnostic = manager.add(createConfigError("测试"));
      assert.strictEqual(received?.id, diagnostic.id);

      remove();
      manager.add(createModuleLoadError("另一个测试"));
      assert.strictEqual(received?.id, diagnostic.id);
    });

    it("should convert to socket message", () => {
      const diagnostic = manager.add(createConfigError("测试", {
        stack: "test stack"
      }));

      const message = manager.toSocketMessage(diagnostic);
      assert.strictEqual(message.type, "diagnostic");
      assert.strictEqual(message.diagnostic.id, diagnostic.id);

      const clearMessage = manager.toClearSocketMessage("config");
      assert.strictEqual(clearMessage.type, "clear");
      assert.strictEqual(clearMessage.category, "config");
    });
  });

  describe("Diagnostic Formatting", () => {
    it("should format diagnostic with all fields", () => {
      const diagnostic = manager.add(createConfigError("配置错误", {
        location: {file: "config.ts", line: 10, column: 5},
        details: "详细信息",
        suggestion: "解决建议"
      }));

      const formatted = formatDiagnostic(diagnostic);

      assert.ok(formatted.includes("[ERROR]"));
      assert.ok(formatted.includes("[config]"));
      assert.ok(formatted.includes("配置错误"));
      assert.ok(formatted.includes("config.ts:10:5"));
      assert.ok(formatted.includes("详细信息"));
      assert.ok(formatted.includes("解决建议"));
      assert.ok(formatted.includes("Time:"));
    });

    it("should format diagnostic without location", () => {
      const diagnostic = manager.add(createConfigError("简单错误"));
      const formatted = formatDiagnostic(diagnostic);

      assert.ok(formatted.includes("[ERROR]"));
      assert.ok(formatted.includes("[config]"));
      assert.ok(formatted.includes("简单错误"));
    });
  });

  describe("DiagnosticError.fromError", () => {
    it("should convert regular error to diagnostic error", () => {
      const original = new Error("原始错误");
      original.stack = "Error: 原始错误\n  at test.js:1:1";

      const diagnostic = DiagnosticError.fromError(original, {
        category: "page",
        location: {path: "/test"}
      });

      assert.ok(diagnostic instanceof DiagnosticError);
      assert.strictEqual(diagnostic.message, "原始错误");
      assert.strictEqual(diagnostic.diagnostic.category, "page");
      assert.strictEqual(diagnostic.stack, "Error: 原始错误\n  at test.js:1:1");
      assert.strictEqual(diagnostic.cause, original);
    });
  });

  describe("Four Diagnostic Scenarios", () => {
    it("Scenario 1: 启动失败 - 应该输出结构化字段、错误来源和处理建议", () => {
      const diagnostic = createStartupError("启动失败: 无法读取配置文件", {
        details: "ENOENT: no such file or directory, open 'observablehq.config.ts'",
        location: {path: "/", file: "observablehq.config.ts"},
        suggestion: "请检查项目根目录是否存在 observablehq.config.ts 配置文件"
      });

      assert.strictEqual(diagnostic.category, "startup");
      assert.strictEqual(diagnostic.severity, "error");
      assert.ok(diagnostic.message.includes("启动失败"));
      assert.ok(diagnostic.details?.includes("ENOENT"));
      assert.strictEqual(diagnostic.location?.file, "observablehq.config.ts");
      assert.ok(diagnostic.suggestion?.includes("配置文件"));
    });

    it("Scenario 2: 热更新失败 - 应该输出结构化字段、错误来源和处理建议", () => {
      const diagnostic = createHotReloadError("热更新失败: 页面解析错误", {
        details: "SyntaxError: Unexpected token '}'",
        location: {path: "/dashboard", file: "src/index.md", line: 42},
        suggestion: "检查 src/index.md 第 42 行的代码块语法"
      });

      assert.strictEqual(diagnostic.category, "hot-reload");
      assert.strictEqual(diagnostic.severity, "error");
      assert.ok(diagnostic.message.includes("热更新"));
      assert.ok(diagnostic.details?.includes("SyntaxError"));
      assert.strictEqual(diagnostic.location?.line, 42);
      assert.ok(diagnostic.suggestion?.includes("第 42 行"));
    });

    it("Scenario 3: 模块加载失败 - 应该输出结构化字段、错误来源和处理建议", () => {
      const diagnostic = createModuleLoadError("模块加载失败: 无法解析导入", {
        details: "Cannot find module './missing-module'",
        location: {path: "/_import/utils.js", file: "src/utils.js", line: 5},
        suggestion: "检查导入路径 './missing-module' 是否正确，或确认模块文件存在"
      });

      assert.strictEqual(diagnostic.category, "module-load");
      assert.strictEqual(diagnostic.severity, "error");
      assert.ok(diagnostic.message.includes("模块加载"));
      assert.ok(diagnostic.details?.includes("Cannot find module"));
      assert.strictEqual(diagnostic.location?.path, "/_import/utils.js");
      assert.ok(diagnostic.suggestion?.includes("导入路径"));
    });

    it("Scenario 4: 样式注入失败 - 应该输出结构化字段、错误来源和处理建议", () => {
      const diagnostic = createStyleInjectError("样式注入失败: CSS 编译错误", {
        details: "Invalid CSS after 'color: ': expected expression (e.g. 1px, bold), was ';'",
        location: {path: "/styles/custom.css", file: "src/styles/custom.css", line: 15},
        suggestion: "检查 src/styles/custom.css 第 15 行的 CSS 语法"
      });

      assert.strictEqual(diagnostic.category, "style-inject");
      assert.strictEqual(diagnostic.severity, "error");
      assert.ok(diagnostic.message.includes("样式注入"));
      assert.ok(diagnostic.details?.includes("Invalid CSS"));
      assert.strictEqual(diagnostic.location?.file, "src/styles/custom.css");
      assert.ok(diagnostic.suggestion?.includes("CSS 语法"));
    });
  });
});
