const numberPattern = /^[+-]?\d+(\.\d+)?$/;

const thousandSeparatorPattern = /^[+-]?\d{1,3}(,\d{3})*(\.\d+)?$/;

export function parseNumber(value) {
  if (value == null || value === "") return null;
  const trimmed = String(value).trim();
  if (trimmed === "") return null;
  if (!numberPattern.test(trimmed) && !thousandSeparatorPattern.test(trimmed)) {
    return null;
  }
  const clean = trimmed.replace(/,/g, "");
  const num = Number(clean);
  return Number.isFinite(num) ? num : null;
}

function parseSingleValue(value) {
  if (value == null || value === "") return null;
  const trimmed = String(value).trim();
  if (trimmed === "") return null;
  const lower = trimmed.toLowerCase();
  if (lower === "true") return true;
  if (lower === "false") return false;
  if (lower === "null" || lower === "nan" || lower === "n/a") return null;
  const num = parseNumber(trimmed);
  if (num !== null) return num;
  if (/^-?\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})?)?$/.test(trimmed)) {
    const date = new Date(trimmed);
    if (!Number.isNaN(date)) return date;
  }
  return trimmed;
}

export function autoType(object) {
  if (Array.isArray(object)) {
    return object.map((val, i) => {
      const converted = parseSingleValue(val);
      object[i] = converted;
      return converted;
    });
  }
  for (const key in object) {
    if (Object.prototype.hasOwnProperty.call(object, key)) {
      object[key] = parseSingleValue(object[key]);
    }
  }
  return object;
}

export {parseSingleValue};

export function autoTypeRows(rows) {
  return rows.map((row) => {
    if (Array.isArray(row)) {
      return row.map(parseSingleValue);
    }
    const result = {};
    for (const key of Object.keys(row)) {
      result[key] = parseSingleValue(row[key]);
    }
    return result;
  });
}
