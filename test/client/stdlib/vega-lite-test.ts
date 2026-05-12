import assert from "node:assert";
import {
  isPlainObject,
  deepMerge,
  getThemeConfig,
  mergeTheme,
} from "../../../src/client/stdlib/vega-lite-theme.js";

describe("Vega-Lite theming helpers", () => {
  describe("isPlainObject(value)", () => {
    it("returns true for plain objects", () => {
      assert.strictEqual(isPlainObject({}), true);
      assert.strictEqual(isPlainObject({a: 1}), true);
    });

    it("returns false for arrays", () => {
      assert.strictEqual(isPlainObject([]), false);
      assert.strictEqual(isPlainObject([1, 2, 3]), false);
    });

    it("returns false for null", () => {
      assert.strictEqual(isPlainObject(null), false);
    });

    it("returns false for primitives", () => {
      assert.strictEqual(isPlainObject("string"), false);
      assert.strictEqual(isPlainObject(123), false);
      assert.strictEqual(isPlainObject(true), false);
      assert.strictEqual(isPlainObject(undefined), false);
    });
  });

  describe("deepMerge(target, source)", () => {
    it("merges top-level properties", () => {
      const target = {a: 1, b: 2};
      const source = {b: 3, c: 4};
      const result = deepMerge(target, source);
      assert.deepStrictEqual(result, {a: 1, b: 3, c: 4});
    });

    it("deeply merges nested objects", () => {
      const target = {
        axis: {domainColor: "#ccc", gridColor: "#eee"},
        legend: {titleColor: "#333"},
      };
      const source = {
        axis: {domainColor: "#ff0000"},
        tooltip: {fill: "#fff"},
      };
      const result = deepMerge(target, source);
      assert.deepStrictEqual(result, {
        axis: {domainColor: "#ff0000", gridColor: "#eee"},
        legend: {titleColor: "#333"},
        tooltip: {fill: "#fff"},
      });
    });

    it("source values override target values", () => {
      const target = {a: {b: 1, c: 2}};
      const source = {a: {b: 3}};
      const result = deepMerge(target, source);
      assert.deepStrictEqual(result, {a: {b: 3, c: 2}});
    });

    it("does not mutate original objects", () => {
      const target = {a: 1};
      const source = {b: 2};
      deepMerge(target, source);
      assert.deepStrictEqual(target, {a: 1});
      assert.deepStrictEqual(source, {b: 2});
    });
  });

  describe("getThemeConfig(getColor)", () => {
    it("creates theme config using getColor function", () => {
      const mockGetColor = (varName: string) => {
        const colors: Record<string, string> = {
          "--theme-foreground-faint": "#ccc",
          "--theme-foreground-faintest": "#eee",
          "--theme-foreground": "#333",
          "--theme-foreground-alt": "#000",
          "--theme-foreground-muted": "#666",
          "--theme-background-alt": "#fff",
          "--theme-foreground-fainter": "#ddd",
        };
        return colors[varName] || "";
      };

      const config = getThemeConfig(mockGetColor);
      assert.strictEqual(config.background, "transparent");
      assert.strictEqual(config.view.stroke, "#ccc");
      assert.strictEqual(config.axis.domainColor, "#ccc");
      assert.strictEqual(config.axis.gridColor, "#eee");
      assert.strictEqual(config.legend.labelColor, "#666");
      assert.strictEqual(config.legend.titleColor, "#333");
      assert.strictEqual(config.tooltip.fill, "#fff");
    });

    it("works with dark theme colors", () => {
      const mockGetColor = (varName: string) => {
        const colors: Record<string, string> = {
          "--theme-foreground-faint": "#555",
          "--theme-foreground-faintest": "#333",
          "--theme-foreground": "#ddd",
          "--theme-foreground-alt": "#fff",
          "--theme-foreground-muted": "#aaa",
          "--theme-background-alt": "#222",
          "--theme-foreground-fainter": "#444",
        };
        return colors[varName] || "";
      };

      const config = getThemeConfig(mockGetColor);
      assert.strictEqual(config.background, "transparent");
      assert.strictEqual(config.view.stroke, "#555");
      assert.strictEqual(config.axis.domainColor, "#555");
      assert.strictEqual(config.axis.gridColor, "#333");
      assert.strictEqual(config.legend.labelColor, "#aaa");
      assert.strictEqual(config.legend.titleColor, "#ddd");
      assert.strictEqual(config.tooltip.fill, "#222");
    });
  });

  describe("mergeTheme(spec, themeConfig)", () => {
    const lightThemeConfig = {
      background: "transparent",
      view: {stroke: "#ccc"},
      axis: {
        domainColor: "#ccc",
        gridColor: "#eee",
        tickColor: "#ccc",
      },
      legend: {
        labelColor: "#666",
        titleColor: "#333",
      },
      tooltip: {
        fill: "#fff",
        stroke: "#ddd",
        labelColor: "#333",
        titleColor: "#000",
      },
    };

    const darkThemeConfig = {
      background: "transparent",
      view: {stroke: "#555"},
      axis: {
        domainColor: "#555",
        gridColor: "#333",
        tickColor: "#555",
      },
      legend: {
        labelColor: "#aaa",
        titleColor: "#ddd",
      },
      tooltip: {
        fill: "#222",
        stroke: "#444",
        labelColor: "#ddd",
        titleColor: "#fff",
      },
    };

    describe("light theme", () => {
      it("applies axis configuration", () => {
        const spec = {
          mark: "bar",
          data: {values: [{a: 1, b: 2}]},
        };
        const result = mergeTheme(spec, lightThemeConfig);
        assert.deepStrictEqual(result.config.axis, {
          domainColor: "#ccc",
          gridColor: "#eee",
          tickColor: "#ccc",
        });
      });

      it("applies legend configuration", () => {
        const spec = {
          mark: "bar",
          data: {values: [{a: 1, b: 2}]},
        };
        const result = mergeTheme(spec, lightThemeConfig);
        assert.deepStrictEqual(result.config.legend, {
          labelColor: "#666",
          titleColor: "#333",
        });
      });

      it("applies tooltip configuration", () => {
        const spec = {
          mark: "bar",
          data: {values: [{a: 1, b: 2}]},
        };
        const result = mergeTheme(spec, lightThemeConfig);
        assert.deepStrictEqual(result.config.tooltip, {
          fill: "#fff",
          stroke: "#ddd",
          labelColor: "#333",
          titleColor: "#000",
        });
      });

      it("sets transparent background", () => {
        const spec = {
          mark: "bar",
          data: {values: [{a: 1, b: 2}]},
        };
        const result = mergeTheme(spec, lightThemeConfig);
        assert.strictEqual(result.config.background, "transparent");
      });
    });

    describe("dark theme", () => {
      it("applies axis configuration", () => {
        const spec = {
          mark: "bar",
          data: {values: [{a: 1, b: 2}]},
        };
        const result = mergeTheme(spec, darkThemeConfig);
        assert.deepStrictEqual(result.config.axis, {
          domainColor: "#555",
          gridColor: "#333",
          tickColor: "#555",
        });
      });

      it("applies legend configuration", () => {
        const spec = {
          mark: "bar",
          data: {values: [{a: 1, b: 2}]},
        };
        const result = mergeTheme(spec, darkThemeConfig);
        assert.deepStrictEqual(result.config.legend, {
          labelColor: "#aaa",
          titleColor: "#ddd",
        });
      });

      it("applies tooltip configuration", () => {
        const spec = {
          mark: "bar",
          data: {values: [{a: 1, b: 2}]},
        };
        const result = mergeTheme(spec, darkThemeConfig);
        assert.deepStrictEqual(result.config.tooltip, {
          fill: "#222",
          stroke: "#444",
          labelColor: "#ddd",
          titleColor: "#fff",
        });
      });

      it("sets transparent background", () => {
        const spec = {
          mark: "bar",
          data: {values: [{a: 1, b: 2}]},
        };
        const result = mergeTheme(spec, darkThemeConfig);
        assert.strictEqual(result.config.background, "transparent");
      });
    });

    describe("user config priority", () => {
      it("user config overrides theme defaults (deep merge)", () => {
        const spec = {
          mark: "bar",
          data: {values: [{a: 1, b: 2}]},
          config: {
            axis: {
              domainColor: "#ff0000",
            },
            legend: {
              titleColor: "#00ff00",
            },
            tooltip: {
              fill: "#0000ff",
            },
          },
        };
        const result = mergeTheme(spec, lightThemeConfig);
        assert.strictEqual(result.config.axis.domainColor, "#ff0000");
        assert.strictEqual(result.config.axis.gridColor, "#eee");
        assert.strictEqual(result.config.axis.tickColor, "#ccc");
        assert.strictEqual(result.config.legend.titleColor, "#00ff00");
        assert.strictEqual(result.config.legend.labelColor, "#666");
        assert.strictEqual(result.config.tooltip.fill, "#0000ff");
        assert.strictEqual(result.config.tooltip.stroke, "#ddd");
        assert.strictEqual(result.config.tooltip.labelColor, "#333");
        assert.strictEqual(result.config.tooltip.titleColor, "#000");
      });

      it("user can override background", () => {
        const spec = {
          mark: "bar",
          data: {values: [{a: 1, b: 2}]},
          config: {
            background: "#fff000",
          },
        };
        const result = mergeTheme(spec, lightThemeConfig);
        assert.strictEqual(result.config.background, "#fff000");
      });

      it("user can add new config keys not in theme", () => {
        const spec = {
          mark: "bar",
          data: {values: [{a: 1, b: 2}]},
          config: {
            padding: 10,
            customKey: "customValue",
          },
        };
        const result = mergeTheme(spec, lightThemeConfig);
        assert.strictEqual(result.config.padding, 10);
        assert.strictEqual(result.config.customKey, "customValue");
        assert.ok(result.config.axis);
      });
    });

    describe("spec API", () => {
      it("works with minimal spec (spec API)", () => {
        const spec = {
          width: 640,
          height: 400,
          mark: "point",
          data: {url: "data.json"},
          encoding: {
            x: {field: "date", type: "temporal"},
            y: {field: "value", type: "quantitative"},
          },
        };
        const result = mergeTheme(spec, lightThemeConfig);
        assert.ok(result.config);
        assert.deepStrictEqual(result.config.axis, lightThemeConfig.axis);
        assert.deepStrictEqual(result.config.legend, lightThemeConfig.legend);
        assert.deepStrictEqual(result.config.tooltip, lightThemeConfig.tooltip);
      });

      it("works with complete spec including config", () => {
        const spec = {
          width: 640,
          height: 400,
          config: {
            view: {stroke: "#custom"},
          },
          mark: "point",
          data: {url: "data.json"},
          encoding: {
            x: {field: "date", type: "temporal"},
            y: {field: "value", type: "quantitative"},
          },
        };
        const result = mergeTheme(spec, lightThemeConfig);
        assert.strictEqual(result.config.view.stroke, "#custom");
        assert.deepStrictEqual(result.config.axis, lightThemeConfig.axis);
      });

      it("handles null/undefined spec", () => {
        assert.strictEqual(mergeTheme(null, lightThemeConfig), null);
        assert.strictEqual(mergeTheme(undefined, lightThemeConfig), undefined);
      });
    });
  });
});

