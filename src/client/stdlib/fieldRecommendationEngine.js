export function recommendSingleFieldPlot(fieldAnalysis) {
  if (!fieldAnalysis) {
    return {
      plotType: "point",
      vegaLiteMark: "point",
      vegaLiteFieldType: "nominal",
      needsBin: false
    };
  }

  const {inferredType} = fieldAnalysis;

  switch (inferredType) {
    case "number":
      return {
        plotType: "histogram",
        vegaLiteMark: "bar",
        vegaLiteFieldType: "quantitative",
        needsBin: true
      };
    case "string":
    case "boolean":
    case "object":
      return {
        plotType: "bar",
        vegaLiteMark: "bar",
        vegaLiteFieldType: "nominal",
        needsBin: false
      };
    case "date":
      return {
        plotType: "line",
        vegaLiteMark: "line",
        vegaLiteFieldType: "temporal",
        needsBin: false
      };
    case "empty":
      return {
        plotType: "none",
        vegaLiteMark: "none",
        vegaLiteFieldType: "nominal",
        needsBin: false
      };
    case "unknown":
    default:
      return {
        plotType: "point",
        vegaLiteMark: "point",
        vegaLiteFieldType: "nominal",
        needsBin: false
      };
  }
}

export function recommendPlotType(fieldAnalysis) {
  return recommendSingleFieldPlot(fieldAnalysis).plotType;
}

export function recommendVegaLiteEncoding(fieldAnalysis) {
  const rec = recommendSingleFieldPlot(fieldAnalysis);
  return {
    fieldType: rec.vegaLiteFieldType,
    mark: rec.vegaLiteMark
  };
}
