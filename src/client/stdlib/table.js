import {table as _table} from "@observablehq/inputs";
import {getChartTheme} from "./chartTheme.js";
import {createFieldAnalysisPanel} from "./fieldAnalysisPanel.js";

function applyTableTheme(tableElement) {
  const theme = getChartTheme();

  tableElement.classList.add("__ns__-table");

  if (theme.table) {
    if (theme.table.headerBackground) {
      tableElement.style.setProperty("--table-header-background", theme.table.headerBackground);
    }
    if (theme.table.headerTextColor) {
      tableElement.style.setProperty("--table-header-text-color", theme.table.headerTextColor);
    }
    if (theme.table.rowBackground) {
      tableElement.style.setProperty("--table-row-background", theme.table.rowBackground);
    }
    if (theme.table.rowAlternateBackground) {
      tableElement.style.setProperty("--table-row-alternate-background", theme.table.rowAlternateBackground);
    }
  }

  return tableElement;
}

export function table(data, options = {}) {
  const {fieldAnalysis = true, dataVariableName = "data", ...tableOptions} = options;

  const tableElement = _table(data, tableOptions);

  applyTableTheme(tableElement);

  if (fieldAnalysis) {
    enhanceTableWithFieldAnalysis(tableElement, data, dataVariableName);
  }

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