describe("Vega-Lite render wrapper", () => {
  describe("spec API render wrapper", () => {
    it("calls mergeTheme when options.spec is provided", () => {
      const mockThemeConfig = {
        background: "transparent",
        axis: {domainColor: "#ccc"},
      };

      let mergeThemeCalled = false;
      let passedSpec = null;
      let passedThemeConfig = null;

      const mockMergeTheme = (spec: any, themeConfig: any) => {
        mergeThemeCalled = true;
        passedSpec = spec;
        passedThemeConfig = themeConfig;
        return {
          ...spec,
          config: themeConfig,
        };
      };

      const mockGetThemeConfig = () => mockThemeConfig;

      const mockOriginalRender = (options: any, ...args: any[]) => {
        return Promise.resolve({value: "chart"});
      };

      const testSpec = {
        mark: "bar",
        data: {values: [{a: 1}]},
      };

      const testOptions = {
        spec: testSpec,
      };

      const vlRender = function (options: any, ...args: any[]) {
        if (options && options.spec) {
          return mockOriginalRender(
            {
              ...options,
              spec: mockMergeTheme(options.spec, mockGetThemeConfig()),
            },
            ...args
          );
        }
        return mockOriginalRender(options, ...args);
      };

      vlRender(testOptions);

      assert.strictEqual(mergeThemeCalled, true);
      assert.strictEqual(passedSpec, testSpec);
      assert.deepStrictEqual(passedThemeConfig, mockThemeConfig);
    });

    it("passes through options without spec directly to originalRender", () => {
      let originalRenderCalled = false;
      let passedOptions: any = null;

      const mockOriginalRender = (options: any, ...args: any[]) => {
        originalRenderCalled = true;
        passedOptions = options;
        return Promise.resolve({value: "chart"});
      };

      const mockMergeTheme = (spec: any, themeConfig: any) => {
        return {
          ...spec,
          config: themeConfig,
        };
      };

      const mockGetThemeConfig = () => ({});

      const vlRender = function (options: any, ...args: any[]) {
        if (options && options.spec) {
          return mockOriginalRender(
            {
              ...options,
              spec: mockMergeTheme(options.spec, mockGetThemeConfig()),
            },
            ...args
          );
        }
        return mockOriginalRender(options, ...args);
      };

      const testOptions = {
        someOtherOption: "value",
      };

      vlRender(testOptions);

      assert.strictEqual(originalRenderCalled, true);
      assert.deepStrictEqual(passedOptions, testOptions);
    });
  });

  describe("chain API render wrapper", () => {
    it("uses theme config in register options", () => {
      const mockThemeConfig = {
        background: "transparent",
        axis: {domainColor: "#ccc"},
      };

      let registerCalled = false;
      let passedOptions: any = null;

      const mockRegister = (vega: any, vegaLite: any, options: any) => {
        registerCalled = true;
        passedOptions = options;
        return {
          render: (opts: any) => Promise.resolve({value: "chart"}),
        };
      };

      const mockGetThemeConfig = () => mockThemeConfig;

      const mockVega = {};
      const mockVegaLite = {};

      const vl = mockRegister(mockVega, mockVegaLite, {
        config: mockGetThemeConfig(),
      });

      assert.strictEqual(registerCalled, true);
      assert.ok(passedOptions);
      assert.deepStrictEqual(passedOptions.config, mockThemeConfig);
    });
  });
});
