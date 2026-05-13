export function analyzeDataset(data) {
  if (!data || !Array.isArray(data) || data.length === 0) {
    return null;
  }

  const fields = getFields(data);
  const fieldAnalyses = [];

  for (const fieldName of fields) {
    const analysis = analyzeField(data, fieldName);
    if (analysis) {
      fieldAnalyses.push(analysis);
    }
  }

  return {
    totalRows: data.length,
    totalFields: fields.length,
    fields,
    fieldAnalyses
  };
}

function getFields(data) {
  if (!data || !Array.isArray(data) || data.length === 0) {
    return [];
  }

  if (data.columns) {
    return data.columns;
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

export function analyzeField(data, fieldName) {
  if (!data || !Array.isArray(data) || data.length === 0) {
    return null;
  }

  if (!fieldName || typeof fieldName !== "string") {
    return null;
  }

  const total = data.length;
  const nonNullValues = [];
  const nullIndices = [];

  for (let i = 0; i < data.length; i++) {
    const row = data[i];
    const value = row && typeof row === "object" ? row[fieldName] : undefined;

    if (value === null || value === undefined || (typeof value === "number" && isNaN(value))) {
      nullIndices.push(i);
    } else {
      nonNullValues.push(value);
    }
  }

  const nullCount = nullIndices.length;
  const missingRate = total > 0 ? nullCount / total : 0;

  const inferredType = inferType(nonNullValues);
  const uniqueCount = computeUniqueCount(nonNullValues);
  const topValues = computeTopValues(nonNullValues, 10);
  const statistics = computeStatistics(nonNullValues, inferredType);

  return {
    fieldName,
    total,
    nullCount,
    missingRate,
    inferredType,
    uniqueCount,
    topValues,
    statistics
  };
}

function isDate(value) {
  return (
    value instanceof Date ||
    Object.prototype.toString.call(value) === "[object Date]"
  );
}

function normalizeForUnique(value) {
  if (value === null || value === undefined) {
    return null;
  }
  if (isDate(value)) {
    return value.getTime();
  }
  if (typeof value === "number" && isNaN(value)) {
    return NaN;
  }
  return value;
}

function inferType(values) {
  if (!values || values.length === 0) {
    return "empty";
  }

  let hasNumber = false;
  let hasDate = false;
  let hasString = false;
  let hasBoolean = false;
  let hasObject = false;

  for (const value of values) {
    if (value === null || value === undefined || (typeof value === "number" && isNaN(value))) {
      continue;
    }

    if (isDate(value)) {
      hasDate = true;
    } else if (typeof value === "number" && isFinite(value)) {
      hasNumber = true;
    } else if (typeof value === "boolean") {
      hasBoolean = true;
    } else if (typeof value === "string") {
      hasString = true;
    } else if (Array.isArray(value)) {
      hasObject = true;
    } else if (typeof value === "object") {
      hasObject = true;
    } else {
      hasString = true;
    }
  }

  if (hasObject) {
    return "object";
  }

  if (hasDate && !hasNumber && !hasString && !hasBoolean) {
    return "date";
  }
  if (hasNumber && !hasString && !hasBoolean) {
    return "number";
  }
  if (hasBoolean && !hasNumber && !hasString && !hasDate) {
    return "boolean";
  }
  if (hasString || (hasNumber && hasString)) {
    return "string";
  }

  return "unknown";
}

function computeUniqueCount(values) {
  if (!values || values.length === 0) {
    return 0;
  }

  const uniqueSet = new Set();
  for (const value of values) {
    uniqueSet.add(normalizeForUnique(value));
  }
  return uniqueSet.size;
}

function computeTopValues(values, limit = 10) {
  if (!values || values.length === 0) {
    return [];
  }

  const counts = new Map();
  const valueMap = new Map();

  for (const value of values) {
    const key = normalizeForUnique(value);
    const count = counts.get(key) || 0;
    counts.set(key, count + 1);
    if (!valueMap.has(key)) {
      valueMap.set(key, value);
    }
  }

  const sorted = Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit);

  return sorted.map(([key, count]) => ({
    value: valueMap.get(key),
    count,
    percentage: count / values.length
  }));
}

function computeStatistics(values, type) {
  if (!values || values.length === 0) {
    return {};
  }

  if (type === "number") {
    const numericValues = values.filter((v) => typeof v === "number" && isFinite(v)).sort((a, b) => a - b);

    if (numericValues.length === 0) {
      return {};
    }

    const min = numericValues[0];
    const max = numericValues[numericValues.length - 1];
    const sum = numericValues.reduce((a, b) => a + b, 0);
    const mean = sum / numericValues.length;

    const squaredDifferences = numericValues.reduce((acc, val) => acc + (val - mean) ** 2, 0);
    const variance = squaredDifferences / numericValues.length;
    const stdDev = Math.sqrt(variance);

    const mid = Math.floor(numericValues.length / 2);
    const median =
      numericValues.length % 2 === 1 ? numericValues[mid] : (numericValues[mid - 1] + numericValues[mid]) / 2;

    return {
      min,
      max,
      mean,
      median,
      stdDev,
      sum,
      range: max - min
    };
  }

  if (type === "date") {
    const dateValues = values
      .filter((v) => v instanceof Date && !isNaN(v.getTime()))
      .sort((a, b) => a.getTime() - b.getTime());

    if (dateValues.length === 0) {
      return {};
    }

    const min = dateValues[0];
    const max = dateValues[dateValues.length - 1];

    return {
      min,
      max,
      range: max.getTime() - min.getTime()
    };
  }

  if (type === "string" || type === "boolean" || type === "object") {
    const lengths = values
      .map((v) => {
        if (v === null || v === undefined) return 0;
        if (typeof v === "string") return v.length;
        if (typeof v === "boolean") return 1;
        return String(v).length;
      })
      .sort((a, b) => a - b);

    if (lengths.length === 0) {
      return {};
    }

    return {
      minLength: lengths[0],
      maxLength: lengths[lengths.length - 1],
      avgLength: lengths.reduce((a, b) => a + b, 0) / lengths.length
    };
  }

  return {};
}

export function generatePlotCode(fieldAnalysis, dataVariableName = "data") {
  if (!fieldAnalysis) {
    return "";
  }

  const {fieldName, inferredType} = fieldAnalysis;
  const escapedFieldName = fieldName.includes(" ") || /^[0-9]/.test(fieldName) ? `"${fieldName}"` : fieldName;

  if (inferredType === "number") {
    return `Plot.histogram(${dataVariableName}, {x: ${escapedFieldName}}).plot()`;
  }

  if (inferredType === "string" || inferredType === "boolean") {
    return `Plot.barY(${dataVariableName}, {x: ${escapedFieldName}}).plot({y: {grid: true}})`;
  }

  if (inferredType === "date") {
    return `Plot.lineY(${dataVariableName}, {x: ${escapedFieldName}, y: Plot.countY()}).plot()`;
  }

  if (inferredType === "empty") {
    return "// Field contains only null values";
  }

  return `Plot.plot({marks: [Plot.dot(${dataVariableName}, {x: ${escapedFieldName}})]})`;
}

export function generateVegaLiteCode(fieldAnalysis, dataVariableName = "data") {
  if (!fieldAnalysis) {
    return "";
  }

  const {fieldName, inferredType} = fieldAnalysis;

  const getFieldType = () => {
    switch (inferredType) {
      case "number":
        return "quantitative";
      case "date":
        return "temporal";
      case "boolean":
      case "string":
        return "nominal";
      case "object":
        return "nominal";
      default:
        return "nominal";
    }
  };

  const fieldType = getFieldType();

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

  if (inferredType === "number") {
    return JSON.stringify(
      {
        $schema: "https://vega.github.io/schema/vega-lite/v5.json",
        data: {name: dataVariableName},
        mark: "bar",
        encoding: {
          x: {bin: true, field: fieldName, type: fieldType},
          y: {aggregate: "count", type: "quantitative"}
        }
      },
      null,
      2
    );
  }

  if (inferredType === "string" || inferredType === "boolean") {
    return JSON.stringify(
      {
        $schema: "https://vega.github.io/schema/vega-lite/v5.json",
        data: {name: dataVariableName},
        mark: "bar",
        encoding: {
          x: {field: fieldName, type: fieldType},
          y: {aggregate: "count", type: "quantitative"}
        }
      },
      null,
      2
    );
  }

  if (inferredType === "date") {
    return JSON.stringify(
      {
        $schema: "https://vega.github.io/schema/vega-lite/v5.json",
        data: {name: dataVariableName},
        mark: "line",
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
      mark: "point",
      encoding: {
        x: {field: fieldName, type: fieldType}
      }
    },
    null,
    2
  );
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

function escapeFieldName(fieldName) {
  return `"${fieldName}"`;
}

export function recommendCharts(datasetAnalysis, dataVariableName = "data") {
  if (!datasetAnalysis) {
    return [];
  }

  const {fieldAnalyses} = datasetAnalysis;
  const numericFields = fieldAnalyses.filter((f) => f.inferredType === "number");
  const categoricalFields = fieldAnalyses.filter((f) => f.inferredType === "string" || f.inferredType === "boolean");
  const dateFields = fieldAnalyses.filter((f) => f.inferredType === "date");
  const recommendations = [];

  if (numericFields.length >= 2) {
    const xField = numericFields[0];
    const yField = numericFields[1];
    recommendations.push({
      type: "scatter",
      name: "Scatter Plot",
      description: `Compare ${xField.fieldName} vs ${yField.fieldName}`,
      xField: xField.fieldName,
      yField: yField.fieldName,
      plotCode: generateScatterPlotCode(xField.fieldName, yField.fieldName, dataVariableName),
      vegaLiteCode: generateVegaLiteScatterPlotCode(xField.fieldName, yField.fieldName, dataVariableName)
    });
  }

  if (categoricalFields.length >= 1 && numericFields.length >= 1) {
    const catField = categoricalFields[0];
    const numField = numericFields[0];
    recommendations.push({
      type: "bar",
      name: "Bar Chart",
      description: `${numField.fieldName} by ${catField.fieldName}`,
      xField: catField.fieldName,
      yField: numField.fieldName,
      plotCode: generateBarChartCode(catField.fieldName, numField.fieldName, dataVariableName),
      vegaLiteCode: generateVegaLiteBarChartCode(catField.fieldName, numField.fieldName, dataVariableName)
    });
  }

  if (dateFields.length >= 1 && numericFields.length >= 1) {
    const dateField = dateFields[0];
    const numField = numericFields[0];
    recommendations.push({
      type: "line",
      name: "Line Chart",
      description: `${numField.fieldName} over ${dateField.fieldName}`,
      xField: dateField.fieldName,
      yField: numField.fieldName,
      plotCode: generateLineChartCode(dateField.fieldName, numField.fieldName, dataVariableName),
      vegaLiteCode: generateVegaLiteLineChartCode(dateField.fieldName, numField.fieldName, dataVariableName)
    });
  }

  if (categoricalFields.length >= 1) {
    const catField = categoricalFields[0];
    recommendations.push({
      type: "count",
      name: "Count Bar Chart",
      description: `Count of records by ${catField.fieldName}`,
      xField: catField.fieldName,
      plotCode: generateCountBarChartCode(catField.fieldName, dataVariableName),
      vegaLiteCode: generateVegaLiteCountBarChartCode(catField.fieldName, dataVariableName)
    });
  }

  if (numericFields.length >= 1) {
    const numField = numericFields[0];
    recommendations.push({
      type: "histogram",
      name: "Histogram",
      description: `Distribution of ${numField.fieldName}`,
      xField: numField.fieldName,
      plotCode: generateHistogramCode(numField.fieldName, dataVariableName),
      vegaLiteCode: generateVegaLiteHistogramCode(numField.fieldName, dataVariableName)
    });
  }

  if (numericFields.length >= 3) {
    const xField = numericFields[0];
    const yField = numericFields[1];
    const sizeField = numericFields[2];
    recommendations.push({
      type: "bubble",
      name: "Bubble Chart",
      description: `${xField.fieldName} vs ${yField.fieldName} sized by ${sizeField.fieldName}`,
      xField: xField.fieldName,
      yField: yField.fieldName,
      sizeField: sizeField.fieldName,
      plotCode: generateBubbleChartCode(xField.fieldName, yField.fieldName, sizeField.fieldName, dataVariableName),
      vegaLiteCode: generateVegaLiteBubbleChartCode(
        xField.fieldName,
        yField.fieldName,
        sizeField.fieldName,
        dataVariableName
      )
    });
  }

  if (categoricalFields.length >= 2 && numericFields.length >= 1) {
    const catField1 = categoricalFields[0];
    const catField2 = categoricalFields[1];
    const numField = numericFields[0];
    recommendations.push({
      type: "facet",
      name: "Faceted Chart",
      description: `${numField.fieldName} by ${catField1.fieldName}, faceted by ${catField2.fieldName}`,
      xField: catField1.fieldName,
      yField: numField.fieldName,
      facetField: catField2.fieldName,
      plotCode: generateFacetedChartCode(
        catField1.fieldName,
        numField.fieldName,
        catField2.fieldName,
        dataVariableName
      ),
      vegaLiteCode: generateVegaLiteFacetedChartCode(
        catField1.fieldName,
        numField.fieldName,
        catField2.fieldName,
        dataVariableName
      )
    });
  }

  recommendations.push({
    type: "summary",
    name: "Summary Table",
    description: "Key statistics for all fields",
    plotCode: generateSummaryTableCode(fieldAnalyses, dataVariableName),
    vegaLiteCode: generateVegaLiteSummaryTableCode(fieldAnalyses, dataVariableName)
  });

  return recommendations;
}

function generateScatterPlotCode(xField, yField, dataVariableName) {
  const x = escapeFieldName(xField);
  const y = escapeFieldName(yField);
  return `Plot.plot({
  marks: [
    Plot.dot(${dataVariableName}, {x: ${x}, y: ${y}}),
    Plot.linearRegressionY(${dataVariableName}, {x: ${x}, y: ${y}, stroke: "red"})
  ],
  x: {grid: true},
  y: {grid: true}
})`;
}

function generateVegaLiteScatterPlotCode(xField, yField, dataVariableName) {
  return JSON.stringify(
    {
      $schema: "https://vega.github.io/schema/vega-lite/v5.json",
      data: {name: dataVariableName},
      mark: "point",
      encoding: {
        x: {field: xField, type: "quantitative"},
        y: {field: yField, type: "quantitative"}
      }
    },
    null,
    2
  );
}

function generateBarChartCode(xField, yField, dataVariableName) {
  const x = escapeFieldName(xField);
  const y = escapeFieldName(yField);
  return `Plot.plot({
  marks: [Plot.barY(${dataVariableName}, {x: ${x}, y: ${y}})],
  x: {label: ${x}},
  y: {grid: true, label: ${y}}
})`;
}

function generateVegaLiteBarChartCode(xField, yField, dataVariableName) {
  return JSON.stringify(
    {
      $schema: "https://vega.github.io/schema/vega-lite/v5.json",
      data: {name: dataVariableName},
      mark: "bar",
      encoding: {
        x: {field: xField, type: "nominal"},
        y: {field: yField, type: "quantitative", aggregate: "mean"}
      }
    },
    null,
    2
  );
}

function generateLineChartCode(xField, yField, dataVariableName) {
  const x = escapeFieldName(xField);
  const y = escapeFieldName(yField);
  return `Plot.plot({
  marks: [
    Plot.lineY(${dataVariableName}, {x: ${x}, y: ${y}}),
    Plot.dot(${dataVariableName}, {x: ${x}, y: ${y}})
  ],
  x: {grid: true},
  y: {grid: true}
})`;
}

function generateVegaLiteLineChartCode(xField, yField, dataVariableName) {
  return JSON.stringify(
    {
      $schema: "https://vega.github.io/schema/vega-lite/v5.json",
      data: {name: dataVariableName},
      mark: {type: "line", point: true},
      encoding: {
        x: {field: xField, type: "temporal"},
        y: {field: yField, type: "quantitative"}
      }
    },
    null,
    2
  );
}

function generateCountBarChartCode(xField, dataVariableName) {
  const x = escapeFieldName(xField);
  return `Plot.plot({
  marks: [Plot.barY(${dataVariableName}, {x: ${x}, y: Plot.countY()})],
  y: {grid: true, label: "Count"}
})`;
}

function generateVegaLiteCountBarChartCode(xField, dataVariableName) {
  return JSON.stringify(
    {
      $schema: "https://vega.github.io/schema/vega-lite/v5.json",
      data: {name: dataVariableName},
      mark: "bar",
      encoding: {
        x: {field: xField, type: "nominal"},
        y: {aggregate: "count", type: "quantitative"}
      }
    },
    null,
    2
  );
}

function generateHistogramCode(xField, dataVariableName) {
  const x = escapeFieldName(xField);
  return `Plot.plot({
  marks: [Plot.rectY(${dataVariableName}, Plot.binX({y: "count"}, {x: ${x}}))],
  y: {grid: true}
})`;
}

function generateVegaLiteHistogramCode(xField, dataVariableName) {
  return JSON.stringify(
    {
      $schema: "https://vega.github.io/schema/vega-lite/v5.json",
      data: {name: dataVariableName},
      mark: "bar",
      encoding: {
        x: {bin: true, field: xField, type: "quantitative"},
        y: {aggregate: "count", type: "quantitative"}
      }
    },
    null,
    2
  );
}

function generateBubbleChartCode(xField, yField, sizeField, dataVariableName) {
  const x = escapeFieldName(xField);
  const y = escapeFieldName(yField);
  const size = escapeFieldName(sizeField);
  return `Plot.plot({
  marks: [Plot.dot(${dataVariableName}, {x: ${x}, y: ${y}, r: ${size}})],
  x: {grid: true},
  y: {grid: true}
})`;
}

function generateVegaLiteBubbleChartCode(xField, yField, sizeField, dataVariableName) {
  return JSON.stringify(
    {
      $schema: "https://vega.github.io/schema/vega-lite/v5.json",
      data: {name: dataVariableName},
      mark: "point",
      encoding: {
        x: {field: xField, type: "quantitative"},
        y: {field: yField, type: "quantitative"},
        size: {field: sizeField, type: "quantitative"}
      }
    },
    null,
    2
  );
}

function generateFacetedChartCode(xField, yField, facetField, dataVariableName) {
  const x = escapeFieldName(xField);
  const y = escapeFieldName(yField);
  const facet = escapeFieldName(facetField);
  return `Plot.plot({
  marks: [Plot.barY(${dataVariableName}, {x: ${x}, y: ${y}, fy: ${facet}})],
  y: {grid: true}
})`;
}

function generateVegaLiteFacetedChartCode(xField, yField, facetField, dataVariableName) {
  return JSON.stringify(
    {
      $schema: "https://vega.github.io/schema/vega-lite/v5.json",
      data: {name: dataVariableName},
      facet: {row: {field: facetField, type: "nominal"}},
      spec: {
        mark: "bar",
        encoding: {
          x: {field: xField, type: "nominal"},
          y: {field: yField, type: "quantitative", aggregate: "mean"}
        }
      }
    },
    null,
    2
  );
}

function generateSummaryTableCode(fieldAnalyses, dataVariableName) {
  const fields = fieldAnalyses
    .filter((f) => f.inferredType !== "empty")
    .slice(0, 10)
    .map((f) => f.fieldName);
  const fieldsStr = fields.map((f) => escapeFieldName(f)).join(", ");
  return `Inputs.table(${dataVariableName}.slice(0, 10), {
  columns: [${fieldsStr}]
})`;
}

function generateVegaLiteSummaryTableCode(fieldAnalyses, dataVariableName) {
  const numericFields = fieldAnalyses
    .filter((f) => f.inferredType === "number")
    .slice(0, 5)
    .map((f) => f.fieldName);

  if (numericFields.length === 0) {
    return JSON.stringify(
      {
        $schema: "https://vega.github.io/schema/vega-lite/v5.json",
        note: "No numeric fields available for summary"
      },
      null,
      2
    );
  }

  const repeatLayers = numericFields.map((field) => ({
    mark: "bar",
    encoding: {
      x: {bin: true, field, type: "quantitative"},
      y: {aggregate: "count", type: "quantitative"}
    }
  }));

  return JSON.stringify(
    {
      $schema: "https://vega.github.io/schema/vega-lite/v5.json",
      data: {name: dataVariableName},
      hconcat: repeatLayers
    },
    null,
    2
  );
}
