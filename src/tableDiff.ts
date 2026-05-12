import {isAssetPath, resolvePath, resolveRelativePath} from "./path.js";

export type TableDeclaration = {name: string; path: string};
export type TablePatch = {removed: string[]; added: TableDeclaration[]};

export function normalizeTableSource(pagePath: string, source: string): string {
  return isAssetPath(source) ? resolveRelativePath(pagePath, resolvePath(pagePath, source)) : source;
}

export function diffTables(
  oldTables: Map<string, string>,
  newTables: Map<string, string>,
  oldFiles: Map<string, string>,
  newFiles: Map<string, string>
): TablePatch {
  const patch: TablePatch = {removed: [], added: []};
  for (const [name, path] of oldTables) {
    if (newTables.get(name) !== path) {
      patch.removed.push(name);
    }
  }
  for (const [name, path] of newTables) {
    if (oldTables.get(name) !== path) {
      patch.added.push({name, path});
    } else if (newFiles.get(path) !== oldFiles.get(path)) {
      patch.removed.push(name);
      patch.added.push({name, path});
    }
  }
  return patch;
}
