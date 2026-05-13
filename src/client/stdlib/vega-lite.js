import * as vega from "npm:vega";
import * as vegaLite from "npm:vega-lite";
import * as vegaLiteApi from "npm:vega-lite-api";
import {toVegaLiteConfig, mergeDeep} from "observablehq:stdlib/chartTheme";

const baseApi = vegaLiteApi.register(vega, vegaLite);

function createRenderWrapper(renderFn) {
  return function (el, options = {}) {
    const themeConfig = toVegaLiteConfig();

    const mergedSpec = mergeDeep(options, themeConfig);

    return renderFn.call(this, el, mergedSpec);
  };
}

const themedApi = Object.create(baseApi);

if (typeof baseApi.render === "function") {
  themedApi.render = createRenderWrapper(baseApi.render);
}

export default themedApi;
