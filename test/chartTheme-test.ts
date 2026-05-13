import assert from "node:assert";
import {
  DEFAULT_CHART_THEME,
  chartThemeToCSSVars,
  chartThemeToJSON,
  generateChartThemeCSS,
  mergeChartTheme,
  normalizeChartTheme
} from "../src/chartTheme.js";

describe("normalizeChartTheme", () => {
  it("returns the default theme for undefined", () => {
    const theme = normalizeChartTheme(undefined);
    assert.deepStrictEqual(theme, DEFAULT_CHART_THEME);
  });

  it("returns the default theme for empty object", () => {
    const theme = normalizeChartTheme({});
    assert.deepStrictEqual(theme, DEFAULT_CHART_THEME);
  });

  it("normalizes font family", () => {
    const theme = normalizeChartTheme({font: {family: "Inter, sans-serif"}});
    assert.strictEqual(theme.font?.family, "Inter, sans-serif");
  });

  it("normalizes font size", () => {
    const theme = normalizeChartTheme({font: {size: "16"}});
    assert.strictEqual(theme.font?.size, 16);
  });

  it("normalizes x axis configuration", () => {
    const theme = normalizeChartTheme({
      x: {
        show: true,
        tickCount: 10
      }
    });
    assert.strictEqual(theme.x?.show, true);
    assert.strictEqual(theme.x?.tickCount, 10);
  });

  it("normalizes y axis configuration", () => {
    const theme = normalizeChartTheme({
      y: {
        show: true,
        tickCount: 8
      }
    });
    assert.strictEqual(theme.y?.show, true);
    assert.strictEqual(theme.y?.tickCount, 8);
  });

  it("normalizes grid configuration", () => {
    const theme = normalizeChartTheme({
      grid: {
        show: true,
        width: 2,
        opacity: 0.5
      }
    });
    assert.strictEqual(theme.grid?.show, true);
    assert.strictEqual(theme.grid?.width, 2);
    assert.strictEqual(theme.grid?.opacity, 0.5);
  });

  it("normalizes legend position", () => {
    const theme = normalizeChartTheme({
      legend: {
        position: "bottom"
      }
    });
    assert.strictEqual(theme.legend?.position, "bottom");
  });

  it("ignores invalid legend position", () => {
    const theme = normalizeChartTheme({
      legend: {
        position: "invalid"
      }
    });
    assert.strictEqual(theme.legend?.position, DEFAULT_CHART_THEME.legend?.position);
  });

  it("normalizes color strategy", () => {
    const theme = normalizeChartTheme({
      color: {
        strategy: "sequential"
      }
    });
    assert.strictEqual(theme.color?.strategy, "sequential");
  });
});

describe("mergeChartTheme", () => {
  it("merges with default theme", () => {
    const customTheme = {
      font: {
        family: "Inter, sans-serif",
        size: 16
      }
    };
    const merged = mergeChartTheme(customTheme, DEFAULT_CHART_THEME);
    assert.strictEqual(merged.font?.family, "Inter, sans-serif");
    assert.strictEqual(merged.font?.size, 16);
    assert.deepStrictEqual(merged.color, DEFAULT_CHART_THEME.color);
    assert.strictEqual(merged.background, DEFAULT_CHART_THEME.background);
  });

  it("merges x and y axis configuration with proper precedence", () => {
    const customTheme = {
      x: {
        show: false,
        tickCount: 10
      },
      y: {
        tickCount: 8
      }
    };
    const merged = mergeChartTheme(customTheme, DEFAULT_CHART_THEME);
    assert.strictEqual(merged.x?.show, false);
    assert.strictEqual(merged.x?.tickCount, 10);
    assert.strictEqual(merged.y?.show, DEFAULT_CHART_THEME.y?.show);
    assert.strictEqual(merged.y?.tickCount, 8);
  });

  it("merges grid configuration", () => {
    const customTheme = {
      grid: {
        show: false,
        width: 2
      }
    };
    const merged = mergeChartTheme(customTheme, DEFAULT_CHART_THEME);
    assert.strictEqual(merged.grid?.show, false);
    assert.strictEqual(merged.grid?.width, 2);
    assert.strictEqual(merged.grid?.opacity, DEFAULT_CHART_THEME.grid?.opacity);
  });

  it("merges color configuration", () => {
    const customTheme = {
      color: {
        strategy: "sequential" as const,
        scheme: ["#111", "#222", "#333"]
      }
    };
    const merged = mergeChartTheme(customTheme, DEFAULT_CHART_THEME);
    assert.strictEqual(merged.color?.strategy, "sequential");
    assert.deepStrictEqual(merged.color?.scheme, ["#111", "#222", "#333"]);
  });
});

