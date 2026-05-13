function getFieldEncodingType(inferredType) {
  switch (inferredType) {
    case "number":
      return "quantitative";
    case "date":
      return "temporal";
    default:
      return "nominal";
  }
}

function analyzeFieldCombination(xField, xAnalysis, yField, yAnalysis) {
  const xType = xAnalysis.inferredType;

  if (!yField || !yAnalysis) {
    return null;
  }

  const yType = yAnalysis.inferredType;

  if (xType === "number" && yType === "number") {
    return {
      xField,
      yField,
      plotType: "scatter",
      xEncoding: {field: xField, type: "quantitative"},
      yEncoding: {field: yField, type: "quantitative"},
      vegaLiteMark: "point",
      description: `散点图: ${xField} vs ${yField} (数值×数值关系)`
    };
  }

  if ((xType === "string" || xType === "boolean") && yType === "number") {
    return {
      xField,
      yField,
      plotType: "bar",
      xEncoding: {field: xField, type: "nominal"},
      yEncoding: {field: yField, type: "quantitative", aggregate: "mean"},
      vegaLiteMark: "bar",
      description: `条形图: ${xField} 分组的 ${yField} 均值 (分类×数值)`
    };
  }

  if (xType === "date" && yType === "number") {
    return {
      xField,
      yField,
      plotType: "line",
      xEncoding: {field: xField, type: "temporal"},
      yEncoding: {field: yField, type: "quantitative", aggregate: "mean"},
      vegaLiteMark: "line",
      description: `折线图: ${yField} 随 ${xField} 的变化趋势 (日期×数值)`
    };
  }

  if ((xType === "string" || xType === "boolean") && (yType === "string" || yType === "boolean")) {
    return {
      xField,
      yField,
      plotType: "heatmap",
      xEncoding: {field: xField, type: "nominal"},
      yEncoding: {field: yField, type: "nominal"},
      vegaLiteMark: "rect",
      description: `热力图: ${xField} vs ${yField} (分类×分类交叉)`
    };
  }

  return null;
}

export function analyzeDataset(data, fieldAnalyses) {
  const fieldNames = Object.keys(fieldAnalyses);

  const numericFields = [];
  const categoricalFields = [];
  const dateFields = [];
  const otherFields = [];

  for (const [fieldName, analysis] of Object.entries(fieldAnalyses)) {
    switch (analysis.inferredType) {
      case "number":
        numericFields.push(fieldName);
        break;
      case "string":
      case "boolean":
        categoricalFields.push(fieldName);
        break;
      case "date":
        dateFields.push(fieldName);
        break;
      default:
        otherFields.push(fieldName);
    }
  }

  return {
    totalRows: data?.length || 0,
    fieldCount: fieldNames.length,
    fields: fieldAnalyses,
    numericFields,
    categoricalFields,
    dateFields,
    otherFields
  };
}

export function recommendDatasetPlots(datasetAnalysis) {
  const recommendedPlots = [];
  const fieldRelationships = [];

  const {numericFields, categoricalFields, dateFields, fields} = datasetAnalysis;

  for (let i = 0; i < numericFields.length; i++) {
    for (let j = i + 1; j < numericFields.length; j++) {
      const xField = numericFields[i];
      const yField = numericFields[j];
      const recommendation = analyzeFieldCombination(
        xField,
        fields[xField],
        yField,
        fields[yField]
      );

      if (recommendation) {
        recommendedPlots.push(recommendation);
        fieldRelationships.push({
          fields: [xField, yField],
          relationshipType: "numeric-numeric",
          recommendedPlot: "scatter"
        });
      }
    }
  }

  for (const catField of categoricalFields) {
    for (const numField of numericFields) {
      const recommendation = analyzeFieldCombination(
        catField,
        fields[catField],
        numField,
        fields[numField]
      );

      if (recommendation) {
        recommendedPlots.push(recommendation);
        fieldRelationships.push({
          fields: [catField, numField],
          relationshipType: "categorical-numeric",
          recommendedPlot: "bar"
        });
      }
    }
  }

  for (const dateField of dateFields) {
    for (const numField of numericFields) {
      const recommendation = analyzeFieldCombination(
        dateField,
        fields[dateField],
        numField,
        fields[numField]
      );

      if (recommendation) {
        recommendedPlots.push(recommendation);
        fieldRelationships.push({
          fields: [dateField, numField],
          relationshipType: "date-numeric",
          recommendedPlot: "line"
        });
      }
    }
  }

  for (let i = 0; i < categoricalFields.length; i++) {
    for (let j = i + 1; j < categoricalFields.length; j++) {
      const xField = categoricalFields[i];
      const yField = categoricalFields[j];
      const recommendation = analyzeFieldCombination(
        xField,
        fields[xField],
        yField,
        fields[yField]
      );

      if (recommendation) {
        recommendedPlots.push(recommendation);
        fieldRelationships.push({
          fields: [xField, yField],
          relationshipType: "categorical-categorical",
          recommendedPlot: "heatmap"
        });
      }
    }
  }

  if (categoricalFields.length > 0 && numericFields.length >= 2) {
    const facetField = categoricalFields[0];
    const xField = numericFields[0];
    const yField = numericFields[1];

    recommendedPlots.push({
      xField,
      yField,
      facetField,
      plotType: "scatter",
      xEncoding: {field: xField, type: "quantitative"},
      yEncoding: {field: yField, type: "quantitative"},
      facetEncoding: {field: facetField, type: "nominal"},
      vegaLiteMark: "point",
      description: `分面散点图: ${xField} vs ${yField}，按 ${facetField} 分面`
    });
  }

  return {
    datasetOverview: {
      totalRows: datasetAnalysis.totalRows,
      fieldCount: datasetAnalysis.fieldCount,
      numericCount: numericFields.length,
      categoricalCount: categoricalFields.length,
      dateCount: dateFields.length
    },
    recommendedPlots,
    fieldRelationships
  };
}

export function getFieldEncodingTypeForRecommendation(inferredType) {
  return getFieldEncodingType(inferredType);
}
