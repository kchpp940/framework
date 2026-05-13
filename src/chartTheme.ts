export interface ChartAxis {
  show?: boolean;
  tickCount?: number;
  labelColor?: string;
  titleColor?: string;
  tickColor?: string;
  domainColor?: string;
  labelFontSize?: number;
  titleFontSize?: number;
  tickFontSize?: number;
}

export interface ChartGrid {
  show?: boolean;
  color?: string;
  width?: number;
  dashed?: boolean;
  opacity?: number;
}

export interface ChartLegend {
  show?: boolean;
  position?: "top" | "bottom" | "left" | "right" | "top-left" | "top-right" | "bottom-left" | "bottom-right";
  labelColor?: string;
  titleColor?: string;
  labelFontSize?: number;
  titleFontSize?: number;
  padding?: number;
}

export interface ChartTooltip {
  show?: boolean;
  backgroundColor?: string;
  labelColor?: string;
  valueColor?: string;
  titleColor?: string;
  borderColor?: string;
  padding?: number;
}

export interface ChartFont {
  family?: string;
  size?: number;
  titleSize?: number;
  labelSize?: number;
  tickSize?: number;
  legendSize?: number;
}

export interface ColorPalette {
  name?: string;
  scheme?: string[];
  type?: "categorical" | "sequential" | "diverging";
}

export interface ChartTable {
  headerBackground?: string;
  headerTextColor?: string;
  rowBackground?: string;
  rowAlternateBackground?: string;
}

export interface ChartTheme {
  background?: string;
  foreground?: string;
  font?: ChartFont;
  x?: ChartAxis;
  y?: ChartAxis;
  grid?: ChartGrid;
  legend?: ChartLegend;
  tooltip?: ChartTooltip;
  color?: {
    strategy?: "categorical" | "sequential" | "diverging";
    scheme?: string | string[];
  };
  table?: ChartTable;
}

export interface ChartThemeSpec {
  background?: unknown;
  foreground?: unknown;
  font?: unknown;
  x?: unknown;
  y?: unknown;
  grid?: unknown;
  legend?: unknown;
  tooltip?: unknown;
  color?: unknown;
  table?: unknown;
}

interface ChartFontSpec {
  family?: unknown;
  size?: unknown;
  titleSize?: unknown;
  labelSize?: unknown;
  tickSize?: unknown;
  legendSize?: unknown;
}

interface ChartAxisSpec {
  show?: unknown;
  tickCount?: unknown;
  labelColor?: unknown;
  titleColor?: unknown;
  tickColor?: unknown;
  domainColor?: unknown;
  labelFontSize?: unknown;
  titleFontSize?: unknown;
  tickFontSize?: unknown;
}

interface ChartGridSpec {
  show?: unknown;
  color?: unknown;
  width?: unknown;
  dashed?: unknown;
  opacity?: unknown;
}

interface ChartLegendSpec {
  show?: unknown;
  position?: unknown;
  labelColor?: unknown;
  titleColor?: unknown;
  labelFontSize?: unknown;
  titleFontSize?: unknown;
  padding?: unknown;
}

interface ChartTooltipSpec {
  show?: unknown;
  backgroundColor?: unknown;
  labelColor?: unknown;
  valueColor?: unknown;
  titleColor?: unknown;
  borderColor?: unknown;
  padding?: unknown;
}

interface ChartColorSpec {
  strategy?: unknown;
  scheme?: unknown;
}

interface ChartTableSpec {
  headerBackground?: unknown;
  headerTextColor?: unknown;
  rowBackground?: unknown;
  rowAlternateBackground?: unknown;
}

