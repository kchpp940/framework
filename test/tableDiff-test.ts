import assert from "node:assert";
import {diffTables, normalizeTableSource} from "../src/tableDiff.js";

describe("normalizeTableSource", () => {
  it("normalizes absolute path to relative path", () => {
    const result = normalizeTableSource("/index", "/table.csv");
    assert.strictEqual(result, "./table.csv");
  });

  it("normalizes relative path", () => {
    const result = normalizeTableSource("/index", "./table.csv");
    assert.strictEqual(result, "./table.csv");
  });

  it("normalizes nested relative path", () => {
    const result = normalizeTableSource("/index", "./data/table.csv");
    assert.strictEqual(result, "./data/table.csv");
  });

  it("normalizes absolute path for nested page", () => {
    const result = normalizeTableSource("/sub/page", "/table.csv");
    assert.strictEqual(result, "../table.csv");
  });

  it("preserves non-asset paths", () => {
    const result = normalizeTableSource("/index", "https://example.com/data.csv");
    assert.strictEqual(result, "https://example.com/data.csv");
  });
});

describe("diffTables", () => {
  it("detects added table", () => {
    const patch = diffTables(
      new Map(),
      new Map([["table", "./table.csv"]]),
      new Map(),
      new Map()
    );
    assert.deepStrictEqual(patch.removed, []);
    assert.strictEqual(patch.added.length, 1);
    assert.strictEqual(patch.added[0].name, "table");
    assert.strictEqual(patch.added[0].path, "./table.csv");
  });

  it("detects removed table", () => {
    const patch = diffTables(
      new Map([["table", "./table.csv"]]),
      new Map(),
      new Map(),
      new Map()
    );
    assert.deepStrictEqual(patch.removed, ["table"]);
    assert.deepStrictEqual(patch.added, []);
  });

  it("detects table source change", () => {
    const patch = diffTables(
      new Map([["table", "./table.csv"]]),
      new Map([["table", "./new-table.csv"]]),
      new Map(),
      new Map()
    );
    assert.deepStrictEqual(patch.removed, ["table"]);
    assert.strictEqual(patch.added.length, 1);
    assert.strictEqual(patch.added[0].name, "table");
    assert.strictEqual(patch.added[0].path, "./new-table.csv");
  });

  it("detects file content change with matching normalized paths", () => {
    const patch = diffTables(
      new Map([["table", "./table.csv"]]),
      new Map([["table", "./table.csv"]]),
      new Map([["./table.csv", "/_file/table.csv?sha=old"]]),
      new Map([["./table.csv", "/_file/table.csv?sha=new"]])
    );
    assert.deepStrictEqual(patch.removed, ["table"]);
    assert.strictEqual(patch.added.length, 1);
    assert.strictEqual(patch.added[0].name, "table");
    assert.strictEqual(patch.added[0].path, "./table.csv");
  });

  it("reproduces bug: path mismatch prevents detection", () => {
    const patch = diffTables(
      new Map([["table", "/table.csv"]]),
      new Map([["table", "/table.csv"]]),
      new Map([["./table.csv", "/_file/table.csv?sha=old"]]),
      new Map([["./table.csv", "/_file/table.csv?sha=new"]])
    );
    assert.deepStrictEqual(patch.removed, []);
    assert.deepStrictEqual(patch.added, []);
  });

  it("fixes bug: normalized paths enable detection", () => {
    const oldPath = normalizeTableSource("/index", "/table.csv");
    const newPath = normalizeTableSource("/index", "/table.csv");

    const patch = diffTables(
      new Map([["table", oldPath]]),
      new Map([["table", newPath]]),
      new Map([[oldPath, "/_file/table.csv?sha=old"]]),
      new Map([[newPath, "/_file/table.csv?sha=new"]])
    );
    assert.deepStrictEqual(patch.removed, ["table"]);
    assert.strictEqual(patch.added.length, 1);
    assert.strictEqual(patch.added[0].name, "table");
  });

  it("no change when paths and hashes match", () => {
    const patch = diffTables(
      new Map([["table", "./table.csv"]]),
      new Map([["table", "./table.csv"]]),
      new Map([["./table.csv", "/_file/table.csv?sha=same"]]),
      new Map([["./table.csv", "/_file/table.csv?sha=same"]])
    );
    assert.deepStrictEqual(patch.removed, []);
    assert.deepStrictEqual(patch.added, []);
  });
});
