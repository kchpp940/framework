import {Inspector} from "observablehq:runtime";
import {LazyData, isLazyData, summarizeData} from "observablehq:stdlib";

const MAX_ITEMS_LAZY = 500;
const HIGH_RISK_THRESHOLD = 5000;

function isLargeData(data) {
  if (data === null || data === undefined) return false;
  if (isLazyData(data)) return true;
  if (Array.isArray(data)) {
    return data.length > MAX_ITEMS_LAZY;
  }
  if (typeof data === "object") {
    try {
      const keys = Object.keys(data);
      return keys.length > MAX_ITEMS_LAZY;
    } catch {
      return false;
    }
  }
  if (typeof data === "string") {
    return data.length > 10000;
  }
  return false;
}

function isHighRisk(value) {
  if (!isLazyData(value)) return false;

  const summary = value.summary;
  if (summary.type === "array" && typeof summary.totalCount === "number") {
    return summary.totalCount > HIGH_RISK_THRESHOLD;
  }
  if (summary.type === "object" && typeof summary.totalCount === "number") {
    return summary.totalCount > HIGH_RISK_THRESHOLD;
  }
  if (summary.totalCount === "1000+") {
    return true;
  }
  if (value.fileSize && value.fileSize > 1024 * 1024) {
    return true;
  }
  return false;
}

function formatFileSize(bytes) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

async function yieldToMain() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

async function renderInspectorInChunks(container, value) {
  await yieldToMain();

  if (!isLargeData(value)) {
    const inspector = document.createElement("div");
    new Inspector(inspector).fulfilled(value);
    container.innerHTML = "";
    container.appendChild(inspector);
    return;
  }

  const inspector = document.createElement("div");
  container.innerHTML = "";
  container.appendChild(inspector);

  await yieldToMain();

  new Inspector(inspector).fulfilled(value);
}

function getSummaryInfo(value) {
  if (isLazyData(value)) {
    const summary = value.summary;
    if (value._dsvInfo) {
      return {
        type: "dsv",
        dsvInfo: value._dsvInfo,
        summary,
        preview: value.preview,
        fileName: value.fileName,
        fileSize: value.fileSize
      };
    }
    return {
      type: summary.type,
      totalCount: summary.totalCount,
      isTruncated: summary.isTruncated,
      preview: value.preview,
      fileName: value.fileName,
      fileSize: value.fileSize
    };
  }

  const summary = summarizeData(value);
  return {
    type: summary.type,
    totalCount: summary.length || summary.keys || 0,
    preview: null
  };
}

