const files = new Map();

const LAZY_THRESHOLD_ARRAY = 500;
const LAZY_THRESHOLD_OBJECT_KEYS = 500;
const LAZY_THRESHOLD_STRING = 10000;
const PREVIEW_LIMIT_DEFAULT = 100;
const JSON_SCAN_CHARS = 100000;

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

function countKeys(obj, max = 10000) {
  let count = 0;
  for (const key in obj) {
    count++;
    if (count > max) {
      void key;
      break;
    }
    void key;
  }
  return count;
}

export function summarizeData(data) {
  if (data === null) return {type: "null", size: 0};
  if (data === undefined) return {type: "undefined", size: 0};
  if (Array.isArray(data)) return {type: "array", length: data.length};
  if (typeof data === "object") {
    const keyCount = countKeys(data);
    return {type: "object", keys: keyCount};
  }
  if (typeof data === "string") return {type: "string", length: data.length};
  return {type: typeof data, value: String(data)};
}

function isLazyCandidate(data) {
  if (data === null || data === undefined) return false;
  if (Array.isArray(data)) {
    return data.length > LAZY_THRESHOLD_ARRAY;
  }
  if (typeof data === "object") {
    try {
      const keys = Object.keys(data);
      return keys.length > LAZY_THRESHOLD_OBJECT_KEYS;
    } catch {
      return false;
    }
  }
  if (typeof data === "string") {
    return data.length > LAZY_THRESHOLD_STRING;
  }
  return false;
}

function createPreviewFromData(data, limit = PREVIEW_LIMIT_DEFAULT) {
  const isArray = Array.isArray(data);
  let totalCount;
  let preview;
  let isTruncated = false;

  if (isArray) {
    totalCount = data.length;
    if (totalCount > limit) {
      preview = data.slice(0, limit);
      isTruncated = true;
    } else {
      preview = data;
    }
  } else if (data && typeof data === "object") {
    const keys = Object.keys(data);
    totalCount = keys.length;
    if (totalCount > limit) {
      preview = {};
      for (let i = 0; i < limit; i++) {
        preview[keys[i]] = data[keys[i]];
      }
      isTruncated = true;
    } else {
      preview = data;
    }
  } else {
    return {preview: data, isTruncated: false, totalCount: 1, isArray: false};
  }

  return {preview, isTruncated, totalCount, isArray};
}

export function wrapAsLazyIfNeeded(data, loader) {
  if (!isLazyCandidate(data)) {
    return data;
  }

  const previewInfo = createPreviewFromData(data);
  const summary = {
    type: previewInfo.isArray ? "array" : "object",
    totalCount: previewInfo.totalCount,
    isTruncated: previewInfo.isTruncated
  };

  const lazyData = new LazyData({
    loader: loader || (() => Promise.resolve(data)),
    previewData: previewInfo.preview,
    summary,
    isArray: previewInfo.isArray,
    totalCount: previewInfo.totalCount
  });

  return lazyData;
}

function scanJsonTopLevel(text, maxChars = JSON_SCAN_CHARS) {
  const trimmed = text.trimStart();
  const isArray = trimmed.startsWith("[");
  const isObject = trimmed.startsWith("{");

  if (!isArray && !isObject) {
    return {isArray: false, isObject: false, itemCount: 0, needsFullParse: true, isLarge: false};
  }

  let depth = 0;
  let inString = false;
  let escaped = false;
  let itemCount = 0;
  let topLevelStarted = false;
  let totalChars = 0;

  for (let i = 0; i < text.length; i++) {
    totalChars++;
    const char = text[i];

    if (totalChars > maxChars && depth === 0 && topLevelStarted) {
      break;
    }

    if (escaped) {
      escaped = false;
      continue;
    }

    if (inString) {
      if (char === "\\") escaped = true;
      else if (char === '"') inString = false;
      continue;
    }

    if (char === '"') {
      inString = true;
      continue;
    }

    if (char === "[" || char === "{") {
      depth++;
      if (depth === 1) topLevelStarted = true;
    } else if (char === "]" || char === "}") {
      depth--;
      if (depth === 0 && topLevelStarted) {
        return {
          isArray,
          isObject,
          itemCount,
          needsFullParse: false,
          isLarge: itemCount > LAZY_THRESHOLD_ARRAY
        };
      }
    } else if (char === "," && depth === 1) {
      itemCount++;
    }
  }

  return {
    isArray,
    isObject,
    itemCount,
    needsFullParse: depth > 0,
    isLarge: itemCount > LAZY_THRESHOLD_ARRAY / 2 || totalChars >= maxChars
  };
}

