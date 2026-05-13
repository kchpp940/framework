import {analyzeField} from "./fieldAnalyzer.js";

export function analyzeDataset(data) {
  if (!data || !Array.isArray(data) || data.length === 0) {
    return null;
  }

  const fields = getFieldNames(data);
  const fieldAnalysis = new Map();

  for (const fieldName of fields) {
    const analysis = analyzeField(data, fieldName);
    if (analysis) {
      fieldAnalysis.set(fieldName, analysis);
    }
  }

  const numericFields = [];
  const categoricalFields = [];
  const dateFields = [];
  const objectFields = [];

  for (const [fieldName, analysis] of fieldAnalysis.entries()) {
    if (analysis.inferredType === "number") {
      numericFields.push(fieldName);
    } else if (analysis.inferredType === "date") {
      dateFields.push(fieldName);
    } else if (analysis.inferredType === "object") {
      objectFields.push(fieldName);
    } else {
      categoricalFields.push(fieldName);
    }
  }

  return {
    totalRows: data.length,
    totalFields: fields.length,
    fields,
    fieldAnalysis,
    numericFields,
    categoricalFields,
    dateFields,
    objectFields
  };
}

function getFieldNames(data) {
  if (!data || data.length === 0) {
    return [];
  }

  if (data.columns) {
    return [...data.columns];
  }

  const keys = new Set();
  for (const row of data) {
    if (row && typeof row === "object") {
      for (const key of Object.keys(row)) {
        keys.add(key);
      }
    }
  }
  return Array.from(keys);
}
