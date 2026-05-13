import {
  formatPercentage,
  formatValue,
  generatePlotCode,
  generateVegaLiteCode
} from "./codeGenerators.js";
import {recommendPlotType, recommendVegaLiteEncoding} from "./fieldRecommendationEngine.js";
import {computeFieldStatistics, inferFieldType} from "./fieldTypeInference.js";
import {analyzeMissingValues} from "./missingValueStats.js";
import {computeTopValues, computeUniqueCount} from "./valueStatistics.js";

export function analyzeField(data, fieldName) {
  const missingAnalysis = analyzeMissingValues(data, fieldName);
  
  if (!missingAnalysis) {
    return null;
  }

  const {total, nullCount, missingRate, nonNullValues} = missingAnalysis;
  const inferredType = inferFieldType(nonNullValues);
  const uniqueCount = computeUniqueCount(nonNullValues);
  const topValues = computeTopValues(nonNullValues, 10);
  const statistics = computeFieldStatistics(nonNullValues, inferredType);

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

export {
  inferFieldType,
  computeFieldStatistics,
  analyzeMissingValues,
  computeUniqueCount,
  computeTopValues,
  generatePlotCode,
  generateVegaLiteCode,
  formatValue,
  formatPercentage,
  recommendPlotType,
  recommendVegaLiteEncoding
};