function extractPreviewJson(text, scanResult, limit = PREVIEW_LIMIT_DEFAULT) {
  if (!scanResult.isArray && !scanResult.isObject) {
    return {previewText: text, itemCount: 0};
  }

  const startChar = scanResult.isArray ? "[" : "{";
  const endChar = scanResult.isArray ? "]" : "}";

  let depth = 0;
  let inString = false;
  let escaped = false;
  let itemCount = 0;
  let truncateAt = -1;
  let startIndex = text.indexOf(startChar);

  for (let i = startIndex; i < text.length; i++) {
    const char = text[i];

    if (escaped) {
      escaped = false;
      continue;
    }

    if (inString) {
      if (char === "\\") escaped = true;
      else if (char === '"') inString = false;
      continue;
    }

    if (char === '"') {
      inString = true;
      continue;
    }

    if (char === "[" || char === "{") {
      depth++;
    } else if (char === "]" || char === "}") {
      depth--;
      if (depth === 0) {
        if (itemCount <= limit) {
          return {previewText: text.slice(startIndex, i + 1), itemCount, isComplete: true};
        }
        break;
      }
    } else if (char === "," && depth === 1) {
      itemCount++;
      if (itemCount >= limit) {
        truncateAt = i;
        break;
      }
    }
  }

  if (truncateAt > 0) {
    return {
      previewText: text.slice(startIndex, truncateAt) + endChar,
      itemCount: limit,
      isComplete: false
    };
  }

  return {
    previewText: text.slice(startIndex, text.lastIndexOf(endChar) + 1),
    itemCount,
    isComplete: true
  };
}

function parseJsonWithPreview(text, limit = PREVIEW_LIMIT_DEFAULT) {
  const scanResult = scanJsonTopLevel(text);

  if (!scanResult.isArray && !scanResult.isObject) {
    return {data: JSON.parse(text), isLazy: false, needsText: false};
  }

  if (!scanResult.isLarge && scanResult.itemCount <= LAZY_THRESHOLD_ARRAY) {
    try {
      const data = JSON.parse(text);
      if (!isLazyCandidate(data)) {
        return {data, isLazy: false, needsText: false};
      }
    } catch (error) {
      void error;
    }
  }

  const {previewText, itemCount, isComplete} = extractPreviewJson(text, scanResult, limit);

  let previewData;
  try {
    previewData = JSON.parse(previewText);
  } catch {
    return {data: JSON.parse(text), isLazy: false, needsText: false};
  }

  if (isComplete && !isLazyCandidate(previewData)) {
    return {data: previewData, isLazy: false, needsText: false};
  }

  const summary = {
    type: scanResult.isArray ? "array" : "object",
    totalCount: scanResult.itemCount || (scanResult.isLarge ? "1000+" : itemCount),
    isTruncated: !isComplete
  };

  return {
    previewData,
    summary,
    isArray: scanResult.isArray,
    totalCount: summary.totalCount,
    originalText: text,
    isLazy: true
  };
}

class LazyData {
  constructor(options) {
    const {loader, previewData, summary, isArray, totalCount, fileName, fileSize} = options;
    this._loader = loader;
    this._data = null;
    this._loaded = false;
    this._loading = null;
    this._isLazy = true;
    this._isArray = isArray;
    this._totalCount = totalCount;
    this._preview = previewData;
    this._summary = summary;
    this._fileName = fileName;
    this._fileSize = fileSize;
    this._requiresConfirmation = true;
  }

  get isLazy() {
    return this._isLazy && !this._loaded;
  }

  get isLoaded() {
    return this._loaded;
  }

  get preview() {
    return this._preview;
  }

  get summary() {
    if (this._summary) return this._summary;
    if (this._loaded) {
      return summarizeData(this._data);
    }
    return {type: this._isArray ? "array" : "object", loading: true};
  }

  get fileName() {
    return this._fileName;
  }

  get fileSize() {
    return this._fileSize;
  }

  get requiresConfirmation() {
    return this._requiresConfirmation;
  }

  async load() {
    if (this._loaded) return this._data;
    if (this._loading) return this._loading;

    this._loading = (async () => {
      try {
        if (this._loader) {
          this._data = await this._loader();
        } else {
          throw new Error("No loader available");
        }

        this._loaded = true;

        if (!this._summary && this._data) {
          this._summary = summarizeData(this._data);
          this._isArray = Array.isArray(this._data);
          this._totalCount = this._isArray ? this._data.length : countKeys(this._data);
        }

        return this._data;
      } finally {
        this._loading = null;
      }
    })();

    return this._loading;
  }

