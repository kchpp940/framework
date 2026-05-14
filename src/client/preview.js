import {FileAttachment, registerFile} from "observablehq:stdlib";
import {main, runtime, undefine} from "./main.js";
import {findLoading, findRoots, registerRoot} from "./main.js";
import {enableCopyButtons} from "./pre.js";

export * from "./index.js";

let minReopenDelay = 1000;
let maxReopenDelay = 30000;
let reopenDelay = minReopenDelay;
let reopenDecay = 1.5; // exponential backoff factor

const diagnostics = new Map();

function formatDiagnostic(diagnostic) {
  const timestamp = new Date(diagnostic.timestamp).toISOString();
  const prefix = `[${diagnostic.severity.toUpperCase()}] [${diagnostic.category}]`;
  let result = `${prefix} ${diagnostic.message}\n`;

  if (diagnostic.location) {
    result += `  Location: ${diagnostic.location.file || diagnostic.location.path || "unknown"}`;
    if (diagnostic.location.line !== undefined) {
      result += `:${diagnostic.location.line}`;
      if (diagnostic.location.column !== undefined) {
        result += `:${diagnostic.location.column}`;
      }
    }
    result += "\n";
  }

  if (diagnostic.details) {
    result += `  Details: ${diagnostic.details}\n`;
  }

  if (diagnostic.suggestion) {
    result += `  Suggestion: ${diagnostic.suggestion}\n`;
  }

  if (diagnostic.stack) {
    result += `  Stack: ${diagnostic.stack}\n`;
  }

  result += `  Time: ${timestamp}`;
  return result;
}

function handleDiagnostic(diagnostic) {
  diagnostics.set(diagnostic.id, diagnostic);
  
  const formatted = formatDiagnostic(diagnostic);
  
  switch (diagnostic.severity) {
    case "error":
      console.error(formatted);
      break;
    case "warning":
      console.warn(formatted);
      break;
    case "info":
      console.info(formatted);
      break;
    default:
      console.log(formatted);
  }

  showDiagnosticUI(diagnostic);
}

function showDiagnosticUI(diagnostic) {
  let panel = document.getElementById("observablehq-diagnostics");
  if (!panel) {
    panel = document.createElement("div");
    panel.id = "observablehq-diagnostics";
    panel.style.cssText = `
      position: fixed;
      bottom: 0;
      left: 0;
      right: 0;
      max-height: 40vh;
      overflow-y: auto;
      background: #1e1e1e;
      color: #d4d4d4;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      font-size: 13px;
      border-top: 1px solid #333;
      z-index: 99999;
      box-shadow: 0 -2px 10px rgba(0,0,0,0.3);
    `;
    document.body.appendChild(panel);
  }

  const severityColors = {
    error: "#f48771",
    warning: "#cca700",
    info: "#75beff"
  };

  const categoryLabels = {
    config: "配置问题",
    dependency: "依赖问题",
    page: "页面问题",
    runtime: "运行时问题",
    startup: "启动问题",
    "hot-reload": "热更新问题",
    "module-load": "模块加载问题",
    "style-inject": "样式注入问题"
  };

  const item = document.createElement("div");
  item.style.cssText = `
    padding: 8px 12px;
    border-bottom: 1px solid #333;
    cursor: pointer;
  `;
  item.innerHTML = `
    <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px;">
      <span style="color: ${severityColors[diagnostic.severity] || severityColors.info}; font-weight: 600;">
        ${diagnostic.severity.toUpperCase()}
      </span>
      <span style="color: #858585; padding: 2px 6px; background: #2d2d2d; border-radius: 3px; font-size: 11px;">
        ${categoryLabels[diagnostic.category] || diagnostic.category}
      </span>
      <span style="color: #6e6e6e; font-size: 11px;">
        ${new Date(diagnostic.timestamp).toLocaleTimeString()}
      </span>
    </div>
    <div style="color: #d4d4d4; margin-bottom: 4px;">
      ${diagnostic.message}
    </div>
    ${diagnostic.location ? `<div style="color: #858585; font-size: 12px;">
      位置: ${diagnostic.location.file || diagnostic.location.path || "未知"}${diagnostic.location.line !== undefined ? `:${diagnostic.location.line}` : ""}
    </div>` : ""}
    ${diagnostic.suggestion ? `<div style="color: #4ec9b0; font-size: 12px; margin-top: 4px;">
      💡 ${diagnostic.suggestion}
    </div>` : ""}
  `;

  item.addEventListener("click", () => {
    if (item.getAttribute("data-expanded") === "true") {
      item.setAttribute("data-expanded", "false");
      const details = item.querySelector(".diagnostic-details");
      if (details) details.remove();
    } else {
      item.setAttribute("data-expanded", "true");
      const details = document.createElement("div");
      details.className = "diagnostic-details";
      details.style.cssText = `
        margin-top: 8px;
        padding: 8px;
        background: #2d2d2d;
        border-radius: 4px;
        font-family: monospace;
        font-size: 12px;
        white-space: pre-wrap;
        word-break: break-all;
      `;
      details.textContent = formatDiagnostic(diagnostic);
      item.appendChild(details);
    }
  });

  panel.insertBefore(item, panel.firstChild);

  const maxItems = 50;
  while (panel.children.length > maxItems) {
    panel.removeChild(panel.lastChild);
  }
}

function clearDiagnostics(category) {
  if (category) {
    for (const [id, diagnostic] of diagnostics) {
      if (diagnostic.category === category) {
        diagnostics.delete(id);
      }
    }
  } else {
    diagnostics.clear();
  }

  const panel = document.getElementById("observablehq-diagnostics");
  if (panel) {
    if (category) {
      const items = panel.querySelectorAll("div");
      items.forEach(item => {
        const text = item.textContent || "";
        if (text.includes(category)) {
          item.remove();
        }
      });
    } else {
      panel.remove();
    }
  }
}

