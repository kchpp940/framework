export function recommendChartsForDataset(datasetAnalysis) {
  const recommendations = [];
  const {numericFields, categoricalFields, dateFields, fieldAnalysis} = datasetAnalysis;

  if (numericFields.length >= 2) {
    recommendations.push({
      name: "scatter",
      label: "Scatter Plot",
      description: "Compare two numeric fields",
      xField: numericFields[0],
      yField: numericFields[1],
      mark: "dot",
      requiredFields: {numeric: 2}
    });
  }

  if (numericFields.length >= 3) {
    recommendations.push({
      name: "bubble",
      label: "Bubble Chart",
      description: "Three numeric dimensions",
      xField: numericFields[0],
      yField: numericFields[1],
      rField: numericFields[2],
      mark: "dot",
      requiredFields: {numeric: 3}
    });
  }

  if (categoricalFields.length >= 1 && numericFields.length >= 1) {
    recommendations.push({
      name: "bar",
      label: "Bar Chart",
      description: "Show values by category",
      xField: categoricalFields[0],
      yField: numericFields[0],
      mark: "bar",
      requiredFields: {categorical: 1, numeric: 1}
    });
  }

  if (dateFields.length >= 1 && numericFields.length >= 1) {
    recommendations.push({
      name: "line",
      label: "Line Chart",
      description: "Show trends over time",
      xField: dateFields[0],
      yField: numericFields[0],
      mark: "line",
      requiredFields: {date: 1, numeric: 1}
    });
  }

  if (categoricalFields.length >= 2 && numericFields.length >= 1) {
    recommendations.push({
      name: "faceted",
      label: "Faceted Chart",
      description: "Faceted visualization",
      xField: categoricalFields[0],
      yField: numericFields[0],
      facetField: categoricalFields[1],
      mark: "bar",
      requiredFields: {categorical: 2, numeric: 1}
    });
  }

  if (numericFields.length >= 1) {
    const field = numericFields[0];
    const analysis = fieldAnalysis.get(field);
    const uniqueRatio = analysis ? analysis.uniqueCount / analysis.total : 0;

    if (uniqueRatio > 0.1 || analysis?.uniqueCount > 20) {
      recommendations.push({
        name: "histogram",
        label: "Histogram",
        description: "Show distribution",
        xField: field,
        mark: "bar",
        bin: true,
        requiredFields: {numeric: 1}
      });
    }
  }

  if (categoricalFields.length >= 1) {
    recommendations.push({
      name: "countBar",
      label: "Count Bar Chart",
      description: "Count records by category",
      xField: categoricalFields[0],
      mark: "bar",
      aggregate: true,
      requiredFields: {categorical: 1}
    });
  }

  return recommendations;
}