  toJSON() {
    if (this._loaded) return this._data;
    return {
      _lazyData: true,
      summary: this.summary,
      preview: this._preview,
      fileName: this._fileName,
      fileSize: this._fileSize
    };
  }

  valueOf() {
    if (this._loaded) return this._data;
    return this;
  }

  [Symbol.iterator]() {
    if (this._loaded) {
      return this._data[Symbol.iterator]();
    }
    return (this._preview || [])[Symbol.iterator]();
  }
}

export function isLazyData(value) {
  return value instanceof LazyData;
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
  async json(options = {}) {
    const {full = false, previewLimit = PREVIEW_LIMIT_DEFAULT} = options;
    const response = await remote_fetch(this);
    const text = await response.text();

    if (full) {
      return JSON.parse(text);
    }

    const result = parseJsonWithPreview(text, previewLimit);

    if (!result.isLazy) {
      return result.data;
    }

    const lazyData = new LazyData({
      loader: () => Promise.resolve(JSON.parse(text)),
      previewData: result.previewData,
      summary: result.summary,
      isArray: result.isArray,
      totalCount: result.totalCount,
      fileName: this.name,
      fileSize: this.size
    });

    return lazyData;
  }
  async stream() {
    return (await remote_fetch(this)).body;
  }
  async dsv({delimiter = ",", array = false, typed = false, full = false, previewLimit = PREVIEW_LIMIT_DEFAULT} = {}) {
    const [text, d3] = await Promise.all([this.text(), import("npm:d3-dsv")]);
    const format = d3.dsvFormat(delimiter);
    const parse = array ? format.parseRows : format.parse;

    if (full) {
      return parse(text, typed && d3.autoType);
    }

    const lines = text.split(/\r?\n/);
    const totalLines = lines.filter((l) => l.trim()).length - 1;

    if (totalLines <= LAZY_THRESHOLD_ARRAY) {
      return parse(text, typed && d3.autoType);
    }

    const headerLine = lines[0];
    const previewLines = [headerLine];
    for (let i = 1; i < lines.length && previewLines.length <= previewLimit; i++) {
      if (lines[i].trim()) previewLines.push(lines[i]);
    }
    const previewText = previewLines.join("\n");
    const previewData = parse(previewText, typed && d3.autoType);

    const lazyData = new LazyData({
      loader: () => Promise.resolve(parse(text, typed && d3.autoType)),
      previewData,
      summary: {
        type: "dsv",
        totalRows: totalLines,
        previewedRows: previewData.length,
        isTruncated: totalLines > previewLimit
      },
      isArray: true,
      totalCount: totalLines,
      fileName: this.name,
      fileSize: this.size
    });

    lazyData._dsvInfo = {
      type: "dsv",
      delimiter,
      totalRows: totalLines,
      previewedRows: previewData.length,
      columns: array ? [] : previewData.columns
    };

    return lazyData;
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
    const [Arrow, response] = await Promise.all([import("npm:apache-arrow"), remote_fetch(this)]);
    return Arrow.tableFromIPC(response);
  }
  async arquero(options) {
    let request;
    let from;
    switch (this.mimeType) {
      case "application/json":
        request = this.text();
        from = "fromJSON";
        break;
      case "text/tab-separated-values":
        if (options?.delimiter === undefined) options = {...options, delimiter: "\t"};
      // fall through
      case "text/csv":
        request = this.text();
        from = "fromCSV";
        break;
      default:
        if (/\.arrow$/i.test(this.name)) {
          request = this.arrow();
          from = "fromArrow";
        } else if (/\.parquet$/i.test(this.name)) {
          request = this.parquet();
          from = "fromArrow";
        } else {
          throw new Error(`unable to determine Arquero loader: ${this.name}`);
        }
        break;
    }
    const [aq, body] = await Promise.all([import("npm:arquero"), request]);
    return aq[from](body, options);
  }
  async parquet() {
    const [Arrow, Parquet, buffer] = await Promise.all([import("npm:apache-arrow"), import("npm:parquet-wasm").then(async (Parquet) => (await Parquet.default(import.meta.resolve("npm:parquet-wasm/esm/parquet_wasm_bg.wasm")), Parquet)), this.arrayBuffer()]); // prettier-ignore
    return Arrow.tableFromIPC(Parquet.readParquet(new Uint8Array(buffer)).intoIPCStream());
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

Object.defineProperty(FileAttachmentImpl, "name", {value: "FileAttachment"});
FileAttachment.prototype = FileAttachmentImpl.prototype;

export {LazyData};