export const DEFAULT_COLOR_PALETTES: Record<string, string[]> = {
  categorical: ["#4269d0", "#3ca951", "#ff725c", "#efb118", "#7c4dff", "#00bcd4", "#f44336", "#9c27b0"],
  sequential: ["#e8f5e9", "#c8e6c9", "#a5d6a7", "#81c784", "#66bb6a", "#4caf50", "#43a047", "#388e3c"],
  diverging: ["#ef5350", "#ff7043", "#ffa726", "#ffee58", "#ffee58", "#66bb6a", "#42a5f5", "#5c6bc0"]
};

export const DEFAULT_CHART_THEME: ChartTheme = {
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
    tickCount: 5
  },
  y: {
    show: true,
    tickCount: 5
  },
  grid: {
    show: true,
    width: 1,
    dashed: false,
    opacity: 0.1
  },
  legend: {
    show: true,
    position: "top",
    padding: 8
  },
  tooltip: {
    show: true,
    padding: 8
  },
  color: {
    strategy: "categorical"
  }
};

function normalizeChartFont(spec?: ChartFontSpec): ChartFont {
  if (!spec) return {};
  const font: ChartFont = {};
  if (spec.family !== undefined) font.family = String(spec.family);
  if (spec.size !== undefined) font.size = Number(spec.size);
  if (spec.titleSize !== undefined) font.titleSize = Number(spec.titleSize);
  if (spec.labelSize !== undefined) font.labelSize = Number(spec.labelSize);
  if (spec.tickSize !== undefined) font.tickSize = Number(spec.tickSize);
  if (spec.legendSize !== undefined) font.legendSize = Number(spec.legendSize);
  return font;
}

function normalizeChartAxis(spec?: ChartAxisSpec): ChartAxis {
  if (!spec) return {};
  const axis: ChartAxis = {};
  if (spec.show !== undefined) axis.show = Boolean(spec.show);
  if (spec.tickCount !== undefined) axis.tickCount = Number(spec.tickCount);
  if (spec.labelColor !== undefined) axis.labelColor = String(spec.labelColor);
  if (spec.titleColor !== undefined) axis.titleColor = String(spec.titleColor);
  if (spec.tickColor !== undefined) axis.tickColor = String(spec.tickColor);
  if (spec.domainColor !== undefined) axis.domainColor = String(spec.domainColor);
  if (spec.labelFontSize !== undefined) axis.labelFontSize = Number(spec.labelFontSize);
  if (spec.titleFontSize !== undefined) axis.titleFontSize = Number(spec.titleFontSize);
  if (spec.tickFontSize !== undefined) axis.tickFontSize = Number(spec.tickFontSize);
  return axis;
}

function normalizeChartGrid(spec?: ChartGridSpec): ChartGrid {
  if (!spec) return {};
  const grid: ChartGrid = {};
  if (spec.show !== undefined) grid.show = Boolean(spec.show);
  if (spec.color !== undefined) grid.color = String(spec.color);
  if (spec.width !== undefined) grid.width = Number(spec.width);
  if (spec.dashed !== undefined) grid.dashed = Boolean(spec.dashed);
  if (spec.opacity !== undefined) grid.opacity = Number(spec.opacity);
  return grid;
}

function normalizeChartLegend(spec?: ChartLegendSpec): ChartLegend {
  if (!spec) return {};
  const legend: ChartLegend = {};
  if (spec.show !== undefined) legend.show = Boolean(spec.show);
  if (spec.position !== undefined) {
    const position = String(spec.position);
    const validPositions = ["top", "bottom", "left", "right", "top-left", "top-right", "bottom-left", "bottom-right"];
    if (validPositions.includes(position)) {
      legend.position = position as ChartLegend["position"];
    }
  }
  if (spec.labelColor !== undefined) legend.labelColor = String(spec.labelColor);
  if (spec.titleColor !== undefined) legend.titleColor = String(spec.titleColor);
  if (spec.labelFontSize !== undefined) legend.labelFontSize = Number(spec.labelFontSize);
  if (spec.titleFontSize !== undefined) legend.titleFontSize = Number(spec.titleFontSize);
  if (spec.padding !== undefined) legend.padding = Number(spec.padding);
  return legend;
}

