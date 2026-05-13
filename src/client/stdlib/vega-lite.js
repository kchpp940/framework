import * as vega from "npm:vega";
import * as vegaLite from "npm:vega-lite";
import * as vegaLiteApi from "npm:vega-lite-api";
import {getVegaLiteTheme, isAutoApplyEnabled, subscribeToChartTheme} from "observablehq:stdlib/chartTheme";

const baseApi = vegaLiteApi.register(vega, vegaLite);

const api = Object.create(baseApi);

const originalRender = baseApi.render;

api.render = function (el, options = {}) {
  if (isAutoApplyEnabled()) {
    const mergedOptions = getVegaLiteTheme(options);
    return originalRender.call(this, el, mergedOptions);
  }
  return originalRender.call(this, el, options);
};

const apiMethods = Object.keys(baseApi);
for (const method of apiMethods) {
  if (typeof baseApi[method] === "function" && method !== "render") {
    api[method] = baseApi[method];
  }
}

subscribeToChartTheme(() => {});

export default api;
