export function recommendChartType(inferredType) {
  switch (inferredType) {
    case "number":
      return "histogram";
    case "string":
    case "boolean":
      return "bar";
    case "date":
      return "line";
    case "empty":
      return "empty";
    case "object":
    default:
      return "dot";
  }
}

export function recommendVegaLiteMark(inferredType) {
  switch (inferredType) {
    case "number":
      return "bar";
    case "string":
    case "boolean":
      return "bar";
    case "date":
      return "line";
    case "empty":
      return null;
    case "object":
    default:
      return "point";
  }
}

export function getVegaLiteEncodingType(inferredType) {
  switch (inferredType) {
    case "number":
      return "quantitative";
    case "date":
      return "temporal";
    case "boolean":
    case "string":
    case "object":
    default:
      return "nominal";
  }
}
