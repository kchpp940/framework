import {table as _table} from "@observablehq/inputs";
import {enhanceTableWithFieldAnalysis} from "./tableEnhancer.js";

export function table(data, options = {}) {
  const {fieldAnalysis = true, dataVariableName = "data", ...tableOptions} = options;

  const tableElement = _table(data, tableOptions);

  if (fieldAnalysis) {
    enhanceTableWithFieldAnalysis(tableElement, data, dataVariableName);
  }

  return tableElement;
}
