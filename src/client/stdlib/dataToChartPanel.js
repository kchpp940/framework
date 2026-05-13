import {analyzeDataset, recommendCharts} from "./fieldAnalyzer.js";

const codeMap = new WeakMap();
const selectedTypeMap = new WeakMap();
const recommendationsMap = new WeakMap();

export function createDataToChartPanel(data, dataVariableName = "data") {
  const datasetAnalysis = analyzeDataset(data);

  const container = document.createElement("div");
  container.className = "observablehq-data-to-chart-panel";

  if (!datasetAnalysis) {
    container.innerHTML = `
      <div class="observablehq-data-to-chart-header">
        <h3>Data to Chart</h3>
        <button class="observablehq-data-to-chart-close" title="Close">×</button>
      </div>
      <div class="observablehq-data-to-chart-content">
        <div class="observablehq-data-to-chart-empty">
          <p>No data available for visualization.</p>
        </div>
      </div>
    `;
    setupCloseButton(container);
    return container;
  }

  const recommendations = recommendCharts(datasetAnalysis, dataVariableName);
  recommendationsMap.set(container, recommendations);
  selectedTypeMap.set(container, recommendations.length > 0 ? recommendations[0].type : null);

  container.innerHTML = `
    <div class="observablehq-data-to-chart-header">
      <h3>Data to Chart</h3>
      <button class="observablehq-data-to-chart-close" title="Close">×</button>
    </div>
    
    <div class="observablehq-data-to-chart-content">
      <div class="observablehq-data-summary">
        <p>${datasetAnalysis.totalRows.toLocaleString()} rows × ${datasetAnalysis.totalFields} fields</p>
      </div>
      
      <div class="observablehq-chart-recommendations">
        <div class="observablehq-chart-tabs">
          ${recommendations
            .map(
              (rec, index) => `
            <button 
              class="observablehq-chart-tab ${index === 0 ? "active" : ""}" 
              data-type="${rec.type}"
              title="${rec.description}"
            >
              ${getChartIcon(rec.type)}
              <span>${rec.name}</span>
            </button>
          `
            )
            .join("")}
        </div>
        
        <div class="observablehq-chart-details">
          ${renderChartDetails(recommendations, recommendations[0]?.type)}
        </div>
      </div>
    </div>
  `;

  setupCloseButton(container);
  setupTabNavigation(container);
  setupCopyButtons(container);

  return container;
}

function getChartIcon(type) {
  const icons = {
    scatter: "⊕",
    bar: "▮",
    line: "⟋",
    count: "▯",
    histogram: "▒",
    bubble: "◉",
    facet: "⊞",
    summary: "☰"
  };
  return `<span class="observablehq-chart-icon">${icons[type] || "📊"}</span>`;
}

function renderChartDetails(recommendations, selectedType) {
  const recommendation = recommendations.find((r) => r.type === selectedType);
  if (!recommendation) {
    return `<div class="observablehq-chart-details-empty">Select a chart type</div>`;
  }

  return `
    <div class="observablehq-chart-description">
      <p>${recommendation.description}</p>
    </div>
    
    <div class="observablehq-code-block observablehq-code-block-plot">
      <div class="observablehq-code-header">
        <span>Observable Plot</span>
        <div class="observablehq-code-actions">
          <button class="observablehq-copy-button observablehq-copy-button-plot" title="Copy code">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
            </svg>
            Copy
          </button>
        </div>
      </div>
      <pre><code class="observablehq-code-content">${escapeHtml(recommendation.plotCode)}</code></pre>
    </div>
    
    <div class="observablehq-code-block observablehq-code-block-vega">
      <div class="observablehq-code-header">
        <span>Vega-Lite</span>
        <div class="observablehq-code-actions">
          <button class="observablehq-copy-button observablehq-copy-button-vega" title="Copy code">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
            </svg>
            Copy
          </button>
        </div>
      </div>
      <pre><code class="observablehq-code-content">${escapeHtml(recommendation.vegaLiteCode)}</code></pre>
    </div>
  `;
}

function setupCloseButton(container) {
  const closeButton = container.querySelector(".observablehq-data-to-chart-close");
  if (closeButton) {
    closeButton.addEventListener("click", (event) => {
      event.stopPropagation();
      container.remove();
    });
  }
}

function setupTabNavigation(container) {
  const tabs = container.querySelectorAll(".observablehq-chart-tab");
  const detailsContainer = container.querySelector(".observablehq-chart-details");
  const recommendations = recommendationsMap.get(container);

  if (!recommendations) return;

  tabs.forEach((tab) => {
    tab.addEventListener("click", (event) => {
      event.stopPropagation();

      tabs.forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");

      const type = tab.dataset.type;
      selectedTypeMap.set(container, type);

      detailsContainer.innerHTML = renderChartDetails(recommendations, type);
      setupCopyButtons(container);
    });
  });
}

function setupCopyButtons(container) {
  const currentType = selectedTypeMap.get(container);
  const recommendations = recommendationsMap.get(container);
  const recommendation = recommendations?.find((r) => r.type === currentType);

  if (!recommendation) return;

  const plotButton = container.querySelector(".observablehq-copy-button-plot");
  const vegaButton = container.querySelector(".observablehq-copy-button-vega");

  if (plotButton) {
    codeMap.set(plotButton, recommendation.plotCode);
    setupCopyHandler(plotButton);
  }
  if (vegaButton) {
    codeMap.set(vegaButton, recommendation.vegaLiteCode);
    setupCopyHandler(vegaButton);
  }
}

function setupCopyHandler(button) {
  button.addEventListener("click", async (event) => {
    event.stopPropagation();
    const code = codeMap.get(button);

    if (!code) {
      return;
    }

    try {
      await window.navigator.clipboard.writeText(code);
      showCopySuccess(button);
    } catch (err) {
      showCopyError(button);
    }
  });
}

function showCopySuccess(button) {
  const originalContent = button.innerHTML;
  button.innerHTML = `
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <polyline points="20 6 9 17 4 12"></polyline>
    </svg>
    Copied!
  `;
  button.classList.add("copied");

  setTimeout(() => {
    button.innerHTML = originalContent;
    button.classList.remove("copied");
  }, 2000);
}

function showCopyError(button) {
  const originalContent = button.innerHTML;
  button.innerHTML = `
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <circle cx="12" cy="12" r="10"></circle>
      <line x1="15" y1="9" x2="9" y2="15"></line>
      <line x1="9" y1="9" x2="15" y2="15"></line>
    </svg>
    Failed
  `;
  button.classList.add("copy-failed");

  setTimeout(() => {
    button.innerHTML = originalContent;
    button.classList.remove("copy-failed");
  }, 2000);
}

function escapeHtml(text) {
  if (text === null || text === undefined) {
    return "";
  }
  const div = document.createElement("div");
  div.textContent = String(text);
  return div.innerHTML;
}

export function getCodeFromButton(button) {
  return codeMap.get(button);
}