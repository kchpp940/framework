import {createFieldAnalysisPanel} from "./fieldAnalysisPanel.js";
import {chartFrom} from "./chartFrom.js";

export function enhanceTableWithFieldAnalysis(tableElement, data, dataVariableName) {
  const columns = getColumns(data);

  addDataToChartButton(tableElement, data, dataVariableName);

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

function addDataToChartButton(tableElement, data, dataVariableName) {
  if (tableElement.dataset.dataToChartReady) {
    return;
  }
  tableElement.dataset.dataToChartReady = "true";

  const container = document.createElement("div");
  container.className = "observablehq-data-to-chart-container";
  container.style.marginBottom = "8px";

  const button = document.createElement("button");
  button.className = "observablehq-data-to-chart-button";
  button.type = "button";
  button.innerHTML = `
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <line x1="18" y1="20" x2="18" y2="10"></line>
      <line x1="12" y1="20" x2="12" y2="4"></line>
      <line x1="6" y1="20" x2="6" y2="14"></line>
    </svg>
    Data to Chart
  `;
  button.title = "Generate chart recommendations for this dataset";
  button.style.display = "inline-flex";
  button.style.alignItems = "center";
  button.style.gap = "4px";
  button.style.padding = "6px 12px";
  button.style.border = "1px solid #ccc";
  button.style.borderRadius = "4px";
  button.style.background = "#fff";
  button.style.cursor = "pointer";
  button.style.fontSize = "13px";

  button.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();

    document.querySelectorAll(".observablehq-chart-recommendation-panel").forEach((panel) => {
      panel.remove();
    });

    const result = chartFrom(data, {variableName: dataVariableName});
    result.show();
  });

  container.appendChild(button);

  if (tableElement.parentNode) {
    tableElement.parentNode.insertBefore(container, tableElement);
  }

  if (!document.body.contains(tableElement)) {
    const appendObserver = new MutationObserver(() => {
      try {
        if (
          document.body.contains(tableElement) &&
          tableElement.parentNode &&
          !tableElement.parentNode.contains(container)
        ) {
          tableElement.parentNode.insertBefore(container, tableElement);
        }
      } catch {
        // Ignore errors during DOM manipulation
      }
    });
    appendObserver.observe(document.body, {childList: true, subtree: true});

    setTimeout(() => {
      try {
        appendObserver.disconnect();
      } catch {
        // Ignore errors during disconnect
      }
    }, 5000);
  }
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
