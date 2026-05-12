import assert from "node:assert";
import {
  FileAttachment,
  LazyData,
  isLazyData,
  registerFile,
  summarizeData,
  wrapAsLazyIfNeeded
} from "../../../src/client/stdlib/fileAttachment.js";

function createMockFetch(
  responses: Record<string, {ok: boolean; text?: () => Promise<string>; json?: () => Promise<any>}>
) {
  return (url: string) => {
    const response = responses[url];
    if (!response) {
      return Promise.resolve({ok: false, text: () => Promise.resolve("")});
    }
    return Promise.resolve(response);
  };
}

function createLargeArrayJson(itemCount: number): string {
  const items = Array.from({length: itemCount}, (_, i) => `{"id":${i},"value":"item ${i}"}`);
  return `[${items.join(",")}]`;
}

function createLargeObjectJson(keyCount: number): string {
  const entries = Array.from({length: keyCount}, (_, i) => `"key${i}":${i}`);
  return `{${entries.join(",")}}`;
}

describe("FileAttachment(name)", () => {
  before(() => {
    globalThis.location = new URL("http://localhost:3000/test") as any;
    registerFile("./test.csv", {"name":"./test.csv","mimeType":"text/csv","path":"./_file/test.csv?sha=edd06c0d902e9ce083a9a5d8d0e655732c72e8129d3c60bfe69d228265e892d6"}); // prettier-ignore
  });
  after(() => {
    delete (globalThis as any).location;
  });
  it("returns the file at the specified path", async () => {
    const f = FileAttachment("./test.csv");
    assert.strictEqual(f.name, "test.csv");
    assert.strictEqual(f.mimeType, "text/csv");
    assert.strictEqual(await f.url(), "http://localhost:3000/_file/test.csv?sha=edd06c0d902e9ce083a9a5d8d0e655732c72e8129d3c60bfe69d228265e892d6"); // prettier-ignore
  });
  it("normalizes the specified file path", async () => {
    const f = FileAttachment("test.csv");
    assert.strictEqual(f.name, "test.csv");
    assert.strictEqual(f.mimeType, "text/csv");
    assert.strictEqual(await f.url(), "http://localhost:3000/_file/test.csv?sha=edd06c0d902e9ce083a9a5d8d0e655732c72e8129d3c60bfe69d228265e892d6"); // prettier-ignore
  });
  it("resolves the specified path relative to the current location", async () => {
    const f = FileAttachment("/test.csv");
    assert.strictEqual(f.name, "test.csv");
    assert.strictEqual(f.mimeType, "text/csv");
    assert.strictEqual(await f.url(), "http://localhost:3000/_file/test.csv?sha=edd06c0d902e9ce083a9a5d8d0e655732c72e8129d3c60bfe69d228265e892d6"); // prettier-ignore
  });
  it("resolves the specified path relative to the specified location (1)", async () => {
    const f = FileAttachment("/test.csv", "http://localhost:3000/sub/path");
    assert.strictEqual(f.name, "test.csv");
    assert.strictEqual(f.mimeType, "text/csv");
    assert.strictEqual(await f.url(), "http://localhost:3000/_file/test.csv?sha=edd06c0d902e9ce083a9a5d8d0e655732c72e8129d3c60bfe69d228265e892d6"); // prettier-ignore
  });
  it("resolves the specified path relative to the specified location (2)", async () => {
    const f = FileAttachment("../test.csv", "http://localhost:3000/sub/path");
    assert.strictEqual(f.name, "test.csv");
    assert.strictEqual(f.mimeType, "text/csv");
    assert.strictEqual(await f.url(), "http://localhost:3000/_file/test.csv?sha=edd06c0d902e9ce083a9a5d8d0e655732c72e8129d3c60bfe69d228265e892d6"); // prettier-ignore
  });
  it("returns a canonical instance", async () => {
    const f1 = FileAttachment("/test.csv");
    const f2 = FileAttachment("/test.csv");
    assert.strictEqual(f1, f2);
  });
  it("throws an error if the file does not exist", async () => {
    assert.throws(() => FileAttachment("does-not-exist.csv"), /file not found/i);
    assert.throws(() => FileAttachment("test.csv?found=not"), /file not found/i);
    assert.throws(() => FileAttachment("test.csv", "http://localhost:3000/sub/path"), /file not found/i);
  });
  it("throws an error if used as a constructor", async () => {
    assert.throws(() => new FileAttachment("test.csv"), /not a constructor/i);
  });
});

