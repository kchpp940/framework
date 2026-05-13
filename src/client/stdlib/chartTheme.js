export const DEFAULT_COLOR_PALETTES = {
  categorical: ["#4269d0", "#3ca951", "#ff725c", "#efb118", "#7c4dff", "#00bcd4", "#f44336", "#9c27b0"],
  sequential: ["#e8f5e9", "#c8e6c9", "#a5d6a7", "#81c784", "#66bb6a", "#4caf50", "#43a047", "#388e3c"],
  diverging: ["#ef5350", "#ff7043", "#ffa726", "#ffee58", "#ffee58", "#66bb6a", "#42a5f5", "#5c6bc0"]
};

export const DEFAULT_CHART_THEME = {
  background: "transparent",
  foreground: "var(--theme-foreground)",
  font: {
    family: "var(--sans-serif)",
    size: 12,
    titleSize: 14,
    labelSize: 11,
    tickSize: 10,
    legendSize: 11
  },
  x: {
    show: true,
    tickCount: 5,
    labelColor: "var(--theme-foreground-muted)",
    titleColor: "var(--theme-foreground)",
    tickColor: "var(--theme-foreground-faintest)",
    domainColor: "var(--theme-foreground-fainter)",
    labelFontSize: 11,
    titleFontSize: 14,
    tickFontSize: 10
  },
  y: {
    show: true,
    tickCount: 5,
    labelColor: "var(--theme-foreground-muted)",
    titleColor: "var(--theme-foreground)",
    tickColor: "var(--theme-foreground-faintest)",
    domainColor: "var(--theme-foreground-fainter)",
    labelFontSize: 11,
    titleFontSize: 14,
    tickFontSize: 10
  },
  grid: {
    show: true,
    color: "var(--theme-foreground-faintest)",
    width: 1,
    dashed: false,
    opacity: 0.1
  },
  legend: {
    show: true,
    position: "top",
    labelColor: "var(--theme-foreground)",
    titleColor: "var(--theme-foreground)",
    labelFontSize: 11,
    titleFontSize: 12,
    padding: 8
  },
  tooltip: {
    show: true,
    backgroundColor: "var(--theme-background-alt)",
    labelColor: "var(--theme-foreground)",
    valueColor: "var(--theme-foreground-alt)",
    titleColor: "var(--theme-foreground)",
    borderColor: "var(--theme-foreground-fainter)",
    padding: 8
  },
  color: {
    strategy: "categorical"
  },
  table: {
    headerBackground: "var(--theme-background)",
    headerTextColor: "var(--theme-foreground)",
    rowBackground: "transparent",
    rowAlternateBackground: "var(--theme-background-alt)"
  }
};

function getComputedStyleValue(property, fallback = "") {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return fallback;
  }
  const style = getComputedStyle(document.documentElement);
  const value = style.getPropertyValue(property).trim();
  return value || fallback;
}

function getComputedStyleNumber(property, fallback = 0) {
  const value = getComputedStyleValue(property, String(fallback));
  const parsed = parseFloat(value.replace(/[^\d.-]/g, ""));
  return isNaN(parsed) ? fallback : parsed;
}

function getComputedStyleBoolean(property, fallback = false) {
  const value = getComputedStyleValue(property, String(fallback)).toLowerCase();
  return value === "true" || value === "1";
}

