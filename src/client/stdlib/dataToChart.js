import {analyzeDataset, recommendCharts} from "./fieldAnalyzer.js";
import {createDataToChartPanel} from "./dataToChartPanel.js";
import {discoverStructuredDataVariables, createVariableDiscoveryPanel, isStructuredData} from "./variableDiscovery.js";

export function dataToChart(dataOrVariableName, options = {}) {
  const {globalScope, onCodeGenerated} = options;

  if (typeof dataOrVariableName === "string") {
    const variable = findVariableByName(dataOrVariableName, globalScope);
    if (!variable) {
      throw new Error(`Variable "${dataOrVariableName}" not found`);
    }
    return generateChartsForData(variable.value, variable.name, onCodeGenerated);
  }

  if (isStructuredData(dataOrVariableName)) {
    return generateChartsForData(dataOrVariableName, "data", onCodeGenerated);
  }

  throw new Error("Invalid input: expected structured data array or variable name");
}

function findVariableByName(name, globalScope) {
  if (!globalScope) return null;
  const value = globalScope[name];
  if (isStructuredData(value)) {
    return {name, value};
  }
  return null;
}

function generateChartsForData(data, variableName, onCodeGenerated) {
  const analysis = analyzeDataset(data);
  if (!analysis) {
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
    panel: createDataToChartPanel(data, variableName)
  };
}

export function discoverAndShowCharts(globalScope, options = {}) {
  const {onSelect} = options;

  const variables = discoverStructuredDataVariables(globalScope);

  if (variables.length === 0) {
    return createVariableDiscoveryPanel(variables, null);
  }

  const handleSelect = (variable) => {
    const result = dataToChart(variable.value, {
      globalScope,
      onCodeGenerated: options.onCodeGenerated
    });

    if (result && result.panel) {
      showPanel(result.panel);
    }

    if (onSelect) {
      onSelect(variable, result);
    }
  };

  if (variables.length === 1) {
    const result = dataToChart(variables[0].value, {
      globalScope,
      onCodeGenerated: options.onCodeGenerated
    });
    return result?.panel || null;
  }

  return createVariableDiscoveryPanel(variables, handleSelect);
}

function showPanel(panel) {
  document.querySelectorAll(".observablehq-data-to-chart-panel").forEach((p) => p.remove());
  document.querySelectorAll(".observablehq-variable-discovery-panel").forEach((p) => p.remove());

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
}

export {isStructuredData, discoverStructuredDataVariables, analyzeDataset, recommendCharts, createDataToChartPanel};
