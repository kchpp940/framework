const recommendationCodeMap = new WeakMap();
const panelContext = new WeakMap();

export function createChartRecommendationPanel(
  datasetAnalysis,
  recommendations,
  dataVariableName = "data",
  plotCodeGenerator,
  vegaLiteCodeGenerator
) {
  const container = document.createElement("div");
  container.className = "observablehq-chart-recommendation-panel";

  container.innerHTML = `
    <div class="observablehq-chart-recommendation-header">
      <h3>Chart Recommendations</h3>
      <button class="observablehq-chart-recommendation-close" title="Close">×</button>
    </div>
    
    <div class="observablehq-chart-recommendation-content">
      <div class="observablehq-chart-recommendation-summary">
        <p>Dataset: ${dataVariableName} (${datasetAnalysis.totalRows} rows × ${datasetAnalysis.totalFields} fields)</p>
      </div>
      
      ${renderRecommendations(
    recommendations,
    dataVariableName,
    plotCodeGenerator,
    vegaLiteCodeGenerator
  )}
    </div>
  `;

  panelContext.set(container, {
    recommendations,
    dataVariableName,
    plotCodeGenerator,
    vegaLiteCodeGenerator
  });

  setupRecommendationPanelCopyButtons(
    container,
    recommendations,
    dataVariableName,
    plotCodeGenerator,
    vegaLiteCodeGenerator
  );
  setupCloseButton(container);
  setupCopyButtons(container);

  return container;
}

function renderRecommendations(recommendations, dataVariableName, plotCodeGenerator, vegaLiteCodeGenerator) {
  if (!recommendations || recommendations.length === 0) {
    return `
      <div class="observablehq-chart-recommendation-empty">
        <p>No chart recommendations available for this dataset.</p>
        <p class="observablehq-field-analysis-hint">Try adding more numeric or categorical fields.</p>
      </div>
    `;
  }

  let recommendationsHtml = `<div class="observablehq-chart-recommendation-list">`;

  recommendations.forEach((rec, index) => {
    const plotCode = plotCodeGenerator(rec, dataVariableName);
    const vegaLiteCode = vegaLiteCodeGenerator(rec, dataVariableName);

    recommendationsHtml += `
      <div class="observablehq-chart-recommendation-item" data-index="${index}">
        <div class="observablehq-chart-recommendation-item-header">
          <span class="observablehq-chart-type">${escapeHtml(rec.label)}</span>
          <span class="observablehq-chart-description">${escapeHtml(rec.description)}</span>
        </div>
        
        <div class="observablehq-code-block observablehq-plot-code-block">
          <div class="observablehq-code-header">
            <span>Observable Plot</span>
            <div class="observablehq-code-actions">
              <button class="observablehq-copy-button observablehq-copy-plot" title="Copy code" data-index="${index}">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                </svg>
                Copy
              </button>
            </div>
          </div>
          <pre><code class="observablehq-code-content">${escapeHtml(plotCode)}</code></pre>
        </div>
        
        <div class="observablehq-code-block observablehq-vega-code-block">
          <div class="observablehq-code-header">
            <span>Vega-Lite</span>
            <div class="observablehq-code-actions">
              <button class="observablehq-copy-button observablehq-copy-vega" title="Copy code" data-index="${index}">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                </svg>
                Copy
              </button>
            </div>
          </div>
          <pre><code class="observablehq-code-content">${escapeHtml(vegaLiteCode)}</code></pre>
        </div>
      </div>
    `;
  });

  recommendationsHtml += `</div>`;

  return recommendationsHtml;
}

export function setupRecommendationPanelCopyButtons(
  container,
  recommendations,
  dataVariableName,
  plotCodeGenerator,
  vegaLiteCodeGenerator
) {
  recommendations.forEach((rec, index) => {
    const plotButtons = container.querySelectorAll(`.observablehq-copy-plot[data-index="${index}"]`);
    const vegaButtons = container.querySelectorAll(`.observablehq-copy-vega[data-index="${index}"]`);

    plotButtons.forEach((button) => {
      const plotCode = plotCodeGenerator(rec, dataVariableName);
      recommendationCodeMap.set(button, plotCode);
    });

    vegaButtons.forEach((button) => {
      const vegaCode = vegaLiteCodeGenerator(rec, dataVariableName);
      recommendationCodeMap.set(button, vegaCode);
    });
  });
}

function setupCloseButton(container) {
  const closeButton = container.querySelector(".observablehq-chart-recommendation-close");
  if (closeButton) {
    closeButton.addEventListener("click", (event) => {
      event.stopPropagation();
      container.remove();
    });
  }
}

function setupCopyButtons(container) {
  const copyButtons = container.querySelectorAll(".observablehq-copy-button");
  copyButtons.forEach((button) => {
    button.addEventListener("click", async (event) => {
      event.stopPropagation();

      let code = recommendationCodeMap.get(button);

      if (!code) {
        const context = panelContext.get(container);
        if (context) {
          const index = button.dataset.index;
          if (index !== undefined) {
            const rec = context.recommendations[parseInt(index, 10)];
            if (rec) {
              const isPlot = button.classList.contains("observablehq-copy-plot");
              code = isPlot
                ? context.plotCodeGenerator(rec, context.dataVariableName)
                : context.vegaLiteCodeGenerator(rec, context.dataVariableName);
            }
          }
        }
      }

      if (!code) {
        return;
      }

      try {
        await window.navigator.clipboard.writeText(code);
        showRecommendationCopySuccess(button);
      } catch (err) {
        showRecommendationCopyError(button);
      }
    });
  });
}

function showRecommendationCopySuccess(button) {
  const originalContent = button.innerHTML;
  button.innerHTML = `
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <polyline points="20 6 9 17 4 12"></polyline>
    </svg>
    Copied!
  `;
  button.classList.add("copied");

  setTimeout(() => {
    if (button.parentNode) {
      button.innerHTML = originalContent;
      button.classList.remove("copied");
    }
  }, 2000);
}

function showRecommendationCopyError(button) {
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
    if (button.parentNode) {
      button.innerHTML = originalContent;
      button.classList.remove("copy-failed");
    }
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
