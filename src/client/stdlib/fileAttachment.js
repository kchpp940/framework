const files = new Map();

export function registerFile(name, info, base = location) {
  const href = new URL(name, base).href;
  if (info == null) {
    files.delete(href);
  } else {
    const {path, mimeType, lastModified, size} = info;
    const file = new FileAttachmentImpl(new URL(path, base).href, name.split("/").pop(), mimeType, lastModified, size);
    files.set(href, file);
    return file;
  }
}

function applyColumns(data, columns) {
  if (columns == null) return data;
  if (!Array.isArray(data)) return data;
  const columnSet = new Set(columns);
  const result = data.map(function (row) {
    if (Array.isArray(row)) return row;
    const obj = {};
    for (const key of columnSet) {
      if (key in row) obj[key] = row[key];
    }
    return obj;
  });
  if (data.columns) {
    result.columns = data.columns;
  }
  return result;
}

function trimTextByLines(text, limit) {
  if (limit == null) return text;
  const lines = text.split(/\r?\n/);
  const trimmed = lines.slice(0, limit + 1);
  return trimmed.join("\n");
}

function parseJsonArrayPreview(text, limit) {
  if (limit == null) {
    return JSON.parse(text);
  }
  let trimmed = "";
  let arrayDepth = 0;
  let objectDepth = 0;
  let inString = false;
  let escape = false;
  let count = 0;
  let started = false;
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (inString) {
      if (escape) {
        escape = false;
      } else if (ch === "\\") {
        escape = true;
      } else if (ch === '"') {
        inString = false;
      }
    } else {
      if (ch === "[") {
        arrayDepth++;
        started = true;
        trimmed += ch;
        i++;
        continue;
      } else if (ch === "]") {
        arrayDepth--;
        trimmed += ch;
        i++;
        continue;
      } else if (ch === "{") {
        objectDepth++;
      } else if (ch === "}") {
        objectDepth--;
      } else if (ch === '"') {
        inString = true;
      } else if (ch === "," && arrayDepth === 1 && objectDepth === 0) {
        count++;
        if (count >= limit) {
          trimmed += "]";
          return JSON.parse(trimmed);
        }
      }
    }
    if (started) trimmed += ch;
    i++;
  }
  if (!trimmed.endsWith("]")) trimmed += "]";
  return JSON.parse(trimmed);
}

export function FileAttachment(name, base = location) {
  if (new.target !== undefined) throw new TypeError("FileAttachment is not a constructor");
  let info;
  if (typeof name === "object" && name && "name" in name) (info = name), (name = name.name);
  const file = files.get(new URL(name, base).href);
  if (file) return file;
  if (info) return registerFile(name, info, base);
  throw new Error(`File not found: ${name}`);
}

async function remote_fetch(file) {
  const response = await fetch(await file.url());
  if (!response.ok) throw new Error(`Unable to load file: ${file.name}`);
  return response;
}