function normalizeChartTooltip(spec?: ChartTooltipSpec): ChartTooltip {
  if (!spec) return {};
  const tooltip: ChartTooltip = {};
  if (spec.show !== undefined) tooltip.show = Boolean(spec.show);
  if (spec.backgroundColor !== undefined) tooltip.backgroundColor = String(spec.backgroundColor);
  if (spec.labelColor !== undefined) tooltip.labelColor = String(spec.labelColor);
  if (spec.valueColor !== undefined) tooltip.valueColor = String(spec.valueColor);
  if (spec.titleColor !== undefined) tooltip.titleColor = String(spec.titleColor);
  if (spec.borderColor !== undefined) tooltip.borderColor = String(spec.borderColor);
  if (spec.padding !== undefined) tooltip.padding = Number(spec.padding);
  return tooltip;
}

function normalizeChartColor(spec?: ChartColorSpec): {
  strategy?: "categorical" | "sequential" | "diverging";
  scheme?: string | string[];
} {
  if (!spec) return {};
  const color: {
    strategy?: "categorical" | "sequential" | "diverging";
    scheme?: string | string[];
  } = {};
  if (spec.strategy !== undefined) {
    const strategy = String(spec.strategy);
    const validStrategies = ["categorical", "sequential", "diverging"];
    if (validStrategies.includes(strategy)) {
      color.strategy = strategy as "categorical" | "sequential" | "diverging";
    }
  }
  if (spec.scheme !== undefined) {
    if (Array.isArray(spec.scheme)) {
      color.scheme = spec.scheme.map(String);
    } else {
      color.scheme = String(spec.scheme);
    }
  }
  return color;
}

function normalizeChartTable(spec?: ChartTableSpec): ChartTable {
  if (!spec) return {};
  const table: ChartTable = {};
  if (spec.headerBackground !== undefined) table.headerBackground = String(spec.headerBackground);
  if (spec.headerTextColor !== undefined) table.headerTextColor = String(spec.headerTextColor);
  if (spec.rowBackground !== undefined) table.rowBackground = String(spec.rowBackground);
  if (spec.rowAlternateBackground !== undefined) table.rowAlternateBackground = String(spec.rowAlternateBackground);
  return table;
}

function mergeObject<T>(target: T | undefined, source: T | undefined): T {
  return {...(source || {}), ...(target || {})} as T;
}

export function normalizeChartTheme(spec?: ChartThemeSpec): ChartTheme {
  if (!spec || Object.keys(spec).length === 0) return {...DEFAULT_CHART_THEME};

  const theme: ChartTheme = {};

  if (spec.background !== undefined) theme.background = String(spec.background);
  if (spec.foreground !== undefined) theme.foreground = String(spec.foreground);
  if (spec.font !== undefined) theme.font = normalizeChartFont(spec.font as ChartFontSpec);
  if (spec.x !== undefined) theme.x = normalizeChartAxis(spec.x as ChartAxisSpec);
  if (spec.y !== undefined) theme.y = normalizeChartAxis(spec.y as ChartAxisSpec);
  if (spec.grid !== undefined) theme.grid = normalizeChartGrid(spec.grid as ChartGridSpec);
  if (spec.legend !== undefined) theme.legend = normalizeChartLegend(spec.legend as ChartLegendSpec);
  if (spec.tooltip !== undefined) theme.tooltip = normalizeChartTooltip(spec.tooltip as ChartTooltipSpec);
  if (spec.color !== undefined) theme.color = normalizeChartColor(spec.color as ChartColorSpec);
  if (spec.table !== undefined) theme.table = normalizeChartTable(spec.table as ChartTableSpec);

  return mergeChartTheme(theme, DEFAULT_CHART_THEME);
}