describe("chartThemeToCSSVars", () => {
  it("generates CSS variables for font settings", () => {
    const theme = {
      ...DEFAULT_CHART_THEME,
      font: {
        ...DEFAULT_CHART_THEME.font,
        family: "Inter, sans-serif",
        size: 16
      }
    };
    const vars = chartThemeToCSSVars(theme);
    assert.strictEqual(vars["--plot-font-family"], "Inter, sans-serif");
    assert.strictEqual(vars["--plot-font-size"], "16px");
  });

  it("generates CSS variables for grid configuration", () => {
    const theme = {
      ...DEFAULT_CHART_THEME,
      grid: {
        ...DEFAULT_CHART_THEME.grid,
        color: "#eeeeee",
        width: 2
      }
    };
    const vars = chartThemeToCSSVars(theme);
    assert.strictEqual(vars["--plot-grid-color"], "#eeeeee");
    assert.strictEqual(vars["--plot-grid-width"], "2px");
  });
});

describe("generateChartThemeCSS", () => {
  it("generates valid CSS with :root selector", () => {
    const theme = {
      ...DEFAULT_CHART_THEME,
      font: {
        ...DEFAULT_CHART_THEME.font,
        family: "Arial, sans-serif"
      }
    };
    const css = generateChartThemeCSS(theme);
    assert.ok(css.includes(":root"));
    assert.ok(css.includes("--plot-font-family"));
    assert.ok(css.includes("Arial, sans-serif"));
  });

  it("generates CSS with proper syntax", () => {
    const css = generateChartThemeCSS(DEFAULT_CHART_THEME);
    assert.ok(css.endsWith("}\n"));
    assert.ok(css.startsWith(":root {\n"));
  });
});

describe("chartThemeToJSON", () => {
  it("converts theme to serializable JSON", () => {
    const theme = {
      ...DEFAULT_CHART_THEME,
      font: {
        ...DEFAULT_CHART_THEME.font,
        size: 14
      },
      grid: {
        ...DEFAULT_CHART_THEME.grid,
        show: false
      }
    };
    const json = chartThemeToJSON(theme);
    assert.strictEqual(json.font?.size, 14);
    assert.strictEqual(json.grid?.show, false);
  });

  it("JSON can be stringified", () => {
    const json = chartThemeToJSON(DEFAULT_CHART_THEME);
    const str = JSON.stringify(json);
    assert.ok(str.includes('"font"'));
    assert.ok(str.includes('"x"'));
    assert.ok(str.includes('"y"'));
  });
});

