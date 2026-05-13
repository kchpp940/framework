import * as basePlot from "npm:@observablehq/plot";
import {
  getCategoricalColors,
  getDivergingColors,
  getSequentialColors,
  toPlotOptions,
  mergePlotOptions
} from "observablehq:stdlib/chartTheme";

function applyThemeToOptions(options) {
  const themeOptions = toPlotOptions();

  if (!options) return themeOptions;

  const merged = mergePlotOptions(options, themeOptions);

  return merged;
}

function createPlot() {
  const originalPlot = basePlot.plot;

  function themedPlot(options) {
    const themedOptions = applyThemeToOptions(options);
    return originalPlot(themedOptions);
  }

  return themedPlot;
}

const themedPlot = {
  ...basePlot,
  plot: createPlot()
};

Object.defineProperty(themedPlot, "plot", {
  enumerable: true,
  configurable: true,
  value: createPlot()
});

function addPlotMethod(mark) {
  if (typeof mark === "function" && !mark.plot) {
    mark.plot = function (options) {
      return themedPlot.plot({
        marks: [this],
        ...options
      });
    };
  }
  return mark;
}

for (const key of Object.keys(themedPlot)) {
  if (typeof themedPlot[key] === "function" && key !== "plot" && !["areaY", "barX", "barY"].includes(key)) {
    const original = themedPlot[key];
    themedPlot[key] = function (...args) {
      const result = original.apply(this, args);
      return addPlotMethod(result);
    };
  }
}

export {getCategoricalColors, getSequentialColors, getDivergingColors};
export {toPlotOptions};
export default themedPlot;