function getChartThemeFromCSS() {
  const theme = {
    background: getComputedStyleValue("--plot-background", DEFAULT_CHART_THEME.background),
    foreground: getComputedStyleValue("--plot-foreground", DEFAULT_CHART_THEME.foreground),
    font: {
      family: getComputedStyleValue("--plot-font-family", DEFAULT_CHART_THEME.font.family),
      size: getComputedStyleNumber("--plot-font-size", DEFAULT_CHART_THEME.font.size),
      titleSize: getComputedStyleNumber("--plot-font-title-size", DEFAULT_CHART_THEME.font.titleSize),
      labelSize: getComputedStyleNumber("--plot-font-label-size", DEFAULT_CHART_THEME.font.labelSize),
      tickSize: getComputedStyleNumber("--plot-font-tick-size", DEFAULT_CHART_THEME.font.tickSize),
      legendSize: getComputedStyleNumber("--plot-font-legend-size", DEFAULT_CHART_THEME.font.legendSize)
    },
    x: {
      show: getComputedStyleBoolean("--plot-x-show", DEFAULT_CHART_THEME.x.show),
      tickCount: getComputedStyleNumber("--plot-x-tick-count", DEFAULT_CHART_THEME.x.tickCount),
      labelColor: getComputedStyleValue("--plot-x-label-color", DEFAULT_CHART_THEME.x.labelColor),
      titleColor: getComputedStyleValue("--plot-x-title-color", DEFAULT_CHART_THEME.x.titleColor),
      tickColor: getComputedStyleValue("--plot-x-tick-color", DEFAULT_CHART_THEME.x.tickColor),
      domainColor: getComputedStyleValue("--plot-x-domain-color", DEFAULT_CHART_THEME.x.domainColor),
      labelFontSize: getComputedStyleNumber("--plot-x-label-font-size", DEFAULT_CHART_THEME.x.labelFontSize),
      titleFontSize: getComputedStyleNumber("--plot-x-title-font-size", DEFAULT_CHART_THEME.x.titleFontSize),
      tickFontSize: getComputedStyleNumber("--plot-x-tick-font-size", DEFAULT_CHART_THEME.x.tickFontSize)
    },
    y: {
      show: getComputedStyleBoolean("--plot-y-show", DEFAULT_CHART_THEME.y.show),
      tickCount: getComputedStyleNumber("--plot-y-tick-count", DEFAULT_CHART_THEME.y.tickCount),
      labelColor: getComputedStyleValue("--plot-y-label-color", DEFAULT_CHART_THEME.y.labelColor),
      titleColor: getComputedStyleValue("--plot-y-title-color", DEFAULT_CHART_THEME.y.titleColor),
      tickColor: getComputedStyleValue("--plot-y-tick-color", DEFAULT_CHART_THEME.y.tickColor),
      domainColor: getComputedStyleValue("--plot-y-domain-color", DEFAULT_CHART_THEME.y.domainColor),
      labelFontSize: getComputedStyleNumber("--plot-y-label-font-size", DEFAULT_CHART_THEME.y.labelFontSize),
      titleFontSize: getComputedStyleNumber("--plot-y-title-font-size", DEFAULT_CHART_THEME.y.titleFontSize),
      tickFontSize: getComputedStyleNumber("--plot-y-tick-font-size", DEFAULT_CHART_THEME.y.tickFontSize)
    },
    grid: {
      show: getComputedStyleBoolean("--plot-grid-show", DEFAULT_CHART_THEME.grid.show),
      color: getComputedStyleValue("--plot-grid-color", DEFAULT_CHART_THEME.grid.color),
      width: getComputedStyleNumber("--plot-grid-width", DEFAULT_CHART_THEME.grid.width),
      dashed: getComputedStyleBoolean("--plot-grid-dashed", DEFAULT_CHART_THEME.grid.dashed),
      opacity: getComputedStyleNumber("--plot-grid-opacity", DEFAULT_CHART_THEME.grid.opacity)
    },
    legend: {
      show: getComputedStyleBoolean("--plot-legend-show", DEFAULT_CHART_THEME.legend.show),
      position: getComputedStyleValue("--plot-legend-position", DEFAULT_CHART_THEME.legend.position),
      labelColor: getComputedStyleValue("--plot-legend-label-color", DEFAULT_CHART_THEME.legend.labelColor),
      titleColor: getComputedStyleValue("--plot-legend-title-color", DEFAULT_CHART_THEME.legend.titleColor),
      labelFontSize: getComputedStyleNumber("--plot-legend-label-font-size", DEFAULT_CHART_THEME.legend.labelFontSize),
      titleFontSize: getComputedStyleNumber("--plot-legend-title-font-size", DEFAULT_CHART_THEME.legend.titleFontSize),
      padding: getComputedStyleNumber("--plot-legend-padding", DEFAULT_CHART_THEME.legend.padding)
    },
    tooltip: {
      show: getComputedStyleBoolean("--plot-tooltip-show", DEFAULT_CHART_THEME.tooltip.show),
      backgroundColor: getComputedStyleValue("--plot-tooltip-background", DEFAULT_CHART_THEME.tooltip.backgroundColor),
      labelColor: getComputedStyleValue("--plot-tooltip-label-color", DEFAULT_CHART_THEME.tooltip.labelColor),
      valueColor: getComputedStyleValue("--plot-tooltip-value-color", DEFAULT_CHART_THEME.tooltip.valueColor),
      titleColor: getComputedStyleValue("--plot-tooltip-title-color", DEFAULT_CHART_THEME.tooltip.titleColor),
      borderColor: getComputedStyleValue("--plot-tooltip-border-color", DEFAULT_CHART_THEME.tooltip.borderColor),
      padding: getComputedStyleNumber("--plot-tooltip-padding", DEFAULT_CHART_THEME.tooltip.padding)
    },
    color: {
      strategy: getComputedStyleValue("--plot-color-strategy", DEFAULT_CHART_THEME.color.strategy) || "categorical",
      scheme: (() => {
        const value = getComputedStyleValue("--plot-color-scheme", "");
        if (!value) return undefined;
        const hexPattern = /^#[0-9a-fA-F]{3,8}(?:,#[0-9a-fA-F]{3,8})*$/;
        if (hexPattern.test(value)) {
          return value.split(",");
        }
        return value;
      })()
    },
    table: {
      headerBackground: getComputedStyleValue(
        "--plot-table-header-background",
        DEFAULT_CHART_THEME.table.headerBackground
      ),
      headerTextColor: getComputedStyleValue(
        "--plot-table-header-text-color",
        DEFAULT_CHART_THEME.table.headerTextColor
      ),
      rowBackground: getComputedStyleValue("--plot-table-row-background", DEFAULT_CHART_THEME.table.rowBackground),
      rowAlternateBackground: getComputedStyleValue(
        "--plot-table-row-alternate-background",
        DEFAULT_CHART_THEME.table.rowAlternateBackground
      )
    }
  };

  return theme;
}

