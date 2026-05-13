import {analyzeDataset, recommendDatasetPlots} from "./datasetRecommendationEngine.js";
import {analyzeField} from "./fieldAnalyzer.js";

function getFieldNames(data) {
  if (!data || !Array.isArray(data) || data.length === 0) {
    return [];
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

export function analyzeAllFields(data) {
  if (!data || !Array.isArray(data) || data.length === 0) {
    return {};
  }

  const fieldNames = getFieldNames(data);
  const analyses = {};

  for (const fieldName of fieldNames) {
    const analysis = analyzeField(data, fieldName);
    if (analysis) {
      analyses[fieldName] = analysis;
    }
  }

  return analyses;
}

export function analyzeFullDataset(data) {
  const fieldAnalyses = analyzeAllFields(data);
  return analyzeDataset(data, fieldAnalyses);
}

export function getDatasetRecommendations(data) {
  const datasetAnalysis = analyzeFullDataset(data);
  return recommendDatasetPlots(datasetAnalysis);
}

export {analyzeDataset, recommendDatasetPlots};
