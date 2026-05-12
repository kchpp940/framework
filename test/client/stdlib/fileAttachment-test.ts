/* eslint-disable import/first, import/order, import/no-unresolved */
import {register} from "node:module";
import {dirname, resolve} from "node:path";
import {fileURLToPath, pathToFileURL} from "node:url";

register(resolve(dirname(fileURLToPath(import.meta.url)), "../../loaders/npm-loader.js"), pathToFileURL("./"));

import assert from "node:assert";
import {MockAgent, getGlobalDispatcher, setGlobalDispatcher} from "undici";
import type * as ArrowType from "apache-arrow";
import {FileAttachment, registerFile} from "../../../src/client/stdlib/fileAttachment.js";
/* eslint-enable import/first, import/order, import/no-unresolved */

const csvContent = `id,name,age
1,Alice,25
2,Bob,30
3,Charlie,35
4,David,40
5,Eve,45`;

const jsonContent = JSON.stringify([
  {id: 1, name: "Alice", age: 25},
  {id: 2, name: "Bob", age: 30},
  {id: 3, name: "Charlie", age: 35},
  {id: 4, name: "David", age: 40},
  {id: 5, name: "Eve", age: 45}
]);

const jsonWithNestedContent = JSON.stringify([
  {
    id: 1,
    name: "Alice, Jr.",
    address: {city: "New York", zip: "10001"},
    note: 'Say "hello"'
  },
  {
    id: 2,
    name: "Bob",
    address: {city: "Boston", zip: "02108"},
    note: 'Have a \\"nice\\" day'
  },
  {
    id: 3,
    name: "Charlie",
    address: {city: "Chicago", zip: "60601"},
    note: 'Nested: {"key": "value"}'
  }
]);

let ArrowModule: typeof ArrowType;

async function getArrow() {
  if (!ArrowModule) {
    ArrowModule = (await import("apache-arrow")) as unknown as typeof ArrowType;
  }
  return ArrowModule;
}

