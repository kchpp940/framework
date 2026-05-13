export function isStructuredData(value) {
  if (!value) return false;

  if (Array.isArray(value)) {
    if (value.length === 0) return false;
    const firstItem = value[0];
    return firstItem && typeof firstItem === "object" && !Array.isArray(firstItem);
  }

  return false;
}

export function discoverStructuredDataVariables(globalScope) {
  const variables = [];

  if (!globalScope) return variables;

  for (const [name, value] of Object.entries(globalScope)) {
    if (isStructuredData(value)) {
      variables.push({
        name,
        value,
        rowCount: value.length,
        fieldCount: getFieldCount(value)
      });
    }
  }

  return variables.sort((a, b) => b.rowCount - a.rowCount);
}

function getFieldCount(data) {
  if (!data || !Array.isArray(data) || data.length === 0) return 0;

  if (data.columns) {
    return data.columns.length;
  }

  const firstRow = data[0];
  if (firstRow && typeof firstRow === "object") {
    return Object.keys(firstRow).length;
  }

  return 0;
}

export function createVariableDiscoveryPanel(variables, onSelect) {
  const container = document.createElement("div");
  container.className = "observablehq-variable-discovery-panel";

  if (variables.length === 0) {
    container.innerHTML = `
      <div class="observablehq-variable-discovery-header">
        <h3>Data Variables</h3>
        <button class="observablehq-variable-discovery-close" title="Close">×</button>
      </div>
      <div class="observablehq-variable-discovery-content">
        <div class="observablehq-variable-discovery-empty">
          <p>No structured data variables found.</p>
          <p class="observablehq-variable-discovery-hint">Define a variable containing an array of objects.</p>
        </div>
      </div>
    `;
    setupCloseButton(container);
    return container;
  }

  container.innerHTML = `
    <div class="observablehq-variable-discovery-header">
      <h3>Data Variables</h3>
      <button class="observablehq-variable-discovery-close" title="Close">×</button>
    </div>
    <div class="observablehq-variable-discovery-content">
      <p class="observablehq-variable-discovery-hint">
        Found ${variables.length} structured data variable${variables.length > 1 ? "s" : ""}
      </p>
      <div class="observablehq-variable-list">
        ${variables
          .map(
            (variable) => `
          <button 
            class="observablehq-variable-item" 
            data-variable="${variable.name}"
          >
            <div class="observablehq-variable-name">${variable.name}</div>
            <div class="observablehq-variable-info">
              ${variable.rowCount} rows × ${variable.fieldCount} fields
            </div>
          </button>
        `
          )
          .join("")}
      </div>
    </div>
  `;

  setupCloseButton(container);
  setupVariableSelection(container, variables, onSelect);

  return container;
}

function setupCloseButton(container) {
  const closeButton = container.querySelector(".observablehq-variable-discovery-close");
  if (closeButton) {
    closeButton.addEventListener("click", (event) => {
      event.stopPropagation();
      container.remove();
    });
  }
}

function setupVariableSelection(container, variables, onSelect) {
  const variableButtons = container.querySelectorAll(".observablehq-variable-item");

  variableButtons.forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();

      const variableName = button.dataset.variable;
      const variable = variables.find((v) => v.name === variableName);

      if (variable && onSelect) {
        onSelect(variable);
      }

      container.remove();
    });
  });
}
