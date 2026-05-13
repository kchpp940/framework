import {recommendChartType, recommendVegaLiteMark, getVegaLiteEncodingType} from "./chartRecommender.js";

function escapeFieldName(fieldName) {
  return fieldName.includes(" ") || /^[0-9]/.test(fieldName) ? `"${fieldName}"` : fieldName;
}

export function generateMultiFieldPlotCode(recommendation, dataVariableName = "data") {
  const {name, xField, yField, rField, facetField, mark, bin, aggregate} = recommendation;
  const x = escapeFieldName(xField);
  const y = yField ? escapeFieldName(yField) : null;
  const r = rField ? escapeFieldName(rField) : null;
  const fy = facetField ? escapeFieldName(facetField) : null;

  switch (name) {
    case "scatter":
      return `Plot.plot({
  marks: [Plot.dot(${dataVariableName}, {x: ${x}, y: ${y}})],
  x: {grid: true},
  y: {grid: true}
})`;

    case "bubble":
      return `Plot.plot({
  marks: [Plot.dot(${dataVariableName}, {x: ${x}, y: ${y}, r: ${r}})],
  x: {grid: true},
  y: {grid: true}
})`;

    case "bar":
      return `Plot.barY(${dataVariableName}, {x: ${x}, y: ${y}}).plot({y: {grid: true}})`;

    case "line":
      return `Plot.lineY(${dataVariableName}, {x: ${x}, y: ${y}}).plot({y: {grid: true}})`;

    case "faceted":
      return `Plot.plot({
  fy: {axis: null},
  marks: [Plot.barY(${dataVariableName}, {x: ${x}, y: ${y}, fy: ${fy}})]
})`;

    case "histogram":
      return `Plot.histogram(${dataVariableName}, {x: ${x}}).plot()`;

    case "countBar":
      return `Plot.barY(${dataVariableName}, {x: ${x}}).plot({y: {grid: true}})`;

    default:
      return `Plot.plot({marks: [Plot.${mark}(${dataVariableName}, {x: ${x}${y ? `, y: ${y}` : ""}})]})`;
  }
}

export function generateMultiFieldVegaLiteCode(recommendation, dataVariableName = "data") {
  const {name, xField, yField, rField, facetField, mark, bin, aggregate} = recommendation;

  const baseEncoding = {};

  if (xField) {
    baseEncoding.x = {field: xField, type: getVegaLiteEncodingTypeForField(xField, recommendation)};
  }

  if (yField) {
    baseEncoding.y = {field: yField, type: getVegaLiteEncodingTypeForField(yField, recommendation)};
  }

  if (rField) {
    baseEncoding.size = {field: rField, type: "quantitative"};
  }

  if (facetField) {
    baseEncoding.facet = {field: facetField, type: "nominal"};
  }

  if (bin) {
    baseEncoding.x.bin = true;
  }

  if (aggregate && !yField) {
    baseEncoding.y = {aggregate: "count", type: "quantitative"};
  }

  const vegaMark = name === "scatter" || name === "bubble" ? "point" : name === "line" ? "line" : "bar";

  return JSON.stringify(
    {
      $schema: "https://vega.github.io/schema/vega-lite/v5.json",
      data: {name: dataVariableName},
      mark: vegaMark,
      encoding: baseEncoding
    },
    null,
    2
  );
}

function getVegaLiteEncodingTypeForField(fieldName, recommendation) {
  if (recommendation.name === "line" && fieldName === recommendation.xField) {
    return "temporal";
  }
  if (recommendation.name === "histogram" || recommendation.name === "bubble" || recommendation.name === "scatter") {
    return "quantitative";
  }
  return getVegaLiteEncodingType(recommendation.name.includes("countBar") ? "string" : "number");
}

export function generatePlotCode(fieldAnalysis, dataVariableName = "data") {
  if (!fieldAnalysis) {
    return "";
  }

  const {fieldName, inferredType} = fieldAnalysis;
  const escapedFieldName = fieldName.includes(" ") || /^[0-9]/.test(fieldName) ? `"${fieldName}"` : fieldName;
  const chartType = recommendChartType(inferredType);

  if (chartType === "histogram") {
    return `Plot.histogram(${dataVariableName}, {x: ${escapedFieldName}}).plot()`;
  }

  if (chartType === "bar") {
    return `Plot.barY(${dataVariableName}, {x: ${escapedFieldName}}).plot({y: {grid: true}})`;
  }

  if (chartType === "line") {
    return `Plot.lineY(${dataVariableName}, {x: ${escapedFieldName}, y: Plot.countY()}).plot()`;
  }

  if (chartType === "empty") {
    return "// Field contains only null values";
  }

  return `Plot.plot({marks: [Plot.dot(${dataVariableName}, {x: ${escapedFieldName}})]})`;
}

export function generateVegaLiteCode(fieldAnalysis, dataVariableName = "data") {
  if (!fieldAnalysis) {
    return "";
  }

  const {fieldName, inferredType} = fieldAnalysis;
  const mark = recommendVegaLiteMark(inferredType);
  const fieldType = getVegaLiteEncodingType(inferredType);

  if (mark === null) {
    return JSON.stringify(
      {
        $schema: "https://vega.github.io/schema/vega-lite/v5.json",
        note: "Field contains only null values"
      },
      null,
      2
    );
  }

  if (inferredType === "number") {
    return JSON.stringify(
      {
        $schema: "https://vega.github.io/schema/vega-lite/v5.json",
        data: {name: dataVariableName},
        mark,
        encoding: {
          x: {bin: true, field: fieldName, type: fieldType},
          y: {aggregate: "count", type: "quantitative"}
        }
      },
      null,
      2
    );
  }

  if (mark === "bar") {
    return JSON.stringify(
      {
        $schema: "https://vega.github.io/schema/vega-lite/v5.json",
        data: {name: dataVariableName},
        mark,
        encoding: {
          x: {field: fieldName, type: fieldType},
          y: {aggregate: "count", type: "quantitative"}
        }
      },
      null,
      2
    );
  }

  if (mark === "line") {
    return JSON.stringify(
      {
        $schema: "https://vega.github.io/schema/vega-lite/v5.json",
        data: {name: dataVariableName},
        mark,
        encoding: {
          x: {field: fieldName, type: fieldType},
          y: {aggregate: "count", type: "quantitative"}
        }
      },
      null,
      2
    );
  }

  return JSON.stringify(
    {
      $schema: "https://vega.github.io/schema/vega-lite/v5.json",
      data: {name: dataVariableName},
      mark,
      encoding: {
        x: {field: fieldName, type: fieldType}
      }
    },
    null,
    2
  );
}
