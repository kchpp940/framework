let currentTheme = null;
const subscribers = new Set();
let autoApply = true;

export function getChartTheme() {
  return currentTheme;
}

export function setChartTheme(theme) {
  currentTheme = theme;
  for (const subscriber of subscribers) {
    try {
      subscriber(theme);
    } catch (error) {
      console.error("Error in chart theme subscriber:", error);
    }
  }
}

export function subscribeToChartTheme(callback) {
  subscribers.add(callback);
  return () => subscribers.delete(callback);
}

export function setAutoApply(enabled) {
  autoApply = enabled;
}

export function isAutoApplyEnabled() {
  return autoApply;
}

export function getVegaLiteTheme(userConfig = {}) {
  if (!currentTheme) {
    return userConfig;
  }

  const theme = currentTheme;
  const result = {...userConfig};

  if (userConfig.config) {
    result.config = mergeVegaLiteConfig(themeToVegaLiteConfig(theme), userConfig.config);
  } else {
    Object.assign(result, mergeThemeIntoVegaLiteConfig(theme, userConfig));
  }

  return result;
}

export function getVgplotTheme(userConfig = {}) {
  if (!currentTheme) {
    return userConfig;
  }

  const theme = currentTheme;
  const result = {...userConfig};

  Object.assign(result, mergeThemeIntoVgplotConfig(theme, userConfig));

  return result;
}

export function getPlotTheme(userConfig = {}) {
  if (!currentTheme) {
    return userConfig;
  }

  const theme = currentTheme;
  const result = {...userConfig};

  Object.assign(result, mergeThemeIntoPlotConfig(theme, userConfig));

  return result;
}

export function mergeChartTheme(userConfig = {}, library = "vega-lite") {
  if (!currentTheme) {
    return userConfig;
  }

  switch (library) {
    case "vega-lite":
      return getVegaLiteTheme(userConfig);
    case "vgplot":
      return getVgplotTheme(userConfig);
    case "plot":
      return getPlotTheme(userConfig);
    default:
      return userConfig;
  }
}

function themeToVegaLiteConfig(theme) {
  const config = {};

  if (theme.foreground) {
    config.axis = {
      domainColor: theme.foreground,
      tickColor: theme.foreground,
      labelColor: theme.foreground,
      titleColor: theme.foreground
    };
    config.legend = {
      labelColor: theme.foreground,
      titleColor: theme.foreground
    };
    config.title = {
      color: theme.foreground
    };
    config.header = {
      labelColor: theme.foreground,
      titleColor: theme.foreground
    };
  }

  if (theme.font) {
    config.style = {
      fontFamily: theme.font.family
    };
    config.title = {
      ...config.title,
      fontFamily: theme.font.family,
      fontSize: theme.font.titleSize
    };
    config.axis = {
      ...config.axis,
      labelFontSize: theme.font.labelSize,
      titleFontSize: theme.font.titleSize,
      tickFontSize: theme.font.tickSize
    };
    config.legend = {
      ...config.legend,
      labelFontSize: theme.font.legendSize,
      titleFontSize: theme.font.titleSize
    };
  }

  if (theme.grid) {
    config.axis = {
      ...config.axis,
      gridWidth: theme.grid.width,
      gridOpacity: theme.grid.opacity,
      gridColor: theme.grid.color
    };
  }

  if (theme.color && theme.color.scheme) {
    config.range = {
      category: theme.color.scheme
    };
  }

  return config;
}

function mergeThemeIntoVegaLiteConfig(theme, config) {
  const result = {...config};

  if (theme.background !== undefined) {
    if (!("background" in result)) {
      result.background = theme.background;
    }
  }

  const vegaLiteConfig = themeToVegaLiteConfig(theme);
  if (Object.keys(vegaLiteConfig).length > 0) {
    result.config = mergeVegaLiteConfig(vegaLiteConfig, config.config || {});
  }

  return result;
}

function mergeVegaLiteConfig(themeConfig, userConfig) {
  if (!themeConfig) return userConfig;
  if (!userConfig) return themeConfig;
  return deepMerge(themeConfig, userConfig);
}

function mergeThemeIntoVgplotConfig(theme, config) {
  const result = {...config};

  if (theme.background !== undefined) {
    if (!("background" in result)) {
      result.background = theme.background;
    }
  }

  if (theme.foreground) {
    if (!("foreground" in result)) {
      result.foreground = theme.foreground;
    }
  }

  if (theme.font && theme.font.family) {
    if (!("fontFamily" in result)) {
      result.fontFamily = theme.font.family;
    }
  }

  if (theme.color && theme.color.scheme) {
    if (!("colorScheme" in result)) {
      result.colorScheme = theme.color.scheme;
    }
  }

  return result;
}

function mergeThemeIntoPlotConfig(theme, config) {
  const result = {...config};

  if (theme.background !== undefined) {
    result.style = result.style || {};
    if (!("background" in result.style)) {
      result.style.background = theme.background;
    }
  }

  if (theme.foreground) {
    result.style = result.style || {};
    if (!("color" in result.style)) {
      result.style.color = theme.foreground;
    }
  }

  if (theme.font && theme.font.family) {
    result.style = result.style || {};
    if (!("fontFamily" in result.style)) {
      result.style.fontFamily = theme.font.family;
    }
  }

  if (theme.color && theme.color.scheme) {
    if (!("color" in result)) {
      result.color = theme.color.scheme;
    }
  }

  return result;
}

function deepMerge(target, source) {
  const output = {...target};

  for (const key in source) {
    if (source[key] && typeof source[key] === "object" && !Array.isArray(source[key])) {
      output[key] = deepMerge(target[key] || {}, source[key]);
    } else {
      output[key] = source[key];
    }
  }

  return output;
}