export function mergeChartTheme(theme: ChartTheme, defaultTheme: ChartTheme = DEFAULT_CHART_THEME): ChartTheme {
  return {
    background: theme.background ?? defaultTheme.background,
    foreground: theme.foreground ?? defaultTheme.foreground,
    font: mergeObject(theme.font, defaultTheme.font),
    x: mergeObject(theme.x, defaultTheme.x),
    y: mergeObject(theme.y, defaultTheme.y),
    grid: mergeObject(theme.grid, defaultTheme.grid),
    legend: mergeObject(theme.legend, defaultTheme.legend),
    tooltip: mergeObject(theme.tooltip, defaultTheme.tooltip),
    color: mergeObject(theme.color, defaultTheme.color),
    table: mergeObject(theme.table, defaultTheme.table)
  };
}

export function chartThemeToCSSVars(theme: ChartTheme): Record<string, string> {
  const vars: Record<string, string> = {};

  if (theme.background) vars["--plot-background"] = theme.background;
  if (theme.foreground) vars["--plot-foreground"] = theme.foreground;

  if (theme.font) {
    if (theme.font.family) vars["--plot-font-family"] = theme.font.family;
    if (theme.font.size !== undefined) vars["--plot-font-size"] = `${theme.font.size}px`;
    if (theme.font.titleSize !== undefined) vars["--plot-font-title-size"] = `${theme.font.titleSize}px`;
    if (theme.font.labelSize !== undefined) vars["--plot-font-label-size"] = `${theme.font.labelSize}px`;
    if (theme.font.tickSize !== undefined) vars["--plot-font-tick-size"] = `${theme.font.tickSize}px`;
    if (theme.font.legendSize !== undefined) vars["--plot-font-legend-size"] = `${theme.font.legendSize}px`;
  }

  if (theme.x) {
    if (theme.x.show !== undefined) vars["--plot-x-show"] = String(theme.x.show);
    if (theme.x.tickCount !== undefined) vars["--plot-x-tick-count"] = String(theme.x.tickCount);
    if (theme.x.labelColor) vars["--plot-x-label-color"] = theme.x.labelColor;
    if (theme.x.titleColor) vars["--plot-x-title-color"] = theme.x.titleColor;
    if (theme.x.tickColor) vars["--plot-x-tick-color"] = theme.x.tickColor;
    if (theme.x.domainColor) vars["--plot-x-domain-color"] = theme.x.domainColor;
    if (theme.x.labelFontSize !== undefined) vars["--plot-x-label-font-size"] = `${theme.x.labelFontSize}px`;
    if (theme.x.titleFontSize !== undefined) vars["--plot-x-title-font-size"] = `${theme.x.titleFontSize}px`;
    if (theme.x.tickFontSize !== undefined) vars["--plot-x-tick-font-size"] = `${theme.x.tickFontSize}px`;
  }

  if (theme.y) {
    if (theme.y.show !== undefined) vars["--plot-y-show"] = String(theme.y.show);
    if (theme.y.tickCount !== undefined) vars["--plot-y-tick-count"] = String(theme.y.tickCount);
    if (theme.y.labelColor) vars["--plot-y-label-color"] = theme.y.labelColor;
    if (theme.y.titleColor) vars["--plot-y-title-color"] = theme.y.titleColor;
    if (theme.y.tickColor) vars["--plot-y-tick-color"] = theme.y.tickColor;
    if (theme.y.domainColor) vars["--plot-y-domain-color"] = theme.y.domainColor;
    if (theme.y.labelFontSize !== undefined) vars["--plot-y-label-font-size"] = `${theme.y.labelFontSize}px`;
    if (theme.y.titleFontSize !== undefined) vars["--plot-y-title-font-size"] = `${theme.y.titleFontSize}px`;
    if (theme.y.tickFontSize !== undefined) vars["--plot-y-tick-font-size"] = `${theme.y.tickFontSize}px`;
  }

  if (theme.grid) {
    if (theme.grid.show !== undefined) vars["--plot-grid-show"] = String(theme.grid.show);
    if (theme.grid.color) vars["--plot-grid-color"] = theme.grid.color;
    if (theme.grid.width !== undefined) vars["--plot-grid-width"] = `${theme.grid.width}px`;
    if (theme.grid.dashed !== undefined) vars["--plot-grid-dashed"] = String(theme.grid.dashed);
    if (theme.grid.opacity !== undefined) vars["--plot-grid-opacity"] = String(theme.grid.opacity);
  }

  if (theme.legend) {
    if (theme.legend.show !== undefined) vars["--plot-legend-show"] = String(theme.legend.show);
    if (theme.legend.position) vars["--plot-legend-position"] = theme.legend.position;
    if (theme.legend.labelColor) vars["--plot-legend-label-color"] = theme.legend.labelColor;
    if (theme.legend.titleColor) vars["--plot-legend-title-color"] = theme.legend.titleColor;
    if (theme.legend.labelFontSize !== undefined)
      vars["--plot-legend-label-font-size"] = `${theme.legend.labelFontSize}px`;
    if (theme.legend.titleFontSize !== undefined)
      vars["--plot-legend-title-font-size"] = `${theme.legend.titleFontSize}px`;
    if (theme.legend.padding !== undefined) vars["--plot-legend-padding"] = `${theme.legend.padding}px`;
  }

  if (theme.tooltip) {
    if (theme.tooltip.show !== undefined) vars["--plot-tooltip-show"] = String(theme.tooltip.show);
    if (theme.tooltip.backgroundColor) vars["--plot-tooltip-background"] = theme.tooltip.backgroundColor;
    if (theme.tooltip.labelColor) vars["--plot-tooltip-label-color"] = theme.tooltip.labelColor;
    if (theme.tooltip.valueColor) vars["--plot-tooltip-value-color"] = theme.tooltip.valueColor;
    if (theme.tooltip.titleColor) vars["--plot-tooltip-title-color"] = theme.tooltip.titleColor;
    if (theme.tooltip.borderColor) vars["--plot-tooltip-border-color"] = theme.tooltip.borderColor;
    if (theme.tooltip.padding !== undefined) vars["--plot-tooltip-padding"] = `${theme.tooltip.padding}px`;
  }

  if (theme.color) {
    if (theme.color.strategy) vars["--plot-color-strategy"] = theme.color.strategy;
    if (theme.color.scheme) {
      if (Array.isArray(theme.color.scheme)) {
        vars["--plot-color-scheme"] = theme.color.scheme.join(",");
      } else {
        vars["--plot-color-scheme"] = theme.color.scheme;
      }
    }
  }

  if (theme.table) {
    if (theme.table.headerBackground) vars["--plot-table-header-background"] = theme.table.headerBackground;
    if (theme.table.headerTextColor) vars["--plot-table-header-text-color"] = theme.table.headerTextColor;
    if (theme.table.rowBackground) vars["--plot-table-row-background"] = theme.table.rowBackground;
    if (theme.table.rowAlternateBackground)
      vars["--plot-table-row-alternate-background"] = theme.table.rowAlternateBackground;
  }

  return vars;
}

export function generateChartThemeCSS(theme: ChartTheme): string {
  const vars = chartThemeToCSSVars(theme);
  if (Object.keys(vars).length === 0) return "";
  const lines = Object.entries(vars).map(([key, value]) => `  ${key}: ${value};`);
  return `:root {\n${lines.join("\n")}\n}\n`;
}

export function chartThemeToJSON(theme: ChartTheme): ChartTheme {
  return {
    background: theme.background,
    foreground: theme.foreground,
    font: theme.font,
    x: theme.x,
    y: theme.y,
    grid: theme.grid,
    legend: theme.legend,
    tooltip: theme.tooltip,
    color: theme.color,
    table: theme.table
  };
}