let cachedTheme = null;

export function getChartTheme() {
  if (!cachedTheme) {
    cachedTheme = getChartThemeFromCSS();
  }
  return cachedTheme;
}

export function refreshChartTheme() {
  cachedTheme = getChartThemeFromCSS();
  return cachedTheme;
}

export function setChartTheme(theme) {
  if (typeof document === "undefined") return;

  const style = document.documentElement.style;

  if (theme.background !== undefined) {
    style.setProperty("--plot-background", theme.background);
  }
  if (theme.foreground !== undefined) {
    style.setProperty("--plot-foreground", theme.foreground);
  }

  if (theme.font) {
    if (theme.font.family !== undefined) {
      style.setProperty("--plot-font-family", theme.font.family);
    }
    if (theme.font.size !== undefined) {
      style.setProperty("--plot-font-size", `${theme.font.size}px`);
    }
    if (theme.font.titleSize !== undefined) {
      style.setProperty("--plot-font-title-size", `${theme.font.titleSize}px`);
    }
    if (theme.font.labelSize !== undefined) {
      style.setProperty("--plot-font-label-size", `${theme.font.labelSize}px`);
    }
    if (theme.font.tickSize !== undefined) {
      style.setProperty("--plot-font-tick-size", `${theme.font.tickSize}px`);
    }
    if (theme.font.legendSize !== undefined) {
      style.setProperty("--plot-font-legend-size", `${theme.font.legendSize}px`);
    }
  }

  if (theme.x) {
    if (theme.x.show !== undefined) {
      style.setProperty("--plot-x-show", String(theme.x.show));
    }
    if (theme.x.tickCount !== undefined) {
      style.setProperty("--plot-x-tick-count", String(theme.x.tickCount));
    }
    if (theme.x.labelColor !== undefined) {
      style.setProperty("--plot-x-label-color", theme.x.labelColor);
    }
    if (theme.x.titleColor !== undefined) {
      style.setProperty("--plot-x-title-color", theme.x.titleColor);
    }
    if (theme.x.tickColor !== undefined) {
      style.setProperty("--plot-x-tick-color", theme.x.tickColor);
    }
    if (theme.x.domainColor !== undefined) {
      style.setProperty("--plot-x-domain-color", theme.x.domainColor);
    }
    if (theme.x.labelFontSize !== undefined) {
      style.setProperty("--plot-x-label-font-size", `${theme.x.labelFontSize}px`);
    }
    if (theme.x.titleFontSize !== undefined) {
      style.setProperty("--plot-x-title-font-size", `${theme.x.titleFontSize}px`);
    }
    if (theme.x.tickFontSize !== undefined) {
      style.setProperty("--plot-x-tick-font-size", `${theme.x.tickFontSize}px`);
    }
  }

  if (theme.y) {
    if (theme.y.show !== undefined) {
      style.setProperty("--plot-y-show", String(theme.y.show));
    }
    if (theme.y.tickCount !== undefined) {
      style.setProperty("--plot-y-tick-count", String(theme.y.tickCount));
    }
    if (theme.y.labelColor !== undefined) {
      style.setProperty("--plot-y-label-color", theme.y.labelColor);
    }
    if (theme.y.titleColor !== undefined) {
      style.setProperty("--plot-y-title-color", theme.y.titleColor);
    }
    if (theme.y.tickColor !== undefined) {
      style.setProperty("--plot-y-tick-color", theme.y.tickColor);
    }
    if (theme.y.domainColor !== undefined) {
      style.setProperty("--plot-y-domain-color", theme.y.domainColor);
    }
    if (theme.y.labelFontSize !== undefined) {
      style.setProperty("--plot-y-label-font-size", `${theme.y.labelFontSize}px`);
    }
    if (theme.y.titleFontSize !== undefined) {
      style.setProperty("--plot-y-title-font-size", `${theme.y.titleFontSize}px`);
    }
    if (theme.y.tickFontSize !== undefined) {
      style.setProperty("--plot-y-tick-font-size", `${theme.y.tickFontSize}px`);
    }
  }

  if (theme.grid) {
    if (theme.grid.show !== undefined) {
      style.setProperty("--plot-grid-show", String(theme.grid.show));
    }
    if (theme.grid.color !== undefined) {
      style.setProperty("--plot-grid-color", theme.grid.color);
    }
    if (theme.grid.width !== undefined) {
      style.setProperty("--plot-grid-width", `${theme.grid.width}px`);
    }
    if (theme.grid.dashed !== undefined) {
      style.setProperty("--plot-grid-dashed", String(theme.grid.dashed));
    }
    if (theme.grid.opacity !== undefined) {
      style.setProperty("--plot-grid-opacity", String(theme.grid.opacity));
    }
  }

  if (theme.legend) {
    if (theme.legend.show !== undefined) {
      style.setProperty("--plot-legend-show", String(theme.legend.show));
    }
    if (theme.legend.position !== undefined) {
      style.setProperty("--plot-legend-position", theme.legend.position);
    }
    if (theme.legend.labelColor !== undefined) {
      style.setProperty("--plot-legend-label-color", theme.legend.labelColor);
    }
    if (theme.legend.titleColor !== undefined) {
      style.setProperty("--plot-legend-title-color", theme.legend.titleColor);
    }
    if (theme.legend.labelFontSize !== undefined) {
      style.setProperty("--plot-legend-label-font-size", `${theme.legend.labelFontSize}px`);
    }
    if (theme.legend.titleFontSize !== undefined) {
      style.setProperty("--plot-legend-title-font-size", `${theme.legend.titleFontSize}px`);
    }
    if (theme.legend.padding !== undefined) {
      style.setProperty("--plot-legend-padding", `${theme.legend.padding}px`);
    }
  }

  if (theme.tooltip) {
    if (theme.tooltip.show !== undefined) {
      style.setProperty("--plot-tooltip-show", String(theme.tooltip.show));
    }
    if (theme.tooltip.backgroundColor !== undefined) {
      style.setProperty("--plot-tooltip-background", theme.tooltip.backgroundColor);
    }
    if (theme.tooltip.labelColor !== undefined) {
      style.setProperty("--plot-tooltip-label-color", theme.tooltip.labelColor);
    }
    if (theme.tooltip.valueColor !== undefined) {
      style.setProperty("--plot-tooltip-value-color", theme.tooltip.valueColor);
    }
    if (theme.tooltip.titleColor !== undefined) {
      style.setProperty("--plot-tooltip-title-color", theme.tooltip.titleColor);
    }
    if (theme.tooltip.borderColor !== undefined) {
      style.setProperty("--plot-tooltip-border-color", theme.tooltip.borderColor);
    }
    if (theme.tooltip.padding !== undefined) {
      style.setProperty("--plot-tooltip-padding", `${theme.tooltip.padding}px`);
    }
  }

  if (theme.color) {
    if (theme.color.strategy !== undefined) {
      style.setProperty("--plot-color-strategy", theme.color.strategy);
    }
    if (theme.color.scheme !== undefined) {
      if (Array.isArray(theme.color.scheme)) {
        style.setProperty("--plot-color-scheme", theme.color.scheme.join(","));
      } else {
        style.setProperty("--plot-color-scheme", theme.color.scheme);
      }
    }
  }

  if (theme.table) {
    if (theme.table.headerBackground !== undefined) {
      style.setProperty("--plot-table-header-background", theme.table.headerBackground);
    }
    if (theme.table.headerTextColor !== undefined) {
      style.setProperty("--plot-table-header-text-color", theme.table.headerTextColor);
    }
    if (theme.table.rowBackground !== undefined) {
      style.setProperty("--plot-table-row-background", theme.table.rowBackground);
    }
    if (theme.table.rowAlternateBackground !== undefined) {
      style.setProperty("--plot-table-row-alternate-background", theme.table.rowAlternateBackground);
    }
  }

  cachedTheme = null;
  return getChartTheme();
}

