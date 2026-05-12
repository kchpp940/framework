const files = new Map();

export const dataHealth = new Map();

export function registerFile(name, info, base = location) {
  const href = new URL(name, base).href;
  if (info == null) {
    const existingFile = files.get(href);
    files.delete(href);
    dataHealth.delete(href);
    if (existingFile && existingFile.href) {
      dataHealth.delete(existingFile.href);
    }
  } else {
    const {path, mimeType, lastModified, size} = info;
    const file = new FileAttachmentImpl(new URL(path, base).href, name.split("/").pop(), mimeType, lastModified, size);
    files.set(href, file);
    return file;
  }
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

function updateHealth(file, data) {
  const href = file.href || file.name;
  const existing = dataHealth.get(href) || {};
  dataHealth.set(href, {...existing, ...data});
  if (typeof window !== "undefined" && window.dispatchEvent) {
    window.dispatchEvent(new CustomEvent("data-health-updated", {detail: {href, data: dataHealth.get(href)}}));
  }
}

function analyzeDataHealth(data) {
  const warnings = [];
  const fields = new Set();
  let rowCount = 0;
  let nullCount = 0;
  let duplicateFields = false;

  if (Array.isArray(data)) {
    rowCount = data.length;
    if (data.length > 0 && typeof data[0] === "object") {
      const fieldCounts = new Map();
      for (const row of data) {
        for (const [key, value] of Object.entries(row)) {
          if (key === "#") continue;
          fields.add(key);
          fieldCounts.set(key, (fieldCounts.get(key) || 0) + 1);
          if (value === null || value === undefined || value === "") nullCount++;
        }
      }
      for (const [key, count] of fieldCounts) {
        if (count !== data.length) warnings.push(`字段 "${key}" 存在 ${data.length - count} 个缺失值`);
      }
    }
  } else if (data && typeof data === "object" && data.columns) {
    rowCount = data.length;
    for (const col of data.columns) {
      if (fields.has(col)) duplicateFields = true;
      fields.add(col);
    }
    if (duplicateFields) warnings.push("检测到重复列名");
    for (const row of data) {
      for (const key of data.columns) {
        if (key === "#") continue;
        if (row[key] === null || row[key] === undefined || row[key] === "") nullCount++;
      }
    }
  } else if (data && typeof data === "object" && data.numRows) {
    rowCount = data.numRows;
    if (data.schema) {
      for (const field of data.schema.fields) {
        fields.add(field.name);
      }
    }
  }

  if (rowCount === 0) warnings.push("数据集为空");
  if (nullCount > 0) warnings.push(`共检测到 ${nullCount} 个空值`);
  if (fields.size === 0) warnings.push("未检测到字段");

  return {
    rowCount,
    fieldCount: fields.size,
    fields: Array.from(fields),
    warnings,
    nullCount
  };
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
  async json() {
    const start = performance.now();
    try {
      const data = await (await remote_fetch(this)).json();
      const parseTime = performance.now() - start;
      const health = analyzeDataHealth(data);
      updateHealth(this, {
        name: this.name,
        size: this.size,
        lastModified: this.lastModified,
        type: "json",
        parseTime,
        ...health
      });
      return data;
    } catch (error) {
      const parseTime = performance.now() - start;
      updateHealth(this, {
        name: this.name,
        size: this.size,
        lastModified: this.lastModified,
        type: "json",
        parseTime,
        error: error.message,
        warnings: ["解析失败: " + error.message]
      });
      throw error;
    }
  }
  async stream() {
    return (await remote_fetch(this)).body;
  }
  async dsv({delimiter = ",", array = false, typed = false} = {}) {
    const start = performance.now();
    const type = delimiter === "," ? "csv" : delimiter === "\t" ? "tsv" : "dsv";
    try {
      const [text, d3] = await Promise.all([this.text(), import("npm:d3-dsv")]);
      const format = d3.dsvFormat(delimiter);
      const parse = array ? format.parseRows : format.parse;
      const data = parse(text, typed && d3.autoType);
      const parseTime = performance.now() - start;
      const health = analyzeDataHealth(data);
      updateHealth(this, {
        name: this.name,
        size: this.size,
        lastModified: this.lastModified,
        type,
        parseTime,
        ...health
      });
      return data;
    } catch (error) {
      const parseTime = performance.now() - start;
      updateHealth(this, {
        name: this.name,
        size: this.size,
        lastModified: this.lastModified,
        type,
        parseTime,
        error: error.message,
        warnings: ["解析失败: " + error.message]
      });
      throw error;
    }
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
  async arrow() {
    const start = performance.now();
    try {
      const [Arrow, response] = await Promise.all([import("npm:apache-arrow"), remote_fetch(this)]);
      const data = Arrow.tableFromIPC(response);
      const parseTime = performance.now() - start;
      const health = analyzeDataHealth(data);
      updateHealth(this, {
        name: this.name,
        size: this.size,
        lastModified: this.lastModified,
        type: "arrow",
        parseTime,
        ...health
      });
      return data;
    } catch (error) {
      const parseTime = performance.now() - start;
      updateHealth(this, {
        name: this.name,
        size: this.size,
        lastModified: this.lastModified,
        type: "arrow",
        parseTime,
        error: error.message,
        warnings: ["解析失败: " + error.message]
      });
      throw error;
    }
  }
  async arquero(options) {
    let request;
    let from;
    let sourceType;
    switch (this.mimeType) {
      case "application/json":
        request = this.text();
        from = "fromJSON";
        sourceType = "json";
        break;
      case "text/tab-separated-values":
        if (options?.delimiter === undefined) options = {...options, delimiter: "\t"};
      // fall through
      case "text/csv":
        request = this.text();
        from = "fromCSV";
        sourceType = "csv";
        break;
      default:
        if (/\.arrow$/i.test(this.name)) {
          request = this.arrow();
          from = "fromArrow";
          sourceType = "arrow";
        } else if (/\.parquet$/i.test(this.name)) {
          request = this.parquet();
          from = "fromArrow";
          sourceType = "parquet";
        } else {
          throw new Error(`unable to determine Arquero loader: ${this.name}`);
        }
        break;
    }
    const start = performance.now();
    try {
      const [aq, body] = await Promise.all([import("npm:arquero"), request]);
      const data = aq[from](body, options);
      const parseTime = performance.now() - start;
      const warnings = [];
      const fields = data.columnNames ? data.columnNames() : [];
      const rowCount = data.numRows ? data.numRows() : 0;
      if (rowCount === 0) warnings.push("数据集为空");
      updateHealth(this, {
        name: this.name,
        size: this.size,
        lastModified: this.lastModified,
        type: "arquero-" + sourceType,
        parseTime,
        rowCount,
        fieldCount: fields.length,
        fields,
        warnings
      });
      return data;
    } catch (error) {
      const parseTime = performance.now() - start;
      updateHealth(this, {
        name: this.name,
        size: this.size,
        lastModified: this.lastModified,
        type: "arquero",
        parseTime,
        error: error.message,
        warnings: ["解析失败: " + error.message]
      });
      throw error;
    }
  }
  async parquet() {
    const start = performance.now();
    try {
      const [Arrow, Parquet, buffer] = await Promise.all([import("npm:apache-arrow"), import("npm:parquet-wasm").then(async (Parquet) => (await Parquet.default(import.meta.resolve("npm:parquet-wasm/esm/parquet_wasm_bg.wasm")), Parquet)), this.arrayBuffer()]); // prettier-ignore
      const data = Arrow.tableFromIPC(Parquet.readParquet(new Uint8Array(buffer)).intoIPCStream());
      const parseTime = performance.now() - start;
      const health = analyzeDataHealth(data);
      updateHealth(this, {
        name: this.name,
        size: this.size,
        lastModified: this.lastModified,
        type: "parquet",
        parseTime,
        ...health
      });
      return data;
    } catch (error) {
      const parseTime = performance.now() - start;
      updateHealth(this, {
        name: this.name,
        size: this.size,
        lastModified: this.lastModified,
        type: "parquet",
        parseTime,
        error: error.message,
        warnings: ["解析失败: " + error.message]
      });
      throw error;
    }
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
    const start = performance.now();
    try {
      const [{Workbook}, buffer] = await Promise.all([import("observablehq:stdlib/xlsx"), this.arrayBuffer()]);
      const workbook = await Workbook.load(buffer);
      const parseTime = performance.now() - start;
      const warnings = [];
      const fields = new Set();
      let totalRows = 0;
      for (const name of workbook.sheetNames) {
        try {
          const sheet = workbook.sheet(name);
          totalRows += sheet.length;
          if (sheet.columns) {
            for (const col of sheet.columns) {
              fields.add(name + "." + col);
            }
          }
        } catch (e) {
          warnings.push(`工作表 "${name}" 解析失败: ${e.message}`);
        }
      }
      updateHealth(this, {
        name: this.name,
        size: this.size,
        lastModified: this.lastModified,
        type: "xlsx",
        parseTime,
        rowCount: totalRows,
        fieldCount: fields.size,
        fields: Array.from(fields),
        sheetNames: workbook.sheetNames,
        warnings
      });
      return workbook;
    } catch (error) {
      const parseTime = performance.now() - start;
      updateHealth(this, {
        name: this.name,
        size: this.size,
        lastModified: this.lastModified,
        type: "xlsx",
        parseTime,
        error: error.message,
        warnings: ["解析失败: " + error.message]
      });
      throw error;
    }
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