describe("summarizeData(data)", () => {
  it("summarizes null", () => {
    assert.deepStrictEqual(summarizeData(null), {type: "null", size: 0});
  });

  it("summarizes undefined", () => {
    assert.deepStrictEqual(summarizeData(undefined), {type: "undefined", size: 0});
  });

  it("summarizes arrays", () => {
    assert.deepStrictEqual(summarizeData([1, 2, 3]), {type: "array", length: 3});
    assert.deepStrictEqual(summarizeData([]), {type: "array", length: 0});
  });

  it("summarizes objects", () => {
    assert.deepStrictEqual(summarizeData({a: 1, b: 2}), {type: "object", keys: 2});
    assert.deepStrictEqual(summarizeData({}), {type: "object", keys: 0});
  });

  it("summarizes strings", () => {
    assert.deepStrictEqual(summarizeData("hello"), {type: "string", length: 5});
    assert.deepStrictEqual(summarizeData(""), {type: "string", length: 0});
  });

  it("summarizes primitives", () => {
    assert.deepStrictEqual(summarizeData(42), {type: "number", value: "42"});
    assert.deepStrictEqual(summarizeData(true), {type: "boolean", value: "true"});
  });
});

describe("LazyData", () => {
  it("wraps large arrays lazily", async () => {
    const largeArray = Array.from({length: 1000}, (_, i) => i);
    const loader = () => Promise.resolve(largeArray);
    const lazy = new LazyData(loader, {
      preview: largeArray.slice(0, 100),
      isTruncated: true,
      totalCount: 1000,
      isArray: true
    });

    assert.strictEqual(lazy.isLazy, true);
    assert.strictEqual(lazy.isLoaded, false);
    assert.strictEqual(lazy.preview.length, 100);
    assert.deepStrictEqual(lazy.summary, {type: "array", totalCount: 1000, isTruncated: true});

    const loaded = await lazy.load();
    assert.strictEqual(lazy.isLoaded, true);
    assert.strictEqual(lazy.isLazy, false);
    assert.strictEqual(loaded.length, 1000);
  });

  it("wraps large objects lazily", async () => {
    const largeObject: Record<string, number> = {};
    for (let i = 0; i < 1000; i++) {
      largeObject[`key${i}`] = i;
    }
    const preview: Record<string, number> = {};
    for (let i = 0; i < 100; i++) {
      preview[`key${i}`] = i;
    }

    const loader = () => Promise.resolve(largeObject);
    const lazy = new LazyData(loader, {
      preview,
      isTruncated: true,
      totalCount: 1000,
      isArray: false
    });

    assert.strictEqual(lazy.isLazy, true);
    assert.strictEqual(lazy.isLoaded, false);
    assert.strictEqual(Object.keys(lazy.preview).length, 100);
    assert.deepStrictEqual(lazy.summary, {type: "object", totalCount: 1000, isTruncated: true});

    const loaded = await lazy.load();
    assert.strictEqual(lazy.isLoaded, true);
    assert.strictEqual(Object.keys(loaded).length, 1000);
  });

  it("caches loaded data", async () => {
    let loadCount = 0;
    const loader = () => {
      loadCount++;
      return Promise.resolve([1, 2, 3]);
    };
    const lazy = new LazyData(loader);

    const result1 = await lazy.load();
    const result2 = await lazy.load();

    assert.strictEqual(loadCount, 1);
    assert.strictEqual(result1, result2);
  });

  it("supports iteration over preview", () => {
    const lazy = new LazyData(() => Promise.resolve([1, 2, 3, 4, 5]), {
      preview: [1, 2],
      isTruncated: true,
      totalCount: 5,
      isArray: true
    });

    const values = [...lazy];
    assert.deepStrictEqual(values, [1, 2]);
  });
});

describe("isLazyData(value)", () => {
  it("identifies LazyData instances", () => {
    const lazy = new LazyData(() => Promise.resolve([1, 2, 3]));
    assert.strictEqual(isLazyData(lazy), true);
  });

  it("returns false for non-LazyData values", () => {
    assert.strictEqual(isLazyData(null), false);
    assert.strictEqual(isLazyData(undefined), false);
    assert.strictEqual(isLazyData([1, 2, 3]), false);
    assert.strictEqual(isLazyData({}), false);
    assert.strictEqual(isLazyData("test"), false);
  });
});

