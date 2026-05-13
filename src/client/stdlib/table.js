import {table as _table} from "@observablehq/inputs";
import {createFieldAnalysisPanel} from "./fieldAnalysisPanel.js";
import {createDataToChartPanel} from "./dataToChartPanel.js";

export function table(data, options = {}) {
  const {fieldAnalysis = true, dataVariableName = "data", ...tableOptions} = options;

  const tableElement = _table(data, tableOptions);

  if (fieldAnalysis) {
    enhanceTableWithFieldAnalysis(tableElement, data, dataVariableName);
  }

  enhanceTableWithDataToChart(tableElement, data, dataVariableName);

  return tableElement;
}

function enhanceTableWithFieldAnalysis(tableElement, data, dataVariableName) {
  const columns = getColumns(data);

  const setupHeaderListeners = () => {
    const headers = tableElement.querySelectorAll("thead th:not(.observablehq--select)");
    headers.forEach((header, index) => {
      if (header.classList.contains("observablehq--select")) return;

      if (!header.dataset.analysisReady) {
        header.dataset.analysisReady = "true";
        header.classList.add("observablehq-table-header-analyzable");

        const icon = document.createElement("button");
        icon.className = "observablehq-table-header-icon";
        icon.textContent = "ⓘ";
        icon.title = "Click to analyze this field";
        icon.type = "button";
        icon.setAttribute("aria-label", `Analyze ${header.textContent} field`);

        icon.addEventListener("click", (event) => {
          event.preventDefault();
          event.stopPropagation();
          event.stopImmediatePropagation();

          const fieldIndex = columns[index] ? index : index - 1;
          const fieldName = columns[fieldIndex];

          if (fieldName) {
            showFieldAnalysis(tableElement, data, fieldName, dataVariableName);
          }
        });

        header.appendChild(icon);
      }
    });
  };

  const observer = new MutationObserver(setupHeaderListeners);
  observer.observe(tableElement, {
    childList: true,
    subtree: true
  });

  setupHeaderListeners();
}

function getColumns(data) {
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

function showFieldAnalysis(tableElement, data, fieldName, dataVariableName) {
  document.querySelectorAll(".observablehq-field-analysis-panel").forEach((panel) => {
    panel.remove();
  });

  const panel = createFieldAnalysisPanel(data, fieldName, dataVariableName);
  panel.style.position = "absolute";
  panel.style.zIndex = "1000";

  const rect = tableElement.getBoundingClientRect();
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;

  let left = rect.right + 10;
  if (left + 400 > viewportWidth) {
    left = Math.max(10, rect.left - 410);
  }

  let top = rect.top;
  if (top + 500 > viewportHeight) {
    top = Math.max(10, viewportHeight - 520);
  }

  panel.style.left = `${left + window.scrollX}px`;
  panel.style.top = `${top + window.scrollY}px`;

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

function enhanceTableWithDataToChart(tableElement, data, dataVariableName) {
  if (!data || !Array.isArray(data) || data.length === 0) {
    return;
  }

  let buttonContainer = null;

  const setupDataToChartButton = () => {
    if (buttonContainer) return;

    if (!tableElement.parentNode) {
      return;
    }

    buttonContainer = document.createElement("div");
    buttonContainer.className = "observablehq-table-chart-container";
    buttonContainer.style.position = "relative";
    buttonContainer.style.display = "inline-block";
    buttonContainer.style.marginBottom = "8px";

    const button = document.createElement("button");
    button.className = "observablehq-table-chart-button";
    button.type = "button";
    button.title = "Generate charts from this data";
    button.innerHTML = `
      <span style="margin-right: 4px;">📊</span>
      Data to Chart
    `;

    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();

      showDataToChartPanel(tableElement, data, dataVariableName);
    });

    buttonContainer.appendChild(button);

    tableElement.parentNode.insertBefore(buttonContainer, tableElement);
  };

  const tableObserver = new MutationObserver(() => {
    if (!buttonContainer) {
      setupDataToChartButton();
    }
  });

  tableObserver.observe(tableElement, {
    childList: true,
    subtree: true
  });

  if (tableElement.parentNode) {
    setupDataToChartButton();
  }

  if (!buttonContainer) {
    const checkParentNode = setInterval(() => {
      if (tableElement.parentNode) {
        setupDataToChartButton();
        clearInterval(checkParentNode);
      }
    }, 10);

    setTimeout(() => clearInterval(checkParentNode), 1000);
  }
}

function showDataToChartPanel(tableElement, data, dataVariableName) {
  document.querySelectorAll(".observablehq-data-to-chart-panel").forEach((panel) => {
    panel.remove();
  });

  const panel = createDataToChartPanel(data, dataVariableName);
  panel.style.position = "absolute";
  panel.style.zIndex = "1000";

  const rect = tableElement.getBoundingClientRect();
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;

  let left = rect.right + 10;
  if (left + 500 > viewportWidth) {
    left = Math.max(10, rect.left - 510);
  }

  let top = rect.top;
  if (top + 600 > viewportHeight) {
    top = Math.max(10, viewportHeight - 620);
  }

  panel.style.left = `${left + window.scrollX}px`;
  panel.style.top = `${top + window.scrollY}px`;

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