export class AbstractFile {
  constructor(name, mimeType = "application/octet-stream", lastModified, size) {
    Object.defineProperties(this, {
      name: {value: `${name}`, enumerable: true},
      mimeType: {value: `${mimeType}`, enumerable: true},
      lastModified: {value: +lastModified, enumerable: true},
      size: {value: +size, enumerable: true}
    });
  }
  async blob() {
    return (await remote_fetch(this)).blob();
  }
  async arrayBuffer() {
    return (await remote_fetch(this)).arrayBuffer();
  }
  async text(encoding) {
    return encoding === undefined
      ? (await remote_fetch(this)).text()
      : new TextDecoder(encoding).decode(await this.arrayBuffer());
  }
  async json({limit, proportion, columns} = {}) {
    if (limit != null && proportion != null) {
      throw new Error("limit and proportion cannot be used together");
    }
    const text = await this.text();
    let data;
    try {
      if (limit != null) {
        data = parseJsonArrayPreview(text, limit);
      } else {
        data = JSON.parse(text);
      }
    } catch {
      data = JSON.parse(text);
    }
    data = applyColumns(data, columns);
    if (proportion != null && Array.isArray(data)) {
      const n = Math.floor(data.length * proportion);
      data = data.slice(0, n);
    }
    return data;
  }
  async stream() {
    return (await remote_fetch(this)).body;
  }
  async dsv({delimiter = ",", array = false, typed = false, limit, proportion, columns} = {}) {
    if (limit != null && proportion != null) {
      throw new Error("limit and proportion cannot be used together");
    }
    let text = await this.text();
    const [, d3] = await Promise.all([null, import("npm:d3-dsv")]);
    const format = d3.dsvFormat(delimiter);
    let trimmedText = text;
    if (limit != null) {
      trimmedText = trimTextByLines(text, limit);
    }
    const parse = array ? format.parseRows : format.parse;
    let data = parse(trimmedText, typed && d3.autoType);
    const originalColumns = data.columns;
    if (array && columns != null) {
      const firstLine = text.split(/\r?\n/)[0] || "";
      const header = firstLine ? format.parseRows(firstLine)[0] : [];
      const columnIndices = columns.map((c) => header.indexOf(c)).filter((i) => i >= 0);
      if (columnIndices.length > 0) {
        data = data.map((row) => columnIndices.map((i) => row[i]));
      }
    } else {
      data = applyColumns(data, columns);
    }
    if (proportion != null) {
      const n = Math.floor(data.length * proportion);
      data = data.slice(0, n);
      if (originalColumns) data.columns = originalColumns;
    }
    if (originalColumns) data.columns = originalColumns;
    return data;
  }
  async csv(options) {
    return this.dsv({...options, delimiter: ","});
  }
  async tsv(options) {
    return this.dsv({...options, delimiter: "\t"});
  }
  async image(props) {
    const url = await this.url();
    return new Promise((resolve, reject) => {
      const i = new Image();
      if (new URL(url, document.baseURI).origin !== new URL(location).origin) i.crossOrigin = "anonymous";
      Object.assign(i, props);
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error(`Unable to load file: ${this.name}`));
      i.src = url;
    });
  }
  async arrow({limit, proportion, columns} = {}) {
    const [Arrow, response] = await Promise.all([import("npm:apache-arrow"), remote_fetch(this)]);
    let table = await Arrow.tableFromIPC(response);
    if (columns != null) {
      const columnSet = new Set(columns);
      const schema = table.schema.select(columns.filter((c) => columnSet.has(c)));
      table = table.select(schema.fields.map((f) => f.name));
    }
    if (limit != null && proportion != null) {
      throw new Error("limit and proportion cannot be used together");
    }
    if (limit != null) {
      table = table.slice(0, limit);
    } else if (proportion != null) {
      const n = Math.floor(table.numRows * proportion);
      table = table.slice(0, n);
    }
    return table;
  }
  async arquero(options = {}) {
    let request;
    let from;
    const {limit, proportion, columns, ...remaining} = options;
    switch (this.mimeType) {
      case "application/json":
        request = this.text();
        from = "fromJSON";
        break;
      case "text/tab-separated-values":
        if (remaining.delimiter === undefined) remaining.delimiter = "\t";
      // fall through
      case "text/csv":
        request = this.text();
        from = "fromCSV";
        break;
      default:
        if (/\.arrow$/i.test(this.name)) {
          request = this.arrow({limit, proportion, columns});
          from = "fromArrow";
        } else if (/\.parquet$/i.test(this.name)) {
          request = this.parquet({limit, proportion, columns});
          from = "fromArrow";
        } else {
          throw new Error(`unable to determine Arquero loader: ${this.name}`);
        }
        break;
    }
    const [aq, body] = await Promise.all([import("npm:arquero"), request]);
    let table = aq[from](body, remaining);
    if (columns != null) {
      table = table.select(columns);
    }
    if (limit != null && proportion != null) {
      throw new Error("limit and proportion cannot be used together");
    }
    if (limit != null) {
      table = table.slice(0, limit);
    } else if (proportion != null) {
      const n = Math.floor(table.numRows() * proportion);
      table = table.slice(0, n);
    }
    return table;
  }
  async parquet({limit, proportion, columns} = {}) {
    const [Arrow, Parquet, buffer] = await Promise.all([import("npm:apache-arrow"), import("npm:parquet-wasm").then(async (Parquet) => (await Parquet.default(import.meta.resolve("npm:parquet-wasm/esm/parquet_wasm_bg.wasm")), Parquet)), this.arrayBuffer()]); // prettier-ignore
    let table = Arrow.tableFromIPC(Parquet.readParquet(new Uint8Array(buffer)).intoIPCStream());
    if (columns != null) {
      const columnSet = new Set(columns);
      const schema = table.schema.select(columns.filter((c) => columnSet.has(c)));
      table = table.select(schema.fields.map((f) => f.name));
    }
    if (limit != null && proportion != null) {
      throw new Error("limit and proportion cannot be used together");
    }
    if (limit != null) {
      table = table.slice(0, limit);
    } else if (proportion != null) {
      const n = Math.floor(table.numRows * proportion);
      table = table.slice(0, n);
    }
    return table;
  }
  async sqlite() {
    const [{SQLiteDatabaseClient}, response] = await Promise.all([import("observablehq:stdlib/sqlite"), this.arrayBuffer()]); // prettier-ignore
    return SQLiteDatabaseClient.open(response);
  }
  async zip() {
    const [{ZipArchive}, buffer] = await Promise.all([import("observablehq:stdlib/zip"), this.arrayBuffer()]);
    return ZipArchive.from(buffer);
  }
  async xml(mimeType = "application/xml") {
    return new DOMParser().parseFromString(await this.text(), mimeType);
  }
  async html() {
    return this.xml("text/html");
  }
  async xlsx() {
    const [{Workbook}, buffer] = await Promise.all([import("observablehq:stdlib/xlsx"), this.arrayBuffer()]);
    return Workbook.load(buffer);
  }
}

class FileAttachmentImpl extends AbstractFile {
  constructor(href, name, mimeType, lastModified, size) {
    super(name, mimeType, lastModified, size);
    Object.defineProperty(this, "href", {value: href});
  }
  async url() {
    return this.href;
  }
}

Object.defineProperty(FileAttachmentImpl, "name", {value: "FileAttachment"}); // prevent mangling
FileAttachment.prototype = FileAttachmentImpl.prototype; // instanceof
