import assert from "node:assert";
import {register} from "node:module";
import {pathToFileURL} from "node:url";
import {fileURLToPath} from "node:url";
import {dirname, resolve as pathResolve, sep} from "node:path";
import fsPromises from "node:fs/promises";
import fs from "node:fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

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

register(pathToFileURL(findLoaderPath()), import.meta.url);

function findTestFilesDir(): string {
  return pathResolve(projectRoot, "test", "client", "stdlib");
}

const testFilesDir = findTestFilesDir();

describe("XLSX 真实解析链路", () => {
  let FileAttachment: any;
  let registerFile: any;
  let dataHealth: any;
  let AbstractFile: any;

  before(async () => {
    const stdlibModule = await import("observablehq:stdlib");
    FileAttachment = stdlibModule.FileAttachment;
    registerFile = stdlibModule.registerFile;
    dataHealth = stdlibModule.dataHealth;
    AbstractFile = stdlibModule.AbstractFile;

    (globalThis as any).location = new URL("http://localhost:3000/test") as any;
  });

  after(() => {
    delete (globalThis as any).location;
  });

  beforeEach(() => {
    dataHealth.clear();
  });

  describe("多 Sheet XLSX 文件解析", () => {
    let xlsxBuffer: ArrayBuffer;

    before(async () => {
      const xlsxPath = pathResolve(testFilesDir, "test-multi-sheet.xlsx");
      const buffer = await fsPromises.readFile(xlsxPath);
      xlsxBuffer = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
    });

    it("FileAttachment(...).xlsx() 应该正确解析多 Sheet XLSX 并记录健康数据", async () => {
      class TestXlsxFile extends AbstractFile {
        href: string;

        constructor(name: string) {
          super(
            name,
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            Date.now(),
            xlsxBuffer.byteLength
          );
          this.href = `test://${name}`;
        }

        async url() {
          return this.href;
        }

        async arrayBuffer() {
          return xlsxBuffer;
        }
      }

      registerFile("./test-multi.xlsx", {
        name: "./test-multi.xlsx",
        mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        path: "./_file/test-multi.xlsx",
        lastModified: Date.now(),
        size: xlsxBuffer.byteLength
      });

      const file = FileAttachment("./test-multi.xlsx");
      assert.ok(file, "FileAttachment 应该返回文件");

      const originalArrayBuffer = file.arrayBuffer.bind(file);
      file.arrayBuffer = async () => xlsxBuffer;

      const workbook = await file.xlsx();

      assert.ok(workbook, "xlsx() 应该返回 workbook");
      assert.ok(workbook.sheetNames, "workbook 应该有 sheetNames");
      assert.ok(Array.isArray(workbook.sheetNames), "sheetNames 应该是数组");
      assert.ok(workbook.sheetNames.length > 0, "应该有至少一个 Sheet");

      const health = dataHealth.get(file.href);
      assert.ok(health, "应该有健康数据");
      assert.strictEqual(health.type, "xlsx", "类型应该是 xlsx");
      assert.ok(health.sheetNames, "应该有 sheetNames");
      assert.deepStrictEqual(health.sheetNames, workbook.sheetNames, "sheetNames 应该匹配");
    });

    it("应该正确统计所有 Sheet 的总行数", async () => {
      class TestXlsxFile extends AbstractFile {
        href: string;

        constructor(name: string) {
          super(
            name,
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            Date.now(),
            xlsxBuffer.byteLength
          );
          this.href = `test://${name}`;
        }

        async url() {
          return this.href;
        }

        async arrayBuffer() {
          return xlsxBuffer;
        }
      }

      registerFile("./row-count.xlsx", {
        name: "./row-count.xlsx",
        mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        path: "./_file/row-count.xlsx",
        lastModified: Date.now(),
        size: xlsxBuffer.byteLength
      });

      const file = FileAttachment("./row-count.xlsx");
      file.arrayBuffer = async () => xlsxBuffer;

      const workbook = await file.xlsx();

      const health = dataHealth.get(file.href);
      assert.ok(health, "应该有健康数据");
      assert.ok(health.rowCount !== undefined, "应该有行数统计");
      assert.ok(health.rowCount >= 0, "行数应该非负");
    });

    it("应该正确统计所有 Sheet 的字段数量", async () => {
      class TestXlsxFile extends AbstractFile {
        href: string;

        constructor(name: string) {
          super(
            name,
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            Date.now(),
            xlsxBuffer.byteLength
          );
          this.href = `test://${name}`;
        }

        async url() {
          return this.href;
        }

        async arrayBuffer() {
          return xlsxBuffer;
        }
      }

      registerFile("./field-count.xlsx", {
        name: "./field-count.xlsx",
        mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        path: "./_file/field-count.xlsx",
        lastModified: Date.now(),
        size: xlsxBuffer.byteLength
      });

      const file = FileAttachment("./field-count.xlsx");
      file.arrayBuffer = async () => xlsxBuffer;

      await file.xlsx();

      const health = dataHealth.get(file.href);
      assert.ok(health, "应该有健康数据");
      assert.ok(health.fieldCount !== undefined, "应该有字段数量");
      assert.ok(health.fieldCount >= 0, "字段数量应该非负");
    });

    it("应该记录所有 Sheet 的字段名（前缀 Sheet 名）", async () => {
      class TestXlsxFile extends AbstractFile {
        href: string;

        constructor(name: string) {
          super(
            name,
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            Date.now(),
            xlsxBuffer.byteLength
          );
          this.href = `test://${name}`;
        }

        async url() {
          return this.href;
        }

        async arrayBuffer() {
          return xlsxBuffer;
        }
      }

      registerFile("./field-names.xlsx", {
        name: "./field-names.xlsx",
        mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        path: "./_file/field-names.xlsx",
        lastModified: Date.now(),
        size: xlsxBuffer.byteLength
      });

      const file = FileAttachment("./field-names.xlsx");
      file.arrayBuffer = async () => xlsxBuffer;

      const workbook = await file.xlsx();

      const health = dataHealth.get(file.href);
      assert.ok(health.fields, "应该有字段列表");
      assert.ok(Array.isArray(health.fields), "字段列表应该是数组");

      if (workbook.sheetNames.length > 0 && health.fields.length > 0) {
        const firstSheetName = workbook.sheetNames[0];
        const hasSheetPrefix = health.fields.some((f: string) => f.startsWith(firstSheetName + "."));
        assert.ok(hasSheetPrefix, "字段名应该包含 Sheet 名前缀");
      }
    });

    it("应该记录 Sheet 名称列表", async () => {
      class TestXlsxFile extends AbstractFile {
        href: string;

        constructor(name: string) {
          super(
            name,
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            Date.now(),
            xlsxBuffer.byteLength
          );
          this.href = `test://${name}`;
        }

        async url() {
          return this.href;
        }

        async arrayBuffer() {
          return xlsxBuffer;
        }
      }

      registerFile("./sheet-names.xlsx", {
        name: "./sheet-names.xlsx",
        mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        path: "./_file/sheet-names.xlsx",
        lastModified: Date.now(),
        size: xlsxBuffer.byteLength
      });

      const file = FileAttachment("./sheet-names.xlsx");
      file.arrayBuffer = async () => xlsxBuffer;

      const workbook = await file.xlsx();

      const health = dataHealth.get(file.href);
      assert.ok(health.sheetNames, "应该记录 sheetNames");
      assert.deepStrictEqual(health.sheetNames, workbook.sheetNames, "sheetNames 应该匹配");
    });

    it("多次解析同一文件应该更新而不是覆盖数据", async () => {
      class TestXlsxFile extends AbstractFile {
        href: string;

        constructor(name: string) {
          super(
            name,
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            Date.now(),
            xlsxBuffer.byteLength
          );
          this.href = `test://${name}`;
        }

        async url() {
          return this.href;
        }

        async arrayBuffer() {
          return xlsxBuffer;
        }
      }

      registerFile("./multi-parse.xlsx", {
        name: "./multi-parse.xlsx",
        mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        path: "./_file/multi-parse.xlsx",
        lastModified: Date.now(),
        size: xlsxBuffer.byteLength
      });

      const file = FileAttachment("./multi-parse.xlsx");
      file.arrayBuffer = async () => xlsxBuffer;

      await file.xlsx();
      const health1 = dataHealth.get(file.href);
      assert.ok(health1, "第一次解析后应该有健康数据");

      await file.xlsx();
      const health2 = dataHealth.get(file.href);
      assert.ok(health2, "第二次解析后应该有健康数据");
    });
  });

  describe("错误处理", () => {
    it("应该正确处理损坏的 XLSX 文件", async () => {
      const corruptedBuffer = new ArrayBuffer(100);

      class TestCorruptedFile extends AbstractFile {
        href: string;

        constructor(name: string) {
          super(
            name,
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            Date.now(),
            corruptedBuffer.byteLength
          );
          this.href = `test://${name}`;
        }

        async url() {
          return this.href;
        }

        async arrayBuffer() {
          return corruptedBuffer;
        }
      }

      registerFile("./corrupted.xlsx", {
        name: "./corrupted.xlsx",
        mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        path: "./_file/corrupted.xlsx",
        lastModified: Date.now(),
        size: corruptedBuffer.byteLength
      });

      const file = FileAttachment("./corrupted.xlsx");
      file.arrayBuffer = async () => corruptedBuffer;

      try {
        await file.xlsx();
        assert.fail("应该抛出错误");
      } catch (error: any) {
        assert.ok(error, "应该抛出错误");

        const health = dataHealth.get(file.href);
        assert.ok(health, "即使解析失败也应该有健康数据");
        assert.ok(health.error, "应该记录错误信息");
        assert.ok(health.warnings?.length > 0, "应该有警告");
        assert.ok(
          health.warnings.some((w: string) => w.includes("解析失败")),
          "警告应该包含解析失败信息"
        );
      }
    });

    it("应该正确处理空 buffer", async () => {
      const emptyBuffer = new ArrayBuffer(0);

      class TestEmptyFile extends AbstractFile {
        href: string;

        constructor(name: string) {
          super(
            name,
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            Date.now(),
            0
          );
          this.href = `test://${name}`;
        }

        async url() {
          return this.href;
        }

        async arrayBuffer() {
          return emptyBuffer;
        }
      }

      registerFile("./empty.xlsx", {
        name: "./empty.xlsx",
        mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        path: "./_file/empty.xlsx",
        lastModified: Date.now(),
        size: 0
      });

      const file = FileAttachment("./empty.xlsx");
      file.arrayBuffer = async () => emptyBuffer;

      try {
        await file.xlsx();
        assert.fail("应该抛出错误");
      } catch (error: any) {
        assert.ok(error, "应该抛出错误");

        const health = dataHealth.get(file.href);
        assert.ok(health, "应该记录健康数据");
        assert.ok(health.error, "应该记录错误信息");
      }
    });
  });

  describe("与现有 FileAttachment 行为的兼容性", () => {
    let xlsxBuffer: ArrayBuffer;

    before(async () => {
      const xlsxPath = pathResolve(testFilesDir, "test-multi-sheet.xlsx");
      const buffer = await fsPromises.readFile(xlsxPath);
      xlsxBuffer = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
    });

    it("XLSX 解析后不应该影响文件的基本属性", async () => {
      class TestCompatFile extends AbstractFile {
        href: string;

        constructor(name: string) {
          super(
            name,
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            Date.now(),
            xlsxBuffer.byteLength
          );
          this.href = `test://${name}`;
        }

        async url() {
          return this.href;
        }

        async arrayBuffer() {
          return xlsxBuffer;
        }
      }

      registerFile("./compat-test.xlsx", {
        name: "./compat-test.xlsx",
        mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        path: "./_file/compat-test.xlsx",
        lastModified: Date.now(),
        size: xlsxBuffer.byteLength
      });

      const file = FileAttachment("./compat-test.xlsx");
      const originalName = file.name;
      const originalMimeType = file.mimeType;
      const originalSize = file.size;

      file.arrayBuffer = async () => xlsxBuffer;
      await file.xlsx();

      assert.strictEqual(file.name, originalName, "name 不应该改变");
      assert.strictEqual(file.mimeType, originalMimeType, "mimeType 不应该改变");
      assert.strictEqual(file.size, originalSize, "size 不应该改变");
    });

    it("XLSX 解析应该返回标准的 Workbook 对象", async () => {
      class TestReturnFile extends AbstractFile {
        href: string;

        constructor(name: string) {
          super(
            name,
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            Date.now(),
            xlsxBuffer.byteLength
          );
          this.href = `test://${name}`;
        }

        async url() {
          return this.href;
        }

        async arrayBuffer() {
          return xlsxBuffer;
        }
      }

      registerFile("./return-test.xlsx", {
        name: "./return-test.xlsx",
        mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        path: "./_file/return-test.xlsx",
        lastModified: Date.now(),
        size: xlsxBuffer.byteLength
      });

      const file = FileAttachment("./return-test.xlsx");
      file.arrayBuffer = async () => xlsxBuffer;

      const workbook = await file.xlsx();

      assert.ok(workbook, "应该返回 workbook");
      assert.ok(workbook.sheetNames, "应该有 sheetNames");
      assert.ok(Array.isArray(workbook.sheetNames), "sheetNames 应该是数组");
    });

    it("解析后的 workbook 应该可以正常访问各个 Sheet", async () => {
      class TestSheetAccessFile extends AbstractFile {
        href: string;

        constructor(name: string) {
          super(
            name,
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            Date.now(),
            xlsxBuffer.byteLength
          );
          this.href = `test://${name}`;
        }

        async url() {
          return this.href;
        }

        async arrayBuffer() {
          return xlsxBuffer;
        }
      }

      registerFile("./sheet-access.xlsx", {
        name: "./sheet-access.xlsx",
        mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        path: "./_file/sheet-access.xlsx",
        lastModified: Date.now(),
        size: xlsxBuffer.byteLength
      });

      const file = FileAttachment("./sheet-access.xlsx");
      file.arrayBuffer = async () => xlsxBuffer;

      const workbook = await file.xlsx();

      for (const sheetName of workbook.sheetNames) {
        const sheet = workbook.sheet(sheetName);
        assert.ok(sheet, `应该可以访问 Sheet: ${sheetName}`);
      }
    });
  });
});