export function getCategoricalColors(theme = getChartTheme()) {
  if (theme.color?.scheme) {
    if (Array.isArray(theme.color.scheme)) {
      return theme.color.scheme;
    }
  }
  return DEFAULT_COLOR_PALETTES.categorical;
}

export function getSequentialColors(theme = getChartTheme()) {
  if (theme.color?.scheme) {
    if (Array.isArray(theme.color.scheme)) {
      return theme.color.scheme;
    }
  }
  return DEFAULT_COLOR_PALETTES.sequential;
}

export function getDivergingColors(theme = getChartTheme()) {
  if (theme.color?.scheme) {
    if (Array.isArray(theme.color.scheme)) {
      return theme.color.scheme;
    }
  }
  return DEFAULT_COLOR_PALETTES.diverging;
}

export function toPlotOptions(theme = getChartTheme()) {
  const colors =
    theme.color?.strategy === "sequential"
      ? getSequentialColors(theme)
      : theme.color?.strategy === "diverging"
      ? getDivergingColors(theme)
      : getCategoricalColors(theme);

  const options = {
    style: {
      backgroundColor: theme.background,
      fontFamily: theme.font.family,
      fontSize: theme.font.size
    },
    x: {
      ticks: theme.x.show ? theme.x.tickCount : 0,
      tickSize: 6,
      tickPadding: 3,
      labelColor: theme.x.labelColor,
      titleColor: theme.x.titleColor,
      tickColor: theme.x.tickColor,
      domainColor: theme.x.domainColor,
      labelFontSize: theme.x.labelFontSize,
      titleFontSize: theme.x.titleFontSize,
      tickFontSize: theme.x.tickFontSize
    },
    y: {
      ticks: theme.y.show ? theme.y.tickCount : 0,
      tickSize: 6,
      tickPadding: 3,
      labelColor: theme.y.labelColor,
      titleColor: theme.y.titleColor,
      tickColor: theme.y.tickColor,
      domainColor: theme.y.domainColor,
      labelFontSize: theme.y.labelFontSize,
      titleFontSize: theme.y.titleFontSize,
      tickFontSize: theme.y.tickFontSize
    },
    grid: theme.grid.show
      ? {
          color: theme.grid.color,
          strokeWidth: theme.grid.width,
          strokeDash: theme.grid.dashed ? [4, 4] : [],
          opacity: theme.grid.opacity
        }
      : false,
    color: {
      scheme: colors
    },
    legend: theme.legend.show
      ? {
          position: theme.legend.position,
          padding: theme.legend.padding,
          labelFontSize: theme.legend.labelFontSize,
          titleFontSize: theme.legend.titleFontSize,
          labelColor: theme.legend.labelColor,
          titleColor: theme.legend.titleColor
        }
      : false
  };

  return options;
}