export function open({hash, eval: compile} = {}) {
  let opened = false;
  const socket = new WebSocket(
    Object.assign(new URL("/_observablehq", location.href), {
      protocol: location.protocol === "https:" ? "wss" : "ws"
    })
  );

  socket.onopen = () => {
    console.info("socket open");
    opened = true;
    send({type: "hello", path: location.pathname, hash});
  };

  socket.onmessage = async (event) => {
    const message = JSON.parse(event.data);
    console.info("↓", message);
    switch (message.type) {
      case "welcome": {
        reopenDelay = minReopenDelay; // reset on successful connection
        break;
      }
      case "reload": {
        location.reload();
        break;
      }
      case "diagnostic": {
        handleDiagnostic(message.diagnostic);
        break;
      }
      case "clear": {
        clearDiagnostics(message.category);
        break;
      }
      case "update": {
        const root = document.querySelector("main");
        if (message.hash.previous !== hash) {
          console.log("contents out of sync");
          location.reload();
          break;
        }
        hash = message.hash.current;
        let offset = 0;
        const addedCells = new Map();
        const removedCells = new Map();
        for (const {type, oldPos, items} of message.html) {
          switch (type) {
            case "add": {
              for (const item of items) {
                const pos = oldPos + offset;
                if (pos < root.childNodes.length) {
                  const child = root.childNodes[pos];
                  if (item.type === 1) {
                    if (child.nodeType === 1) {
                      child.insertAdjacentHTML("beforebegin", item.value);
                    } else {
                      root.insertAdjacentHTML("beforeend", item.value);
                      root.insertBefore(root.lastChild, child);
                    }
                  } else if (item.type === 3) {
                    root.insertBefore(document.createTextNode(item.value), child);
                  } else if (item.type === 8) {
                    root.insertBefore(document.createComment(item.value), child);
                  }
                } else {
                  if (item.type === 1) {
                    root.insertAdjacentHTML("beforeend", item.value);
                  } else if (item.type === 3) {
                    root.appendChild(document.createTextNode(item.value));
                  } else if (item.type === 8) {
                    root.appendChild(document.createComment(item.value));
                  }
                }
                indexCells(addedCells, root.childNodes[pos]);
                ++offset;
              }
              break;
            }
            case "remove": {
              let removes = 0;
              for (let i = 0; i < items.length; ++i) {
                const pos = oldPos + offset;
                if (pos < root.childNodes.length) {
                  const child = root.childNodes[pos];
                  indexCells(removedCells, child);
                  child.remove();
                  ++removes;
                } else {
                  console.error(`remove out of range: ${pos} ≮ ${root.childNodes.length}`);
                }
              }
              offset -= removes;
              break;
            }
          }
        }
        for (const id of message.code.removed) {
          undefine(id);
        }
        for (const [id, removed] of removedCells) {
          if (!addedCells.has(id)) {
            registerRoot(id, null);
          } else {
            replaceRoot(addedCells.get(id), removed);
          }
        }
        for (const [id, root] of addedCells) {
          if (!removedCells.has(id)) {
            registerRoot(id, root);
          }
        }
        for (const body of message.code.added) {
          compile(body);
        }
        for (const name of message.files.removed) {
          registerFile(name, null);
        }
        for (const file of message.files.added) {
          registerFile(file.name, file);
        }
        if (message.tables.removed.length || message.tables.added.length) {
          const {registerTable} = await import("npm:@observablehq/duckdb");
          for (const name of message.tables.removed) {
            registerTable(name, null);
          }
          for (const table of message.tables.added) {
            registerTable(table.name, !/^(\w+:|#)/.test(table.path) ? FileAttachment(table.path) : table.path);
          }
        }
        if (message.tables.removed.length || message.tables.added.length) {
          const sql = main._resolve("sql");
          runtime._updates.add(sql); // re-evaluate sql code
          runtime._compute();
          const vg = runtime._builtin._resolve("vg");
          vg.define("vg", [], vg._definition); // reload vgplot, then re-evaluate vg code
        }
        if (message.stylesheets.added.length === 1 && message.stylesheets.removed.length === 1) {
          const [newHref] = message.stylesheets.added;
          const [oldHref] = message.stylesheets.removed;
          const link = document.head.querySelector(`link[rel="stylesheet"][href="${oldHref}"]`);
          link.href = newHref;
        } else {
          for (const href of message.stylesheets.added) {
            const link = document.createElement("link");
            link.rel = "stylesheet";
            link.type = "text/css";
            link.crossOrigin = "";
            link.href = href;
            document.head.appendChild(link);
          }
          for (const href of message.stylesheets.removed) {
            document.head.querySelector(`link[rel="stylesheet"][href="${href}"]`)?.remove();
          }
        }
        enableCopyButtons();
        break;
      }
    }
  };

  socket.onclose = () => {
    if (opened) console.info("socket close");
    reopenDelay = Math.min(maxReopenDelay, reopenDelay * reopenDecay); // exponential backoff
    setTimeout(() => open({hash, eval: compile}), reopenDelay);
  };

  function indexCells(map, node) {
    for (const [id, root] of findRoots(node)) {
      map.set(id, root);
    }
  }

  function send(message) {
    console.info("↑", message);
    socket.send(JSON.stringify(message));
  }
}

export function replaceRoot(added, removed) {
  findLoading(added)?.remove();
  added.replaceWith(removed);
  for (const n of removed._nodes) {
    removed.parentNode.insertBefore(n, removed);
  }
}
