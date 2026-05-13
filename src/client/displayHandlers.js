import {inspect, inspectError} from "./inspect.js";

export function createDisplayHandlers() {
  return {
    clear,
    reset,
    reject,
    setupDisplayHandlers,
    displayNode,
    displayInline,
    displayBlock,
    displayJsx,
    isNode,
    getExpanded,
    getNodePath,
    getChildIndex
  };
}

function noop() {}

function clear(root) {
  if (root._expanded) root._expanded = root._nodes.map(getExpanded);
  root._nodes.forEach((v) => v.remove());
  root._nodes.length = 0;
}

function reset(root, loading) {
  if (root._error) {
    root._error = false;
    clear(root);
    if (loading) displayNode(root, loading);
  }
}

function reject(root, error) {
  console.error(error);
  root._error = true;
  clear(root);
  displayNode(root, inspectError(error));
}

function displayJsx(root, value) {
  return (root._root ??= import("npm:react-dom").then(({createRoot}) => {
    const node = document.createElement("DIV");
    return [node, createRoot(node)];
  })).then(([node, client]) => {
    if (!node.parentNode) {
      root._nodes.push(node);
      root.parentNode.insertBefore(node, root);
    }
    client.render(value);
  });
}

function displayNode(root, node) {
  if (node.nodeType === 11) {
    let child;
    while ((child = node.firstChild)) {
      root._nodes.push(child);
      root.parentNode.insertBefore(child, root);
    }
  } else {
    root._nodes.push(node);
    root.parentNode.insertBefore(node, root);
  }
}

function displayInline(root, value) {
  if (isNode(value)) {
    displayNode(root, value);
  } else if (typeof value === "string" || !value?.[Symbol.iterator]) {
    displayNode(root, document.createTextNode(value));
  } else {
    for (const v of value) {
      displayNode(root, isNode(v) ? v : document.createTextNode(v));
    }
  }
}

function displayBlock(root, value) {
  displayNode(root, isNode(value) ? value : inspect(value, root._expanded[root._nodes.length]));
}

function setupDisplayHandlers(v, root, mode, inputs) {
  let displayVersion = -1;
  const predisplay = mode === "jsx" ? noop : clear;
  const display = mode === "inline" ? displayInline : mode === "jsx" ? displayJsx : displayBlock;
  const vd = new v.constructor(2, v._module);
  vd.define(
    inputs.filter((i) => i !== "display" && i !== "view"),
    () => {
      let version = v._version;
      return (value) => {
        if (version < displayVersion) throw new Error("stale display");
        else if (version > displayVersion) predisplay(root);
        displayVersion = version;
        display(root, value);
        return value;
      };
    }
  );
  v._shadow.set("display", vd);
  if (inputs.includes("view")) {
    const vv = new v.constructor(2, v._module, null, {shadow: {}});
    vv._shadow.set("display", vd);
    vv.define(["display"], (display) => (v) => {
      import("observablehq:stdlib").then(({Generators}) => {
        return Generators.input(display(v));
      });
    });
    v._shadow.set("view", vv);
  }
}

function isNode(value) {
  return value instanceof Node && value instanceof value.constructor;
}

function getExpanded(node) {
  if (node.nodeType !== 1 || !node.classList.contains("observablehq")) return;
  const expanded = node.querySelectorAll(".observablehq--expanded");
  if (expanded.length) return Array.from(expanded, (e) => getNodePath(node, e));
}

function getNodePath(node, descendant) {
  const path = [];
  while (descendant !== node) {
    path.push(getChildIndex(descendant));
    descendant = descendant.parentNode;
  }
  return path.reverse();
}

function getChildIndex(node) {
  return Array.prototype.indexOf.call(node.parentNode.childNodes, node);
}
