import {analyzeDataset} from "./datasetAnalyzer.js";
import {recommendChartsForDataset} from "./multiFieldChartRecommender.js";
import {generateMultiFieldPlotCode, generateMultiFieldVegaLiteCode} from "./codeGenerator.js";
import {createChartRecommendationPanel} from "./chartRecommendationPanel.js";

export function chartFrom(data, options = {}) {
  const {variableName = "data"} = options;

  const analysis = analyzeDataset(data);

  if (!analysis) {
    return createEmptyChartResult(variableName);
  }

  const recommendations = recommendChartsForDataset(analysis);
  const recommendationMap = new Map(recommendations.map((r) => [r.name, r]));

  const getCode = (chartType) => {
    const rec = recommendationMap.get(chartType);
    if (!rec) {
      return null;
    }
    return {
      plot: generateMultiFieldPlotCode(rec, variableName),
      vegaLite: generateMultiFieldVegaLiteCode(rec, variableName)
    };
  };

  const getAllCodes = () => {
    const result = {};
    recommendations.forEach((rec) => {
      result[rec.name] = {
        plot: generateMultiFieldPlotCode(rec, variableName),
        vegaLite: generateMultiFieldVegaLiteCode(rec, variableName)
      };
    });
    return result;
  };

  const show = () => {
    const fieldPanels = document.querySelectorAll(".observablehq-field-analysis-panel");
    fieldPanels.forEach((panel) => panel.remove());

    const chartPanels = document.querySelectorAll(".observablehq-chart-recommendation-panel");
    chartPanels.forEach((panel) => panel.remove());

    const panel = createChartRecommendationPanel(
      analysis,
      recommendations,
      variableName,
      generateMultiFieldPlotCode,
      generateMultiFieldVegaLiteCode
    );

    panel.style.position = "fixed";
    panel.style.zIndex = "1000";
    panel.style.top = "20px";
    panel.style.right = "20px";
    panel.style.maxHeight = "calc(100vh - 40px)";
    panel.style.overflowY = "auto";

    document.body.appendChild(panel);
    return panel;
  };

  return {
    analysis,
    recommendations,
    variableName,
    getCode,
    getAllCodes,
    show
  };
}

export function quickChart(data, chartType, options = {}) {
  const {variableName = "data"} = options;

  const result = chartFrom(data, {variableName});
  const allCodes = result.getAllCodes();

  return allCodes[chartType] || null;
}

export function discoverFromRegistry(registry) {
  if (!registry || typeof registry !== "object") {
    return [];
  }

  const discovered = [];

  for (const [name, data] of Object.entries(registry)) {
    if (Array.isArray(data)) {
      const analysis = analyzeDataset(data);
      if (analysis) {
        discovered.push({
          name,
          analysis,
          chartFrom: chartFrom(data, {variableName: name})
        });
      }
    }
  }

  return discovered;
}

function createEmptyChartResult(variableName) {
  return {
    analysis: null,
    recommendations: [],
    variableName,
    getCode: () => null,
    getAllCodes: () => ({}),
    show: () => null
  };
}