export function toVegaLiteConfig(theme = getChartTheme()) {
  const colors =
    theme.color?.strategy === "sequential"
      ? getSequentialColors(theme)
      : theme.color?.strategy === "diverging"
      ? getDivergingColors(theme)
      : getCategoricalColors(theme);

  return {
    background: theme.background === "transparent" ? null : theme.background,
    font: theme.font.family,
    fontSize: theme.font.size,
    config: {
      axis: {
        labelColor: theme.x.labelColor,
        titleColor: theme.x.titleColor,
        tickColor: theme.x.tickColor,
        domainColor: theme.x.domainColor,
        labelFontSize: theme.x.labelFontSize,
        titleFontSize: theme.x.titleFontSize
      },
      axisX: {
        ticks: theme.x.show,
        tickCount: theme.x.tickCount
      },
      axisY: {
        ticks: theme.y.show,
        tickCount: theme.y.tickCount
      },
      legend: {
        disable: !theme.legend.show,
        labelColor: theme.legend.labelColor,
        titleColor: theme.legend.titleColor,
        labelFontSize: theme.legend.labelFontSize,
        titleFontSize: theme.legend.titleFontSize,
        orient: theme.legend.position
      },
      grid: {
        color: theme.grid.color,
        strokeWidth: theme.grid.width,
        strokeDash: theme.grid.dashed ? [4, 4] : [],
        opacity: theme.grid.opacity
      },
      range: {
        category: colors,
        ramp: colors
      }
    }
  };
}

export function mergePlotOptions(options, themeOptions) {
  if (!themeOptions) return options;
  if (!options) return themeOptions;

  const result = {...options};

  for (const key of Object.keys(themeOptions)) {
    if (options[key] === undefined) {
      result[key] = themeOptions[key];
    } else if (
      typeof themeOptions[key] === "object" &&
      themeOptions[key] !== null &&
      !Array.isArray(themeOptions[key]) &&
      typeof options[key] === "object" &&
      options[key] !== null &&
      !Array.isArray(options[key])
    ) {
      result[key] = mergePlotOptions(options[key], themeOptions[key]);
    }
  }

  return result;
}

export function mergeDeep(target, source) {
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

export const chartTheme = {
  getChartTheme,
  refreshChartTheme,
  setChartTheme,
  getCategoricalColors,
  getSequentialColors,
  getDivergingColors,
  toPlotOptions,
  toVegaLiteConfig,
  mergePlotOptions,
  mergeDeep,
  DEFAULT_COLOR_PALETTES,
  DEFAULT_CHART_THEME
};

export default chartTheme;
