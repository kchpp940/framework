export function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function deepMerge(target, source) {
  const result = {...target};
  for (const [key, value] of Object.entries(source)) {
    if (isPlainObject(value) && isPlainObject(result[key])) {
      result[key] = deepMerge(result[key], value);
    } else {
      result[key] = value;
    }
  }
  return result;
}

export function getThemeConfig(getColor) {
  return {
    background: "transparent",
    view: {
      stroke: getColor("--theme-foreground-faint"),
    },
    title: {
      color: getColor("--theme-foreground-alt"),
      subtitleColor: getColor("--theme-foreground-muted"),
    },
    style: {
      "guide-label": {
        fill: getColor("--theme-foreground-muted"),
      },
      "guide-title": {
        fill: getColor("--theme-foreground"),
      },
    },
    axis: {
      domainColor: getColor("--theme-foreground-faint"),
      gridColor: getColor("--theme-foreground-faintest"),
      tickColor: getColor("--theme-foreground-faint"),
    },
    legend: {
      labelColor: getColor("--theme-foreground-muted"),
      titleColor: getColor("--theme-foreground"),
    },
    tooltip: {
      fill: getColor("--theme-background-alt"),
      stroke: getColor("--theme-foreground-fainter"),
      labelColor: getColor("--theme-foreground"),
      titleColor: getColor("--theme-foreground-alt"),
    },
  };
}

export function mergeTheme(spec, themeConfig) {
  if (!spec) {
    return spec;
  }

  if (spec.config) {
    return {
      ...spec,
      config: deepMerge(themeConfig, spec.config),
    };
  }

  return {
    ...spec,
    config: themeConfig,
  };
}