describe("wrapAsLazyIfNeeded(data, loader)", () => {
  it("returns small data as-is", () => {
    const smallArray = [1, 2, 3];
    const result = wrapAsLazyIfNeeded(smallArray);
    assert.strictEqual(result, smallArray);
    assert.strictEqual(isLazyData(result), false);
  });

  it("wraps large arrays in LazyData", () => {
    const largeArray = Array.from({length: 1000}, (_, i) => i);
    const result = wrapAsLazyIfNeeded(largeArray);
    assert.strictEqual(isLazyData(result), true);
  });

  it("wraps large objects in LazyData", () => {
    const largeObject: Record<string, number> = {};
    for (let i = 0; i < 1000; i++) {
      largeObject[`key${i}`] = i;
    }
    const result = wrapAsLazyIfNeeded(largeObject);
    assert.strictEqual(isLazyData(result), true);
  });
});

describe("backward compatibility - small data behavior", () => {
  it("small arrays behave normally", () => {
    const smallArray = [1, 2, 3, 4, 5];
    const result = wrapAsLazyIfNeeded(smallArray);
    assert.strictEqual(result, smallArray);
    assert.strictEqual(Array.isArray(result), true);
    assert.strictEqual(result.length, 5);
  });

  it("small objects behave normally", () => {
    const smallObject = {a: 1, b: 2, c: 3};
    const result = wrapAsLazyIfNeeded(smallObject);
    assert.strictEqual(result, smallObject);
    assert.strictEqual(typeof result, "object");
    assert.strictEqual("a" in result, true);
  });

  it("primitives are not affected", () => {
    assert.strictEqual(wrapAsLazyIfNeeded(42), 42);
    assert.strictEqual(wrapAsLazyIfNeeded("test"), "test");
    assert.strictEqual(wrapAsLazyIfNeeded(true), true);
    assert.strictEqual(wrapAsLazyIfNeeded(null), null);
  });
});

