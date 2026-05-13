import { createDisplayHandlers } from "./displayHandlers.js";
import {
  defineCell,
  findLoading,
  findRoots,
  initRoots,
  main,
  registerRoot,
  runtime,
  undefineCell
} from "./moduleLoader.js";

const displayHandlers = createDisplayHandlers();
initRoots(document.body);

export { findLoading, findRoots, main, registerRoot, runtime };

export function define(cell) {
  defineCell(cell, displayHandlers, displayHandlers);
}

export function undefine(id) {
  undefineCell(id, displayHandlers);
}
