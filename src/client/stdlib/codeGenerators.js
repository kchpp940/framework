import {recommendPlotType, recommendVegaLiteEncoding} from "./fieldRecommendationEngine.js";

export function generatePlotCode(fieldAnalysis, dataVariableName = "data") {
  if (!fieldAnalysis) {
    return "";
  }

  const {fieldName} = fieldAnalysis;
  const escapedFieldName = fieldName.includes(" ") || /^[0-9]/.test(fieldName) ? `"${fieldName}"` : fieldName;
  const plotType = recommendPlotType(fieldAnalysis);

  switch (plotType) {
    case "histogram":
      return `Plot.histogram(${dataVariableName}, {x: ${escapedFieldName}}).plot()`;
    case "bar":
      return `Plot.barY(${dataVariableName}, {x: ${escapedFieldName}}).plot({y: {grid: true}})`;
    case "line":
      return `Plot.lineY(${dataVariableName}, {x: ${escapedFieldName}, y: Plot.countY()}).plot()`;
    case "none":
      return "// Field contains only null values";
    case "point":
    default:
      return `Plot.plot({marks: [Plot.dot(${dataVariableName}, {x: ${escapedFieldName}})]})`;
  }
}

export function generateVegaLiteCode(fieldAnalysis, dataVariableName = "data") {
  if (!fieldAnalysis) {
    return "";
  }

  const {fieldName, inferredType} = fieldAnalysis;
  const {fieldType, mark} = recommendVegaLiteEncoding(fieldAnalysis);

  if (inferredType === "empty") {
    return JSON.stringify(
      {
        $schema: "https://vega.github.io/schema/vega-lite/v5.json",
        note: "Field contains only null values"
      },
      null,
      2
    );
  }

  const baseSpec = {
    $schema: "https://vega.github.io/schema/vega-lite/v5.json",
    data: {name: dataVariableName},
    mark,
    encoding: {
      x: {field: fieldName, type: fieldType}
    }
  };

  if (mark === "bar") {
    baseSpec.encoding.y = {aggregate: "count", type: "quantitative"};
    if (inferredType === "number") {
      baseSpec.encoding.x.bin = true;
    }
  } else if (mark === "line") {
    baseSpec.encoding.y = {aggregate: "count", type: "quantitative"};
  }

  return JSON.stringify(baseSpec, null, 2);
}

export function formatValue(value) {
  if (value === null || value === undefined) {
    return "(null)";
  }
  if (typeof value === "number") {
    if (isNaN(value)) {
      return "NaN";
    }
    if (!isFinite(value)) {
      return value > 0 ? "Infinity" : "-Infinity";
    }
    if (Number.isInteger(value)) {
      return value.toString();
    }
    if (Math.abs(value) < 0.001 || Math.abs(value) >= 1000000) {
      return value.toExponential(3);
    }
    return value.toFixed(3);
  }
  if (typeof value === "string") {
    if (value.length > 50) {
      return `"${value.slice(0, 47)}..."`;
    }
    return `"${value}"`;
  }
  if (value instanceof Date) {
    if (isNaN(value.getTime())) {
      return "Invalid Date";
    }
    return value.toISOString();
  }
  if (typeof value === "boolean") {
    return value ? "true" : "false";
  }
  if (Array.isArray(value)) {
    return `[${value.length} items]`;
  }
  if (typeof value === "object") {
    return `{${Object.keys(value).length} keys}`;
  }
  return String(value);
}

export function formatPercentage(value) {
  if (value === null || value === undefined || isNaN(value)) {
    return "0.0%";
  }
  return (value * 100).toFixed(1) + "%";
}
