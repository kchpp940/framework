import {analyzeDataset, recommendCharts} from "./fieldAnalyzer.js";
import {createDataToChartPanel} from "./dataToChartPanel.js";

export function chartFrom(data, options = {}) {
  const {variableName = "data", onCodeGenerated} = options;

  if (!data || !Array.isArray(data) || data.length === 0) {
    console.warn("chartFrom: No valid data provided. Expected non-empty array of objects.");
    return null;
  }

  const firstItem = data[0];
  if (!firstItem || typeof firstItem !== "object" || Array.isArray(firstItem)) {
    console.warn("chartFrom: Data should be an array of objects.");
    return null;
  }

  const analysis = analyzeDataset(data);
  if (!analysis) {
    console.warn("chartFrom: Could not analyze dataset.");
    return null;
  }

  const recommendations = recommendCharts(analysis, variableName);

  if (onCodeGenerated && recommendations.length > 0) {
    recommendations.forEach((rec) => {
      onCodeGenerated(rec.type, {
        plotCode: rec.plotCode,
        vegaLiteCode: rec.vegaLiteCode
      });
    });
  }

  return {
    analysis,
    recommendations,
    show: () => showChartPanel(data, variableName),
    getCode: (chartType) => getChartCode(recommendations, chartType),
    getAllCodes: () => getAllChartCodes(recommendations)
  };
}

function showChartPanel(data, variableName) {
  document.querySelectorAll(".observablehq-data-to-chart-panel").forEach((p) => p.remove());

  const panel = createDataToChartPanel(data, variableName);
  panel.style.position = "fixed";
  panel.style.zIndex = "1000";
  panel.style.right = "20px";
  panel.style.top = "20px";

  document.body.appendChild(panel);

  const closeHandler = (event) => {
    if (!panel.contains(event.target)) {
      panel.remove();
      document.removeEventListener("click", closeHandler);
    }
  };

  setTimeout(() => {
    document.addEventListener("click", closeHandler);
  }, 100);

  return panel;
}

function getChartCode(recommendations, chartType) {
  const rec = recommendations.find((r) => r.type === chartType);
  if (!rec) {
    console.warn(`getChartCode: No recommendation found for chart type "${chartType}"`);
    return null;
  }

  return {
    plot: rec.plotCode,
    vegaLite: rec.vegaLiteCode
  };
}

function getAllChartCodes(recommendations) {
  return recommendations.map((rec) => ({
    type: rec.type,
    name: rec.name,
    description: rec.description,
    plot: rec.plotCode,
    vegaLite: rec.vegaLiteCode
  }));
}

export function quickChart(data, chartType, options = {}) {
  const {variableName = "data"} = options;

  const result = chartFrom(data, {variableName});
  if (!result) return null;

  const codes = result.getCode(chartType);
  if (!codes) return null;

  return codes;
}

export function analyzeAndRecommend(data, options = {}) {
  const {variableName = "data"} = options;

  const analysis = analyzeDataset(data);
  if (!analysis) return null;

  const recommendations = recommendCharts(analysis, variableName);

  return {
    analysis: {
      totalRows: analysis.totalRows,
      totalFields: analysis.totalFields,
      fields: analysis.fields,
      fieldTypes: analysis.fieldAnalyses.map((f) => ({
        name: f.fieldName,
        type: f.inferredType,
        nullCount: f.nullCount,
        uniqueCount: f.uniqueCount
      }))
    },
    recommendations: recommendations.map((rec) => ({
      type: rec.type,
      name: rec.name,
      description: rec.description,
      xField: rec.xField,
      yField: rec.yField,
      sizeField: rec.sizeField,
      facetField: rec.facetField
    }))
  };
}

export function discoverFromRegistry(registry, options = {}) {
  const {onSelect} = options;

  const variables = [];

  for (const [name, value] of Object.entries(registry)) {
    if (isStructuredDataForDiscovery(value)) {
      variables.push({
        name,
        value,
        rowCount: value.length,
        fieldCount: getFieldCountForDiscovery(value)
      });
    }
  }

  return variables.sort((a, b) => b.rowCount - a.rowCount);
}

function isStructuredDataForDiscovery(value) {
  if (!value) return false;

  if (Array.isArray(value)) {
    if (value.length === 0) return false;
    const firstItem = value[0];
    return firstItem && typeof firstItem === "object" && !Array.isArray(firstItem);
  }

  return false;
}

function getFieldCountForDiscovery(data) {
  if (!data || !Array.isArray(data) || data.length === 0) return 0;

  if (data.columns) {
    return data.columns.length;
  }

  const firstRow = data[0];
  if (firstRow && typeof firstRow === "object") {
    return Object.keys(firstRow).length;
  }

  return 0;
}

export {chartFrom as default};