function createRiskWarningDialog(highRiskInfo, onConfirm, onCancel) {
  const dialog = document.createElement("div");
  dialog.className = "observablehq--risk-dialog";
  dialog.style.position = "fixed";
  dialog.style.top = "0";
  dialog.style.left = "0";
  dialog.style.width = "100%";
  dialog.style.height = "100%";
  dialog.style.backgroundColor = "rgba(0, 0, 0, 0.5)";
  dialog.style.display = "flex";
  dialog.style.alignItems = "center";
  dialog.style.justifyContent = "center";
  dialog.style.zIndex = "9999";
  dialog.style.fontFamily = "var(--sans-serif-font)";

  const box = document.createElement("div");
  box.style.backgroundColor = "var(--theme-background)";
  box.style.border = "1px solid var(--theme-foreground-muted)";
  box.style.borderRadius = "8px";
  box.style.padding = "24px";
  box.style.maxWidth = "500px";
  box.style.boxShadow = "0 4px 20px rgba(0, 0, 0, 0.3)";

  const title = document.createElement("h3");
  title.textContent = "⚠️ High Risk Data Expansion";
  title.style.margin = "0 0 16px 0";
  title.style.color = "var(--syntax-keyword)";
  title.style.fontSize = "18px";

  const description = document.createElement("p");
  description.innerHTML = `
    You are about to load and display a large dataset:<br><br>
    <strong>${highRiskInfo.fileName || "Large data"}</strong><br>
    ${highRiskInfo.fileSize ? `Size: ${formatFileSize(highRiskInfo.fileSize)}<br>` : ""}
    ${highRiskInfo.totalCount ? `Items: ${String(highRiskInfo.totalCount)}<br>` : ""}
    <br>
    <span style="color: var(--syntax-keyword); font-weight: bold;">
      Warning: This may cause your browser to freeze or become unresponsive.
    </span>
    <br><br>
    Consider using <code>.json({full: true})</code> in your notebook code instead.
  `;
  description.style.margin = "0 0 20px 0";
  description.style.lineHeight = "1.6";
  description.style.color = "var(--theme-foreground)";
  description.style.fontSize = "14px";

  const buttonContainer = document.createElement("div");
  buttonContainer.style.display = "flex";
  buttonContainer.style.gap = "12px";
  buttonContainer.style.justifyContent = "flex-end";

  const cancelBtn = document.createElement("button");
  cancelBtn.textContent = "Cancel";
  cancelBtn.style.padding = "8px 16px";
  cancelBtn.style.border = "1px solid var(--theme-foreground-muted)";
  cancelBtn.style.backgroundColor = "var(--theme-background)";
  cancelBtn.style.borderRadius = "4px";
  cancelBtn.style.cursor = "pointer";
  cancelBtn.style.fontSize = "14px";

  const confirmBtn = document.createElement("button");
  confirmBtn.textContent = "Expand Anyway";
  confirmBtn.style.padding = "8px 16px";
  confirmBtn.style.backgroundColor = "var(--syntax-keyword)";
  confirmBtn.style.color = "white";
  confirmBtn.style.border = "none";
  confirmBtn.style.borderRadius = "4px";
  confirmBtn.style.cursor = "pointer";
  confirmBtn.style.fontSize = "14px";

  cancelBtn.addEventListener("click", () => {
    dialog.remove();
    if (onCancel) onCancel();
  });

  confirmBtn.addEventListener("click", () => {
    dialog.remove();
    if (onConfirm) onConfirm();
  });

  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) {
      dialog.remove();
      if (onCancel) onCancel();
    }
  });

  buttonContainer.appendChild(cancelBtn);
  buttonContainer.appendChild(confirmBtn);
  box.appendChild(title);
  box.appendChild(description);
  box.appendChild(buttonContainer);
  dialog.appendChild(box);

  document.body.appendChild(dialog);

  return {
    close: () => dialog.remove()
  };
}

