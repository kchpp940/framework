import {Runtime} from "observablehq:runtime";
import {FileAttachment, Generators, Mutable, resize} from "observablehq:stdlib";
import * as recommendedLibraries from "./stdlib/recommendedLibraries.js";
import * as sampleDatasets from "./stdlib/sampleDatasets.js";

const library = {
  now: () => Generators.now(),
  width: () => Generators.width(document.querySelector("main")),
  dark: () => Generators.dark(),
  resize: () => resize,
  FileAttachment: () => FileAttachment,
  Generators: () => Generators,
  Mutable: () => Mutable,
  ...recommendedLibraries,
  ...sampleDatasets
};

export const runtime = new Runtime(library);
export const main = runtime.module();

const cellsById = new Map();
const rootsById = new Map();

export function initRoots(root = document.body) {
  const roots = findRoots(root);
  for (const [id, rootNode] of roots) {
    rootsById.set(id, rootNode);
  }
  return rootsById;
}

export function findRoots(root) {
  const roots = new Map();
  const iterator = document.createNodeIterator(root, 128, null);
  let node;
  while ((node = iterator.nextNode())) {
    if (isRoot(node)) {
      roots.set(node.data.slice(1, -1), node);
    }
  }
  return roots;
}

function isRoot(node) {
  return node.nodeType === 8 && /^:[0-9a-f]{8}(?:-\d+)?:$/.test(node.data);
}

function isLoading(node) {
  return node.nodeType === 1 && node.tagName === "OBSERVABLEHQ-LOADING";
}

export function findLoading(root) {
  const sibling = root.previousSibling;
  return sibling && isLoading(sibling) ? sibling : null;
}

export function registerRoot(id, node) {
  if (node == null) rootsById.delete(id);
  else rootsById.set(id, node);
}

export function getRootsById() {
  return rootsById;
}

export function defineCell(cell, displayHandlers, errorHandlers) {
  const {id, mode, inputs = [], outputs = [], body} = cell;
  const variables = [];
  cellsById.set(id, {cell, variables});
  const root = rootsById.get(id);
  const loading = findLoading(root);
  root._nodes = [];
  if (mode === undefined) root._expanded = [];
  if (loading) root._nodes.push(loading);
  const {reset, reject} = errorHandlers;
  const pending = () => reset(root, loading);
  const rejected = (error) => reject(root, error);
  const v = main.variable({_node: root.parentNode, pending, rejected}, {shadow: {}});
  if (inputs.includes("display") || inputs.includes("view")) {
    const {setupDisplayHandlers} = displayHandlers;
    setupDisplayHandlers(v, root, mode, inputs);
  }
  v.define(outputs.length ? `cell ${id}` : null, inputs, body);
  variables.push(v);
  for (const o of outputs) variables.push(main.variable(true).define(o, [`cell ${id}`], (exports) => exports[o]));
}

export function undefineCell(id, displayHandlers) {
  const {clear} = displayHandlers;
  clear(rootsById.get(id));
  cellsById.get(id).variables.forEach((v) => v.delete());
  cellsById.delete(id);
}
