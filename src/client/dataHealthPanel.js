import {dataHealth} from "observablehq:stdlib";

let dataHealthPanel = null;
let dataQualityAlert = null;
let isPanelOpen = false;

export function initDataHealthPanel() {
  if (document.getElementById("observablehq-data-health-panel")) return;

  createDataHealthToggle();
  createDataHealthPanel();
  createDataQualityAlert();

  window.addEventListener("data-health-updated", () => {
    updateDataHealthPanel();
    checkDataQualityIssues();
  });

  document.addEventListener("DOMContentLoaded", () => {
    updateDataHealthPanel();
    checkDataQualityIssues();
  });
}

function createDataHealthToggle() {
  const toggle = document.createElement("button");
  toggle.id = "observablehq-data-health-toggle";
  toggle.className = "observablehq-data-health-toggle";
  toggle.title = "数据源健康面板";
  toggle.innerHTML = `
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <path d="M3 3v18h18"/>
      <path d="M18 17l-3-3-4 4-5-5"/>
      <circle cx="9" cy="9" r="2"/>
      <circle cx="15" cy="6" r="2"/>
    </svg>
    <span id="observablehq-data-health-badge" class="observablehq-data-health-badge" style="display: none;">0</span>
  `;
  toggle.onclick = toggleDataHealthPanel;
  document.body.appendChild(toggle);
}

function createDataHealthPanel() {
  const panel = document.createElement("div");
  panel.id = "observablehq-data-health-panel";
  panel.className = "observablehq-data-health-panel";
  panel.innerHTML = `
    <div class="observablehq-data-health-header">
      <h3>数据源健康面板</h3>
      <button class="observablehq-data-health-close" title="关闭">×</button>
    </div>
    <div class="observablehq-data-health-summary">
      <div class="observablehq-data-health-summary-item">
        <span class="observablehq-data-health-label">数据源总数</span>
        <span id="observablehq-data-health-count" class="observablehq-data-health-value">0</span>
      </div>
      <div class="observablehq-data-health-summary-item">
        <span class="observablehq-data-health-label">存在警告</span>
        <span id="observablehq-data-health-warnings" class="observablehq-data-health-value observablehq-data-health-warning">0</span>
      </div>
      <div class="observablehq-data-health-summary-item">
        <span class="observablehq-data-health-label">存在错误</span>
        <span id="observablehq-data-health-errors" class="observablehq-data-health-value observablehq-data-health-error">0</span>
      </div>
    </div>
    <div id="observablehq-data-health-list" class="observablehq-data-health-list">
      <div class="observablehq-data-health-empty">
        <p>暂无加载的数据源</p>
        <p class="observablehq-data-health-empty-hint">当页面加载 CSV、JSON、XLSX、Parquet 等数据文件时，这里将显示健康状态信息</p>
      </div>
    </div>
  `;
  document.body.appendChild(panel);

  panel.querySelector(".observablehq-data-health-close").onclick = () => {
    isPanelOpen = false;
    panel.classList.remove("observablehq-data-health-open");
  };

  dataHealthPanel = panel;
}

function createDataQualityAlert() {
  const alert = document.createElement("div");
  alert.id = "observablehq-data-quality-alert";
  alert.className = "observablehq-data-quality-alert";
  alert.style.display = "none";
  document.body.appendChild(alert);
  dataQualityAlert = alert;
}

function toggleDataHealthPanel() {
  if (!dataHealthPanel) return;
  isPanelOpen = !isPanelOpen;
  if (isPanelOpen) {
    dataHealthPanel.classList.add("observablehq-data-health-open");
    updateDataHealthPanel();
  } else {
    dataHealthPanel.classList.remove("observablehq-data-health-open");
  }
}

function formatFileSize(bytes) {
  if (bytes === 0 || bytes === undefined) return "未知";
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(2) + " MB";
  return (bytes / (1024 * 1024 * 1024)).toFixed(2) + " GB";
}

function formatTime(ms) {
  if (ms === undefined) return "未知";
  if (ms < 1000) return ms.toFixed(0) + " ms";
  return (ms / 1000).toFixed(2) + " s";
}

