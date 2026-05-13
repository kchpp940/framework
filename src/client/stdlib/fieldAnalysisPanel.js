import {formatPercentage, formatValue, generatePlotCode, generateVegaLiteCode} from "./codeGenerators.js";
import {analyzeField} from "./fieldAnalyzer.js";

const codeMap = new WeakMap();

export function createFieldAnalysisPanel(data, fieldName, dataVariableName = "data") {
  const analysis = analyzeField(data, fieldName);

  const container = document.createElement("div");
  container.className = "observablehq-field-analysis-panel";

  if (!analysis) {
    container.innerHTML = `
      <div class="observablehq-field-analysis-header">
        <h3>Field Analysis: ${escapeHtml(fieldName)}</h3>
        <button class="observablehq-field-analysis-close" title="Close">×</button>
      </div>
      <div class="observablehq-field-analysis-content">
        <div class="observablehq-field-analysis-empty">
          <p>No data available for analysis.</p>
          <p class="observablehq-field-analysis-hint">This field may be empty or contain only null values.</p>
        </div>
      </div>
    `;
    setupCloseButton(container);
    return container;
  }

  const plotCode = generatePlotCode(analysis, dataVariableName);
  const vegaLiteCode = generateVegaLiteCode(analysis, dataVariableName);

  container.innerHTML = `
    <div class="observablehq-field-analysis-header">
      <h3>Field Analysis: ${escapeHtml(fieldName)}</h3>
      <button class="observablehq-field-analysis-close" title="Close">×</button>
    </div>
    
    <div class="observablehq-field-analysis-content">
      <div class="observablehq-field-analysis-section">
        <h4>Overview</h4>
        <table class="observablehq-field-analysis-table">
          <tr><td>Inferred Type:</td><td><span class="observablehq-field-type-${analysis.inferredType}">${
            analysis.inferredType
          }</span></td></tr>
          <tr><td>Total Rows:</td><td>${analysis.total.toLocaleString()}</td></tr>
          <tr><td>Missing Values:</td><td>${analysis.nullCount.toLocaleString()} (${formatPercentage(
            analysis.missingRate
          )})</td></tr>
          <tr><td>Unique Values:</td><td>${analysis.uniqueCount.toLocaleString()} (${formatPercentage(
            analysis.uniqueCount / analysis.total
          )})</td></tr>
        </table>
      </div>
      
      ${renderStatistics(analysis)}
      
      ${renderTopValues(analysis)}
      
      <div class="observablehq-field-analysis-section">
        <h4>Visualization Code</h4>
        <p class="observablehq-field-analysis-hint">Click "Copy" to copy the code to your clipboard.</p>
        
        <div class="observablehq-code-block">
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
          <pre><code class="observablehq-code-content">${escapeHtml(plotCode)}</code></pre>
        </div>
        
        <div class="observablehq-code-block">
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
          <pre><code class="observablehq-code-content">${escapeHtml(vegaLiteCode)}</code></pre>
        </div>
      </div>
    </div>
  `;

  const plotButton = container.querySelector(".observablehq-copy-button-plot");
  const vegaButton = container.querySelector(".observablehq-copy-button-vega");

  if (plotButton) {
    codeMap.set(plotButton, plotCode);
  }
  if (vegaButton) {
    codeMap.set(vegaButton, vegaLiteCode);
  }

  setupCloseButton(container);
  setupCopyButtons(container);

  return container;
}

function setupCloseButton(container) {
  const closeButton = container.querySelector(".observablehq-field-analysis-close");
  closeButton.addEventListener("click", (event) => {
    event.stopPropagation();
    container.remove();
  });
}

function setupCopyButtons(container) {
  const copyButtons = container.querySelectorAll(".observablehq-copy-button");
  copyButtons.forEach((button) => {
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

function renderStatistics(analysis) {
  const {statistics, inferredType} = analysis;

  if (!statistics || Object.keys(statistics).length === 0) {
    return "";
  }

  let statsHtml = "";

  if (inferredType === "number") {
    statsHtml = `
      <div class="observablehq-field-analysis-section">
        <h4>Numeric Statistics</h4>
        <table class="observablehq-field-analysis-table">
          <tr><td>Minimum:</td><td>${formatValue(statistics.min)}</td></tr>
          <tr><td>Maximum:</td><td>${formatValue(statistics.max)}</td></tr>
          <tr><td>Range:</td><td>${formatValue(statistics.range)}</td></tr>
          <tr><td>Mean:</td><td>${formatValue(statistics.mean)}</td></tr>
          <tr><td>Median:</td><td>${formatValue(statistics.median)}</td></tr>
          <tr><td>Std Deviation:</td><td>${formatValue(statistics.stdDev)}</td></tr>
          <tr><td>Sum:</td><td>${formatValue(statistics.sum)}</td></tr>
        </table>
      </div>
    `;
  } else if (inferredType === "date") {
    statsHtml = `
      <div class="observablehq-field-analysis-section">
        <h4>Date Statistics</h4>
        <table class="observablehq-field-analysis-table">
          <tr><td>Earliest:</td><td>${formatValue(statistics.min)}</td></tr>
          <tr><td>Latest:</td><td>${formatValue(statistics.max)}</td></tr>
        </table>
      </div>
    `;
  } else if (statistics.minLength !== undefined) {
    statsHtml = `
      <div class="observablehq-field-analysis-section">
        <h4>String Statistics</h4>
        <table class="observablehq-field-analysis-table">
          <tr><td>Min Length:</td><td>${statistics.minLength}</td></tr>
          <tr><td>Max Length:</td><td>${statistics.maxLength}</td></tr>
          <tr><td>Avg Length:</td><td>${statistics.avgLength.toFixed(1)}</td></tr>
        </table>
      </div>
    `;
  }

  return statsHtml;
}

function renderTopValues(analysis) {
  const {topValues, uniqueCount} = analysis;

  if (!topValues || topValues.length === 0) {
    return `
      <div class="observablehq-field-analysis-section">
        <h4>Top Values</h4>
        <div class="observablehq-field-analysis-empty">
          <p>No non-null values to display.</p>
        </div>
      </div>
    `;
  }

  const maxCount = topValues[0].count;

  let topValuesHtml = `
    <div class="observablehq-field-analysis-section">
      <h4>Top Values (${Math.min(10, uniqueCount)} of ${uniqueCount})</h4>
      <div class="observablehq-top-values">
  `;

  topValues.forEach((item, index) => {
    const percentage = (item.count / maxCount) * 100;
    const isLast = index === topValues.length - 1;
    topValuesHtml += `
      <div class="observablehq-top-value-item ${isLast ? "last" : ""}">
        <div class="observablehq-top-value-label">
          <span class="observablehq-top-value-name" title="${escapeHtml(String(item.value))}">${formatValue(
            item.value
          )}</span>
          <span class="observablehq-top-value-count">${item.count.toLocaleString()} (${formatPercentage(
            item.percentage
          )})</span>
        </div>
        <div class="observablehq-top-value-bar" title="${item.count.toLocaleString()} occurrences">
          <div class="observablehq-top-value-bar-fill" style="width: ${percentage}%"></div>
        </div>
      </div>
    `;
  });

  topValuesHtml += `
      </div>
    </div>
  `;

  return topValuesHtml;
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