async function createTestArrowBuffer(): Promise<Buffer> {
  const Arrow = await getArrow();
  const table = Arrow.tableFromArrays({
    id: [1, 2, 3, 4, 5],
    name: ["Alice", "Bob", "Charlie", "David", "Eve"],
    age: [25, 30, 35, 40, 45]
  });
  const buffer = Arrow.tableToIPC(table);
  return Buffer.from(buffer);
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

describe("FileAttachment data sampling", () => {
  const globalDispatcher = getGlobalDispatcher();
  let agent: MockAgent;

  beforeEach(() => {
    agent = new MockAgent();
    agent.disableNetConnect();
    setGlobalDispatcher(agent);
    globalThis.location = new URL("http://localhost:3000/test") as any;
  });

  afterEach(() => {
    setGlobalDispatcher(globalDispatcher);
    delete (globalThis as any).location;
  });

  describe("csv sampling (real call chain)", () => {
    it("applies limit option", async () => {
      registerFile("./data.csv", {
        name: "./data.csv",
        mimeType: "text/csv",
        path: "./data.csv"
      });
      agent
        .get("http://localhost:3000")
        .intercept({path: "/data.csv", method: "GET"})
        .reply(200, csvContent, {headers: {"content-type": "text/csv"}});

      const file = FileAttachment("./data.csv");
      const data = await file.csv({limit: 3});

      assert.strictEqual(data.length, 3);
      assert.strictEqual(data[0].id, "1");
      assert.strictEqual(data[2].name, "Charlie");
      assert.deepStrictEqual(data.columns, ["id", "name", "age"]);
    });

    it("applies columns option", async () => {
      registerFile("./data.csv", {
        name: "./data.csv",
        mimeType: "text/csv",
        path: "./data.csv"
      });
      agent
        .get("http://localhost:3000")
        .intercept({path: "/data.csv", method: "GET"})
        .reply(200, csvContent, {headers: {"content-type": "text/csv"}});

      const file = FileAttachment("./data.csv");
      const data = await file.csv({columns: ["id", "name"]});

      assert.strictEqual(data.length, 5);
      assert.deepStrictEqual(Object.keys(data[0]), ["id", "name"]);
      assert.strictEqual((data[0] as any).age, undefined);
      assert.deepStrictEqual(data.columns, ["id", "name", "age"]);
    });

    it("combines limit and columns", async () => {
      registerFile("./data.csv", {
        name: "./data.csv",
        mimeType: "text/csv",
        path: "./data.csv"
      });
      agent
        .get("http://localhost:3000")
        .intercept({path: "/data.csv", method: "GET"})
        .reply(200, csvContent, {headers: {"content-type": "text/csv"}});

      const file = FileAttachment("./data.csv");
      const data = await file.csv({limit: 2, columns: ["id"]});

      assert.strictEqual(data.length, 2);
      assert.deepStrictEqual(Object.keys(data[0]), ["id"]);
    });

    it("applies proportion option", async () => {
      registerFile("./data.csv", {
        name: "./data.csv",
        mimeType: "text/csv",
        path: "./data.csv"
      });
      agent
        .get("http://localhost:3000")
        .intercept({path: "/data.csv", method: "GET"})
        .reply(200, csvContent, {headers: {"content-type": "text/csv"}});

      const file = FileAttachment("./data.csv");
      const data = await file.csv({proportion: 0.4});

      assert.strictEqual(data.length, 2);
    });

    it("throws when both limit and proportion are provided", async () => {
      registerFile("./data.csv", {
        name: "./data.csv",
        mimeType: "text/csv",
        path: "./data.csv"
      });
      agent
        .get("http://localhost:3000")
        .intercept({path: "/data.csv", method: "GET"})
        .reply(200, csvContent, {headers: {"content-type": "text/csv"}});

      const file = FileAttachment("./data.csv");
      await assert.rejects(() => file.csv({limit: 2, proportion: 0.5}), /limit and proportion cannot be used together/);
    });
  });

  describe("json sampling (real call chain)", () => {
    it("applies limit option", async () => {
      registerFile("./data.json", {
        name: "./data.json",
        mimeType: "application/json",
        path: "./data.json"
      });
      agent
        .get("http://localhost:3000")
        .intercept({path: "/data.json", method: "GET"})
        .reply(200, jsonContent, {headers: {"content-type": "application/json"}});

      const file = FileAttachment("./data.json");
      const data = await file.json({limit: 3});

      assert.strictEqual(data.length, 3);
      assert.strictEqual(data[0].id, 1);
      assert.strictEqual(data[2].name, "Charlie");
    });

    it("applies columns option", async () => {
      registerFile("./data.json", {
        name: "./data.json",
        mimeType: "application/json",
        path: "./data.json"
      });
      agent
        .get("http://localhost:3000")
        .intercept({path: "/data.json", method: "GET"})
        .reply(200, jsonContent, {headers: {"content-type": "application/json"}});

      const file = FileAttachment("./data.json");
      const data = await file.json({columns: ["id", "name"]});

      assert.strictEqual(data.length, 5);
      assert.deepStrictEqual(Object.keys(data[0]), ["id", "name"]);
      assert.strictEqual((data[0] as any).age, undefined);
    });

    it("combines limit and columns", async () => {
      registerFile("./data.json", {
        name: "./data.json",
        mimeType: "application/json",
        path: "./data.json"
      });
      agent
        .get("http://localhost:3000")
        .intercept({path: "/data.json", method: "GET"})
        .reply(200, jsonContent, {headers: {"content-type": "application/json"}});

      const file = FileAttachment("./data.json");
      const data = await file.json({limit: 2, columns: ["id"]});

      assert.strictEqual(data.length, 2);
      assert.deepStrictEqual(Object.keys(data[0]), ["id"]);
    });

    it("applies proportion option", async () => {
      registerFile("./data.json", {
        name: "./data.json",
        mimeType: "application/json",
        path: "./data.json"
      });
      agent
        .get("http://localhost:3000")
        .intercept({path: "/data.json", method: "GET"})
        .reply(200, jsonContent, {headers: {"content-type": "application/json"}});

      const file = FileAttachment("./data.json");
      const data = await file.json({proportion: 0.4});

      assert.strictEqual(data.length, 2);
    });

    it("throws when both limit and proportion are provided", async () => {
      registerFile("./data.json", {
        name: "./data.json",
        mimeType: "application/json",
        path: "./data.json"
      });
      agent
        .get("http://localhost:3000")
        .intercept({path: "/data.json", method: "GET"})
        .reply(200, jsonContent, {headers: {"content-type": "application/json"}});

      const file = FileAttachment("./data.json");
      await assert.rejects(
        () => file.json({limit: 2, proportion: 0.5}),
        /limit and proportion cannot be used together/
      );
    });

    it("handles nested objects in json", async () => {
      registerFile("./data.json", {
        name: "./data.json",
        mimeType: "application/json",
        path: "./data.json"
      });
      agent
        .get("http://localhost:3000")
        .intercept({path: "/data.json", method: "GET"})
        .reply(200, jsonWithNestedContent, {headers: {"content-type": "application/json"}});

      const file = FileAttachment("./data.json");
      const data = await file.json({limit: 2});

      assert.strictEqual(data.length, 2);
      assert.strictEqual(data[0].id, 1);
      assert.deepStrictEqual(data[0].address, {city: "New York", zip: "10001"});
      assert.strictEqual(data[1].name, "Bob");
    });

    it("handles commas inside strings", async () => {
      registerFile("./data.json", {
        name: "./data.json",
        mimeType: "application/json",
        path: "./data.json"
      });
      agent
        .get("http://localhost:3000")
        .intercept({path: "/data.json", method: "GET"})
        .reply(200, jsonWithNestedContent, {headers: {"content-type": "application/json"}});

      const file = FileAttachment("./data.json");
      const data = await file.json({limit: 1});

      assert.strictEqual(data.length, 1);
      assert.strictEqual(data[0].name, "Alice, Jr.");
    });

    it("handles escaped quotes in strings", async () => {
      registerFile("./data.json", {
        name: "./data.json",
        mimeType: "application/json",
        path: "./data.json"
      });
      agent
        .get("http://localhost:3000")
        .intercept({path: "/data.json", method: "GET"})
        .reply(200, jsonWithNestedContent, {headers: {"content-type": "application/json"}});

      const file = FileAttachment("./data.json");
      const data = await file.json({limit: 2});

      assert.strictEqual(data.length, 2);
      assert.strictEqual(data[0].note, 'Say "hello"');
      assert.strictEqual(data[1].note, 'Have a \\"nice\\" day');
    });
  });

  describe("arrow sampling (real call chain)", () => {
    it("applies limit option", async () => {
      const arrowBuffer = await createTestArrowBuffer();
      registerFile("./data.arrow", {
        name: "./data.arrow",
        mimeType: "application/vnd.apache.arrow.file",
        path: "./data.arrow"
      });
      agent
        .get("http://localhost:3000")
        .intercept({path: "/data.arrow", method: "GET"})
        .reply(200, arrowBuffer, {headers: {"content-type": "application/vnd.apache.arrow.file"}});

      const file = FileAttachment("./data.arrow");
      const table = await file.arrow({limit: 3});

      assert.strictEqual(table.numRows, 3);
      assert.strictEqual(table.get(0).id, 1);
      assert.strictEqual(table.get(2).name, "Charlie");
    });

    it("applies proportion option", async () => {
      const arrowBuffer = await createTestArrowBuffer();
      registerFile("./data.arrow", {
        name: "./data.arrow",
        mimeType: "application/vnd.apache.arrow.file",
        path: "./data.arrow"
      });
      agent
        .get("http://localhost:3000")
        .intercept({path: "/data.arrow", method: "GET"})
        .reply(200, arrowBuffer, {headers: {"content-type": "application/vnd.apache.arrow.file"}});

      const file = FileAttachment("./data.arrow");
      const table = await file.arrow({proportion: 0.4});

      assert.strictEqual(table.numRows, 2);
    });

    it("applies columns option and updates schema", async () => {
      const arrowBuffer = await createTestArrowBuffer();
      registerFile("./data.arrow", {
        name: "./data.arrow",
        mimeType: "application/vnd.apache.arrow.file",
        path: "./data.arrow"
      });
      agent
        .get("http://localhost:3000")
        .intercept({path: "/data.arrow", method: "GET"})
        .reply(200, arrowBuffer, {headers: {"content-type": "application/vnd.apache.arrow.file"}});

      const file = FileAttachment("./data.arrow");
      const table = await file.arrow({columns: ["id", "name"]});

      assert.strictEqual(table.numRows, 5);
      assert.strictEqual(table.schema.fields.length, 2);
      assert.strictEqual(table.schema.fields[0].name, "id");
      assert.strictEqual(table.schema.fields[1].name, "name");
      const firstRow = table.get(0);
      assert.strictEqual(firstRow.id, 1);
      assert.strictEqual(firstRow.name, "Alice");
      assert.strictEqual(firstRow.age, undefined);
    });

    it("combines limit and columns", async () => {
      const arrowBuffer = await createTestArrowBuffer();
      registerFile("./data.arrow", {
        name: "./data.arrow",
        mimeType: "application/vnd.apache.arrow.file",
        path: "./data.arrow"
      });
      agent
        .get("http://localhost:3000")
        .intercept({path: "/data.arrow", method: "GET"})
        .reply(200, arrowBuffer, {headers: {"content-type": "application/vnd.apache.arrow.file"}});

      const file = FileAttachment("./data.arrow");
      const table = await file.arrow({limit: 2, columns: ["id"]});

      assert.strictEqual(table.numRows, 2);
      assert.strictEqual(table.schema.fields.length, 1);
      assert.strictEqual(table.schema.fields[0].name, "id");
    });

    it("throws when both limit and proportion are provided", async () => {
      const arrowBuffer = await createTestArrowBuffer();
      registerFile("./data.arrow", {
        name: "./data.arrow",
        mimeType: "application/vnd.apache.arrow.file",
        path: "./data.arrow"
      });
      agent
        .get("http://localhost:3000")
        .intercept({path: "/data.arrow", method: "GET"})
        .reply(200, arrowBuffer, {headers: {"content-type": "application/vnd.apache.arrow.file"}});

      const file = FileAttachment("./data.arrow");
      await assert.rejects(
        () => file.arrow({limit: 2, proportion: 0.5}),
        /limit and proportion cannot be used together/
      );
    });
  });
});
