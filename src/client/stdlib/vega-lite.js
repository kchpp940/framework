import * as vega from "npm:vega";
import * as vegaLite from "npm:vega-lite";
import * as vegaLiteApi from "npm:vega-lite-api";
import {getThemeConfig, mergeTheme} from "./vega-lite-theme.js";

function getColor(varName) {
  return getComputedStyle(document.body).getPropertyValue(varName).trim();
}

const originalRegister = vegaLiteApi.register.bind(vegaLiteApi);

const vl = originalRegister(vega, vegaLite, {
  config: getThemeConfig(getColor),
});

const originalRender = vl.render.bind(vl);

vl.render = function (options, ...args) {
  if (options && options.spec) {
    return originalRender(
      {
        ...options,
        spec: mergeTheme(options.spec, getThemeConfig(getColor)),
      },
      ...args
    );
  }
  return originalRender(options, ...args);
};

export default vl;