describe("FileAttachment.json() - real path integration", () => {
  const originalFetch = globalThis.fetch;
  let mockFetch: any;

  before(() => {
    globalThis.location = new URL("http://localhost:3000/test") as any;
  });

  after(() => {
    delete (globalThis as any).location;
    globalThis.fetch = originalFetch;
  });

  beforeEach(() => {
    registerFile("./small.json", {
      name: "./small.json",
      mimeType: "application/json",
      path: "./_file/small.json?sha=123",
      lastModified: Date.now(),
      size: 100
    });
    registerFile("./large-array.json", {
      name: "./large-array.json",
      mimeType: "application/json",
      path: "./_file/large-array.json?sha=456",
      lastModified: Date.now(),
      size: 1024 * 1024
    });
    registerFile("./large-object.json", {
      name: "./large-object.json",
      mimeType: "application/json",
      path: "./_file/large-object.json?sha=789",
      lastModified: Date.now(),
      size: 1024 * 1024
    });
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("small JSON returns raw array (not LazyData)", async () => {
    const smallData = [1, 2, 3, 4, 5];
    mockFetch = createMockFetch({
      "http://localhost:3000/_file/small.json?sha=123": {
        ok: true,
        text: () => Promise.resolve(JSON.stringify(smallData))
      }
    });
    globalThis.fetch = mockFetch;

    const f = FileAttachment("./small.json");
    const result = await f.json();

    assert.strictEqual(isLazyData(result), false);
    assert.deepStrictEqual(result, smallData);
  });

  it("small JSON returns raw object (not LazyData)", async () => {
    const smallData = {a: 1, b: 2, c: 3};
    mockFetch = createMockFetch({
      "http://localhost:3000/_file/small.json?sha=123": {
        ok: true,
        text: () => Promise.resolve(JSON.stringify(smallData))
      }
    });
    globalThis.fetch = mockFetch;

    const f = FileAttachment("./small.json");
    const result = await f.json();

    assert.strictEqual(isLazyData(result), false);
    assert.deepStrictEqual(result, smallData);
  });

  it("large JSON array returns LazyData by default", async () => {
    const largeJson = createLargeArrayJson(1000);
    mockFetch = createMockFetch({
      "http://localhost:3000/_file/large-array.json?sha=456": {
        ok: true,
        text: () => Promise.resolve(largeJson)
      }
    });
    globalThis.fetch = mockFetch;

    const f = FileAttachment("./large-array.json");
    const result = await f.json();

    assert.strictEqual(isLazyData(result), true);
    assert.strictEqual(result.isLazy, true);
    assert.strictEqual(result.isLoaded, false);
    assert.ok(result.preview);
    assert.strictEqual(result.preview.length, 100);
    assert.deepStrictEqual(result.summary, {
      type: "array",
      totalCount: 1000,
      isTruncated: true
    });
  });

  it("large JSON object returns LazyData by default", async () => {
    const largeJson = createLargeObjectJson(1000);
    mockFetch = createMockFetch({
      "http://localhost:3000/_file/large-object.json?sha=789": {
        ok: true,
        text: () => Promise.resolve(largeJson)
      }
    });
    globalThis.fetch = mockFetch;

    const f = FileAttachment("./large-object.json");
    const result = await f.json();

    assert.strictEqual(isLazyData(result), true);
    assert.strictEqual(result.isLazy, true);
    assert.strictEqual(result.isLoaded, false);
    assert.ok(result.preview);
    assert.strictEqual(Object.keys(result.preview).length, 100);
    assert.deepStrictEqual(result.summary, {
      type: "object",
      totalCount: 1000,
      isTruncated: true
    });
  });

  it("{full: true} forces full parse even for large JSON", async () => {
    const largeJson = createLargeArrayJson(1000);
    mockFetch = createMockFetch({
      "http://localhost:3000/_file/large-array.json?sha=456": {
        ok: true,
        text: () => Promise.resolve(largeJson)
      }
    });
    globalThis.fetch = mockFetch;

    const f = FileAttachment("./large-array.json");
    const result = await f.json({full: true});

    assert.strictEqual(isLazyData(result), false);
    assert.strictEqual(Array.isArray(result), true);
    assert.strictEqual(result.length, 1000);
  });

  it("LazyData.load() returns full data", async () => {
    const largeJson = createLargeArrayJson(1000);
    mockFetch = createMockFetch({
      "http://localhost:3000/_file/large-array.json?sha=456": {
        ok: true,
        text: () => Promise.resolve(largeJson)
      }
    });
    globalThis.fetch = mockFetch;

    const f = FileAttachment("./large-array.json");
    const lazy = await f.json();

    assert.strictEqual(isLazyData(lazy), true);
    assert.strictEqual(lazy.isLoaded, false);

    const fullData = await lazy.load();

    assert.strictEqual(lazy.isLoaded, true);
    assert.strictEqual(lazy.isLazy, false);
    assert.strictEqual(Array.isArray(fullData), true);
    assert.strictEqual(fullData.length, 1000);
  });

  it("LazyData caches loaded data", async () => {
    let fetchCount = 0;
    const largeJson = createLargeArrayJson(1000);
    mockFetch = createMockFetch({
      "http://localhost:3000/_file/large-array.json?sha=456": {
        ok: true,
        text: () => {
          fetchCount++;
          return Promise.resolve(largeJson);
        }
      }
    });
    globalThis.fetch = mockFetch;

    const f = FileAttachment("./large-array.json");
    const lazy = await f.json();

    const result1 = await lazy.load();
    const result2 = await lazy.load();

    assert.strictEqual(fetchCount, 1);
    assert.strictEqual(result1, result2);
  });

  it("LazyData.fileName and fileSize are set from FileAttachment", async () => {
    const largeJson = createLargeArrayJson(1000);
    mockFetch = createMockFetch({
      "http://localhost:3000/_file/large-array.json?sha=456": {
        ok: true,
        text: () => Promise.resolve(largeJson)
      }
    });
    globalThis.fetch = mockFetch;

    const f = FileAttachment("./large-array.json");
    const lazy = await f.json();

    assert.strictEqual(lazy.fileName, "large-array.json");
    assert.strictEqual(lazy.fileSize, 1024 * 1024);
  });

  it("LazyData.requiresConfirmation is true for large data", async () => {
    const largeJson = createLargeArrayJson(1000);
    mockFetch = createMockFetch({
      "http://localhost:3000/_file/large-array.json?sha=456": {
        ok: true,
        text: () => Promise.resolve(largeJson)
      }
    });
    globalThis.fetch = mockFetch;

    const f = FileAttachment("./large-array.json");
    const lazy = await f.json();

    assert.strictEqual(lazy.requiresConfirmation, true);
  });

  it("LazyData supports iteration over preview", async () => {
    const largeJson = createLargeArrayJson(1000);
    mockFetch = createMockFetch({
      "http://localhost:3000/_file/large-array.json?sha=456": {
        ok: true,
        text: () => Promise.resolve(largeJson)
      }
    });
    globalThis.fetch = mockFetch;

    const f = FileAttachment("./large-array.json");
    const lazy = await f.json();

    const values = [...lazy];
    assert.strictEqual(values.length, 100);
    assert.deepStrictEqual(values[0], {id: 0, value: "item 0"});
  });
});