describe("local configuration precedence", () => {
  it("local Plot options should take precedence over theme", () => {
    const themeOptions = {
      margin: {top: 20, right: 20, bottom: 40, left: 50},
      grid: true
    };
    const localOptions = {
      margin: {top: 10},
      grid: false
    };

    function mergeDeep(target, source) {
      if (!source) return target;
      if (!target) return source;

      const result = {...target};

      for (const key of Object.keys(source)) {
        if (target[key] === undefined) {
          result[key] = source[key];
        } else if (
          typeof source[key] === "object" &&
          source[key] !== null &&
          !Array.isArray(source[key]) &&
          typeof target[key] === "object" &&
          target[key] !== null &&
          !Array.isArray(target[key])
        ) {
          result[key] = mergeDeep(target[key], source[key]);
        }
      }

      return result;
    }

    const merged = mergeDeep(localOptions, themeOptions);
    assert.strictEqual(merged.grid, false);
    assert.strictEqual(merged.margin?.top, 10);
    assert.strictEqual(merged.margin?.right, 20);
    assert.strictEqual(merged.margin?.bottom, 40);
    assert.strictEqual(merged.margin?.left, 50);
  });

  it("local Vega-Lite config should take precedence over theme", () => {
    const themeConfig = {
      config: {
        view: {stroke: "transparent"},
        legend: {orient: "top-right", labelFontSize: 12}
      }
    };
    const localConfig = {
      config: {
        legend: {orient: "bottom"}
      }
    };

    function mergeDeep(target, source) {
      if (!source) return target;
      if (!target) return source;

      const result = {...target};

      for (const key of Object.keys(source)) {
        if (target[key] === undefined) {
          result[key] = source[key];
        } else if (
          typeof source[key] === "object" &&
          source[key] !== null &&
          !Array.isArray(source[key]) &&
          typeof target[key] === "object" &&
          target[key] !== null &&
          !Array.isArray(target[key])
        ) {
          result[key] = mergeDeep(target[key], source[key]);
        }
      }

      return result;
    }

    const merged = mergeDeep(localConfig, themeConfig);
    assert.strictEqual(merged.config?.view?.stroke, "transparent");
    assert.strictEqual(merged.config?.legend?.orient, "bottom");
    assert.strictEqual(merged.config?.legend?.labelFontSize, 12);
  });

  it("font settings should be merged with proper precedence", () => {
    const themeFont = {
      family: "var(--sans-serif)",
      size: 12,
      titleSize: 14
    };
    const localFont = {
      family: "Inter, sans-serif"
    };

    function mergeDeep(target, source) {
      if (!source) return target;
      if (!target) return source;

      const result = {...target};

      for (const key of Object.keys(source)) {
        if (target[key] === undefined) {
          result[key] = source[key];
        } else if (
          typeof source[key] === "object" &&
          source[key] !== null &&
          !Array.isArray(source[key]) &&
          typeof target[key] === "object" &&
          target[key] !== null &&
          !Array.isArray(target[key])
        ) {
          result[key] = mergeDeep(target[key], source[key]);
        }
      }

      return result;
    }

    const merged = mergeDeep(localFont, themeFont);
    assert.strictEqual(merged.family, "Inter, sans-serif");
    assert.strictEqual(merged.size, 12);
    assert.strictEqual(merged.titleSize, 14);
  });

  it("axis configuration should be merged with proper precedence", () => {
    const themeAxis = {
      show: true,
      tickCount: 5,
      labelColor: "#666",
      domainColor: "#ddd"
    };
    const localAxis = {
      tickCount: 10,
      labelColor: "#333"
    };

    function mergeDeep(target, source) {
      if (!source) return target;
      if (!target) return source;

      const result = {...target};

      for (const key of Object.keys(source)) {
        if (target[key] === undefined) {
          result[key] = source[key];
        } else if (
          typeof source[key] === "object" &&
          source[key] !== null &&
          !Array.isArray(source[key]) &&
          typeof target[key] === "object" &&
          target[key] !== null &&
          !Array.isArray(target[key])
        ) {
          result[key] = mergeDeep(target[key], source[key]);
        }
      }

      return result;
    }

    const merged = mergeDeep(localAxis, themeAxis);
    assert.strictEqual(merged.show, true);
    assert.strictEqual(merged.tickCount, 10);
    assert.strictEqual(merged.labelColor, "#333");
    assert.strictEqual(merged.domainColor, "#ddd");
  });

  it("grid configuration should be merged with proper precedence", () => {
    const themeGrid = {
      show: true,
      color: "#eee",
      width: 1,
      opacity: 0.1
    };
    const localGrid = {
      color: "#ccc",
      opacity: 0.2
    };

    function mergeDeep(target, source) {
      if (!source) return target;
      if (!target) return source;

      const result = {...target};

      for (const key of Object.keys(source)) {
        if (target[key] === undefined) {
          result[key] = source[key];
        } else if (
          typeof source[key] === "object" &&
          source[key] !== null &&
          !Array.isArray(source[key]) &&
          typeof target[key] === "object" &&
          target[key] !== null &&
          !Array.isArray(target[key])
        ) {
          result[key] = mergeDeep(target[key], source[key]);
        }
      }

      return result;
    }

    const merged = mergeDeep(localGrid, themeGrid);
    assert.strictEqual(merged.show, true);
    assert.strictEqual(merged.color, "#ccc");
    assert.strictEqual(merged.width, 1);
    assert.strictEqual(merged.opacity, 0.2);
  });

  it("legend configuration should be merged with proper precedence", () => {
    const themeLegend = {
      show: true,
      position: "top",
      labelColor: "#666",
      padding: 8
    };
    const localLegend = {
      position: "bottom",
      padding: 12
    };

    function mergeDeep(target, source) {
      if (!source) return target;
      if (!target) return source;

      const result = {...target};

      for (const key of Object.keys(source)) {
        if (target[key] === undefined) {
          result[key] = source[key];
        } else if (
          typeof source[key] === "object" &&
          source[key] !== null &&
          !Array.isArray(source[key]) &&
          typeof target[key] === "object" &&
          target[key] !== null &&
          !Array.isArray(target[key])
        ) {
          result[key] = mergeDeep(target[key], source[key]);
        }
      }

      return result;
    }

    const merged = mergeDeep(localLegend, themeLegend);
    assert.strictEqual(merged.show, true);
    assert.strictEqual(merged.position, "bottom");
    assert.strictEqual(merged.labelColor, "#666");
    assert.strictEqual(merged.padding, 12);
  });

  it("color palette should not be overridden by local config", () => {
    const themePalette = ["#4269d0", "#3ca951", "#ff725c"];
    const localPalette = ["#ff0000", "#00ff00"];

    function mergeDeep(target, source) {
      if (!source) return target;
      if (!target) return source;

      const result = {...target};

      for (const key of Object.keys(source)) {
        if (target[key] === undefined) {
          result[key] = source[key];
        } else if (
          typeof source[key] === "object" &&
          source[key] !== null &&
          !Array.isArray(source[key]) &&
          typeof target[key] === "object" &&
          target[key] !== null &&
          !Array.isArray(target[key])
        ) {
          result[key] = mergeDeep(target[key], source[key]);
        }
      }

      return result;
    }

    const merged = mergeDeep({scheme: localPalette}, {scheme: themePalette});
    assert.deepStrictEqual(merged.scheme, localPalette);
  });
});