function formatDate(timestamp) {
  if (!timestamp) return "未知";
  const date = new Date(timestamp);
  return date.toLocaleString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function getFileTypeIcon(type) {
  const icons = {
    csv: "📊",
    json: "📄",
    xlsx: "📗",
    parquet: "📦",
    arrow: "🏹",
    tsv: "📊"
  };
  return icons[type?.toLowerCase()] || "📁";
}

function updateDataHealthPanel() {
  if (!dataHealthPanel) return;

  const listContainer = dataHealthPanel.querySelector("#observablehq-data-health-list");
  const countElement = dataHealthPanel.querySelector("#observablehq-data-health-count");
  const warningsElement = dataHealthPanel.querySelector("#observablehq-data-health-warnings");
  const errorsElement = dataHealthPanel.querySelector("#observablehq-data-health-errors");
  const badgeElement = document.getElementById("observablehq-data-health-badge");

  const healthEntries = Array.from(dataHealth.entries());
  const totalCount = healthEntries.length;
  let warningCount = 0;
  let errorCount = 0;

  countElement.textContent = totalCount;

  if (totalCount === 0) {
    listContainer.innerHTML = `
      <div class="observablehq-data-health-empty">
        <p>暂无加载的数据源</p>
        <p class="observablehq-data-health-empty-hint">当页面加载 CSV、JSON、XLSX、Parquet 等数据文件时，这里将显示健康状态信息</p>
      </div>
    `;
    warningsElement.textContent = "0";
    errorsElement.textContent = "0";
    badgeElement.style.display = "none";
    return;
  }

  let html = "";
  for (const [href, health] of healthEntries) {
    const hasWarnings = health.warnings && health.warnings.length > 0;
    const hasError = health.error;

    if (hasWarnings) warningCount += health.warnings.length;
    if (hasError) errorCount++;

    const statusClass = hasError
      ? "observablehq-data-health-error"
      : hasWarnings
      ? "observablehq-data-health-warning"
      : "observablehq-data-health-ok";

    html += `
      <div class="observablehq-data-health-item ${statusClass}">
        <div class="observablehq-data-health-item-header">
          <span class="observablehq-data-health-icon">${getFileTypeIcon(health.type)}</span>
          <div class="observablehq-data-health-item-title">
            <div class="observablehq-data-health-item-name">${health.name || href.split("/").pop()}</div>
            <div class="observablehq-data-health-item-type">${health.type?.toUpperCase() || "未知类型"}</div>
          </div>
          <div class="observablehq-data-health-item-status">
            ${hasError ? "❌ 错误" : hasWarnings ? "⚠️ 警告" : "✅ 正常"}
          </div>
        </div>
        <div class="observablehq-data-health-item-details">
          <div class="observablehq-data-health-detail">
            <span class="observablehq-data-health-detail-label">文件大小</span>
            <span class="observablehq-data-health-detail-value">${formatFileSize(health.size)}</span>
          </div>
          <div class="observablehq-data-health-detail">
            <span class="observablehq-data-health-detail-label">字段数量</span>
            <span class="observablehq-data-health-detail-value">${
              health.fieldCount !== undefined ? health.fieldCount : "未知"
            }</span>
          </div>
          <div class="observablehq-data-health-detail">
            <span class="observablehq-data-health-detail-label">行数估算</span>
            <span class="observablehq-data-health-detail-value">${
              health.rowCount !== undefined ? health.rowCount.toLocaleString() : "未知"
            }</span>
          </div>
          <div class="observablehq-data-health-detail">
            <span class="observablehq-data-health-detail-label">解析耗时</span>
            <span class="observablehq-data-health-detail-value">${formatTime(health.parseTime)}</span>
          </div>
          <div class="observablehq-data-health-detail">
            <span class="observablehq-data-health-detail-label">最后更新</span>
            <span class="observablehq-data-health-detail-value">${formatDate(health.lastModified)}</span>
          </div>
        </div>
        ${
          health.fields && health.fields.length > 0
            ? `
          <div class="observablehq-data-health-item-fields">
            <div class="observablehq-data-health-fields-label">字段列表:</div>
            <div class="observablehq-data-health-fields-list">
              ${health.fields
                .slice(0, 10)
                .map((f) => `<span class="observablehq-data-health-field-tag">${f}</span>`)
                .join("")}
              ${
                health.fields.length > 10
                  ? `<span class="observablehq-data-health-field-more">+${health.fields.length - 10} 更多</span>`
                  : ""
              }
            </div>
          </div>
        `
            : ""
        }
        ${
          hasError
            ? `
          <div class="observablehq-data-health-item-error">
            <div class="observablehq-data-health-error-label">错误信息:</div>
            <div class="observablehq-data-health-error-message">${health.error}</div>
          </div>
        `
            : ""
        }
        ${
          hasWarnings
            ? `
          <div class="observablehq-data-health-item-warnings">
            <div class="observablehq-data-health-warnings-label">⚠️ 潜在异常 (${health.warnings.length}个):</div>
            <ul class="observablehq-data-health-warnings-list">
              ${health.warnings.map((w) => `<li>${w}</li>`).join("")}
            </ul>
          </div>
        `
            : ""
        }
      </div>
    `;
  }

  listContainer.innerHTML = html;
  warningsElement.textContent = warningCount;
  errorsElement.textContent = errorCount;

  if (warningCount > 0 || errorCount > 0) {
    badgeElement.textContent = warningCount + errorCount;
    badgeElement.style.display = "inline-flex";
    badgeElement.className =
      "observablehq-data-health-badge " +
      (errorCount > 0 ? "observablehq-data-health-error" : "observablehq-data-health-warning");
  } else {
    badgeElement.style.display = "none";
  }
}

function checkDataQualityIssues() {
  if (!dataQualityAlert) return;

  const healthEntries = Array.from(dataHealth.entries());
  const criticalIssues = [];

  for (const [, health] of healthEntries) {
    if (health.error) {
      criticalIssues.push(`❌ ${health.name}: ${health.error}`);
    } else if (health.warnings && health.warnings.length > 0) {
      for (const warning of health.warnings) {
        if (warning.includes("为空") || warning.includes("缺失值") || warning.includes("重复列名")) {
          criticalIssues.push(`⚠️ ${health.name}: ${warning}`);
        }
      }
    }
  }

  if (criticalIssues.length > 0) {
    showDataQualityAlert(criticalIssues);
  }
}

function showDataQualityAlert(issues) {
  if (!dataQualityAlert) return;

  const isError = issues.some((i) => i.startsWith("❌"));

  dataQualityAlert.className = `observablehq-data-quality-alert ${
    isError ? "observablehq-data-health-error" : "observablehq-data-health-warning"
  }`;
  dataQualityAlert.innerHTML = `
    <div class="observablehq-data-quality-alert-content">
      <strong>${isError ? "数据错误" : "数据质量提示"}</strong>
      <ul>
        ${issues
          .slice(0, 3)
          .map((i) => `<li>${i}</li>`)
          .join("")}
        ${issues.length > 3 ? `<li>... 还有 ${issues.length - 3} 个问题</li>` : ""}
      </ul>
    </div>
    <div class="observablehq-data-quality-alert-actions">
      <button class="observablehq-data-quality-alert-view" onclick="document.getElementById('observablehq-data-health-toggle').click()">查看详情</button>
      <button class="observablehq-data-quality-alert-dismiss" onclick="this.closest('.observablehq-data-quality-alert').style.display='none'">关闭</button>
    </div>
  `;
  dataQualityAlert.style.display = "flex";

  setTimeout(() => {
    if (dataQualityAlert.style.display !== "none") {
      dataQualityAlert.style.opacity = "0";
      setTimeout(() => {
        dataQualityAlert.style.display = "none";
        dataQualityAlert.style.opacity = "1";
      }, 300);
    }
  }, 10000);
}

document.addEventListener("DOMContentLoaded", initDataHealthPanel);

if (document.readyState === "complete" || document.readyState === "interactive") {
  initDataHealthPanel();
}