function createLazySummaryNode(value, fullValueGetter) {
  const container = document.createElement("div");
  container.className = "observablehq--data-summary";

  const info = getSummaryInfo(value);
  const isLazy = isLazyData(value);
  const highRisk = isHighRisk(value);

  const header = document.createElement("div");
  header.className = "observablehq--summary-header";
  header.style.cursor = "pointer";
  header.style.userSelect = "none";

  const caret = document.createElement("span");
  caret.className = "observablehq--caret";
  caret.textContent = "▶";
  caret.style.display = "inline-block";
  caret.style.transition = "transform 0.15s";

  const label = document.createElement("span");
  label.className = "observablehq--summary-label";
  label.style.fontFamily = "var(--monospace-font)";

  let labelText = "";
  if (info.type === "dsv") {
    const dsvInfo = info.dsvInfo;
    labelText = `DSV (${dsvInfo.delimiter === "," ? "CSV" : "TSV"}) - ${dsvInfo.totalRows.toLocaleString()} rows`;
  } else if (info.type === "array") {
    labelText = `Array(${String(info.totalCount).toLocaleString()})`;
  } else if (info.type === "object") {
    labelText = `Object { ${String(info.totalCount).toLocaleString()} key${info.totalCount !== 1 ? "s" : ""} }`;
  } else if (info.type === "string") {
    labelText = `String(${String(info.totalCount).toLocaleString()})`;
  } else {
    labelText = `${info.type}`;
  }
  label.textContent = labelText;

  const hint = document.createElement("span");
  hint.className = "observablehq--summary-hint";
  hint.style.color = "var(--theme-foreground-muted)";
  hint.style.marginLeft = "8px";
  hint.style.fontSize = "0.9em";

  if (info.type === "dsv") {
    const dsvInfo = info.dsvInfo;
    hint.textContent = dsvInfo.isTruncated
      ? `Showing first ${dsvInfo.previewedRows} rows. Click to expand.`
      : `Showing all ${dsvInfo.previewedRows} rows.`;
  } else if (info.isTruncated) {
    if (highRisk) {
      hint.innerHTML = '<span style="color: var(--syntax-keyword);">⚠️ High risk</span> - showing preview.';
    } else {
      hint.textContent = "Large data - showing preview. Click to expand.";
    }
  } else if (isLazy) {
    const previewCount = info.preview ? info.preview.length : 0;
    if (highRisk) {
      hint.innerHTML = `<span style="color: var(--syntax-keyword);">⚠️ High risk</span> - showing ${previewCount} preview items.`;
    } else {
      hint.textContent = `Lazy loaded - showing ${previewCount} preview items. Click to expand.`;
    }
  } else {
    hint.textContent = "Click to expand (may be slow for large data).";
  }

  header.appendChild(caret);
  header.appendChild(label);
  header.appendChild(hint);

  const previewContainer = document.createElement("div");
  previewContainer.className = "observablehq--summary-preview";
  previewContainer.style.marginLeft = "16px";
  previewContainer.style.marginTop = "8px";
  previewContainer.style.opacity = "0.85";

  if (info.preview && info.preview.length > 0) {
    const previewInspector = document.createElement("div");
    new Inspector(previewInspector).fulfilled(info.preview);
    previewContainer.appendChild(previewInspector);
  }

  const content = document.createElement("div");
  content.className = "observablehq--summary-content";
  content.style.display = "none";
  content.style.marginLeft = "16px";
  content.style.marginTop = "8px";

  let isExpanded = false;
  let isLoading = false;

  const doExpand = async () => {
    if (isLoading || isExpanded) return;

    isLoading = true;
    caret.style.transform = "rotate(90deg)";
    hint.textContent = "Loading...";
    hint.style.color = "var(--theme-foreground-muted)";
    previewContainer.style.display = "none";

    try {
      let valueToRender;

      if (isLazyData(value)) {
        if (!value.isLoaded) {
          hint.textContent = "Loading full data...";
          await yieldToMain();
          valueToRender = await value.load();
        } else {
          valueToRender = await value.load();
        }
        hint.textContent = "Rendering...";
      } else {
        valueToRender = fullValueGetter ? await fullValueGetter() : value;
      }

      await renderInspectorInChunks(content, valueToRender);
      content.style.display = "block";
      hint.style.display = "none";
      isExpanded = true;
    } catch (error) {
      console.error("Error expanding lazy data:", error);
      hint.textContent = "Error loading data";
      hint.style.color = "var(--syntax-keyword)";
      caret.style.transform = "rotate(0deg)";
      previewContainer.style.display = "block";
    } finally {
      isLoading = false;
    }
  };

  const collapse = () => {
    if (!isExpanded) return;
    caret.style.transform = "rotate(0deg)";
    content.style.display = "none";
    content.innerHTML = "";
    hint.style.display = "inline";
    previewContainer.style.display = "block";
    isExpanded = false;
  };

  const expand = () => {
    if (isLoading || isExpanded) return;

    if (highRisk && isLazy) {
      let currentDialog = createRiskWarningDialog(
        info,
        () => {
          currentDialog = null;
          doExpand();
        },
        () => {
          currentDialog = null;
          caret.style.transform = "rotate(0deg)";
        }
      );
      caret.style.transform = "rotate(90deg)";
      void currentDialog;
    } else {
      doExpand();
    }
  };

  header.addEventListener("click", () => {
    if (isExpanded) {
      collapse();
    } else {
      expand();
    }
  });

  container.appendChild(header);
  container.appendChild(previewContainer);
  container.appendChild(content);

  return {
    node: container,
    expand: doExpand,
    collapse,
    isExpanded: () => isExpanded,
    isHighRisk: highRisk
  };
}

function createLazyInspector(value) {
  const node = document.createElement("div");
  node.className = "observablehq--lazy-inspector";

  if (isLazyData(value) || isLargeData(value)) {
    const {node: summaryNode, expand} = createLazySummaryNode(value);
    node.appendChild(summaryNode);
    node._lazyExpand = expand;
    node._isLazy = true;
  } else {
    new Inspector(node).fulfilled(value);
    node._isLazy = false;
  }

  return node;
}

export function inspect(value, expanded) {
  const node = document.createElement("div");

  const lazyInspector = createLazyInspector(value);
  node.appendChild(lazyInspector);

  if (expanded && lazyInspector._lazyExpand) {
    lazyInspector._lazyExpand();
  }

  return node;
}

export function inspectError(value) {
  const node = document.createElement("div");
  new Inspector(node).rejected(value);
  node.classList.add("observablehq--error");
  return node;
}

export {isLazyData, LazyData, summarizeData, isHighRisk};
