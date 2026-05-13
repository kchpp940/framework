import assert from "node:assert";
import {
  getChartTheme,
  setChartTheme,
  subscribeToChartTheme,
  setAutoApply,
  isAutoApplyEnabled,
  getVegaLiteTheme,
  getVgplotTheme,
  getPlotTheme,
  mergeChartTheme
} from "../../../src/client/stdlib/chartTheme.js";

const testTheme = {
  background: "#1a1a2e",
  foreground: "#eaeaea",
  font: {
    family: "Inter, sans-serif",
    size: 14,
    titleSize: 16,
    labelSize: 11,
    tickSize: 10,
    legendSize: 11
  },
  grid: {
    show: true,
    width: 1,
    opacity: 0.5,
    color: "#4a4a6a"
  },
  color: {
    strategy: "categorical",
    scheme: "observable10"
  }
};

describe("chartTheme", () => {
  beforeEach(() => {
    setChartTheme(null);
    setAutoApply(true);
  });

  describe("getChartTheme/setChartTheme", () => {
    it("returns null by default", () => {
      assert.strictEqual(getChartTheme(), null);
    });

    it("returns the current theme after setting", () => {
      setChartTheme(testTheme);
      assert.strictEqual(getChartTheme(), testTheme);
    });

    it("allows setting theme to null", () => {
      setChartTheme(testTheme);
      setChartTheme(null);
      assert.strictEqual(getChartTheme(), null);
    });
  });

  describe("subscribeToChartTheme", () => {
    it("calls subscriber when theme changes", () => {
      let receivedTheme = null;
      const unsubscribe = subscribeToChartTheme((theme) => {
        receivedTheme = theme;
      });

      setChartTheme(testTheme);
      assert.strictEqual(receivedTheme, testTheme);
      unsubscribe();
    });

    it("unsubscribes from theme changes", () => {
      let callCount = 0;
      const unsubscribe = subscribeToChartTheme(() => {
        callCount++;
      });

      setChartTheme(testTheme);
      assert.strictEqual(callCount, 1);

      unsubscribe();
      setChartTheme({ background: "#fff" });
      assert.strictEqual(callCount, 1);
    });
  });

  describe("setAutoApply/isAutoApplyEnabled", () => {
    it("is enabled by default", () => {
      assert.strictEqual(isAutoApplyEnabled(), true);
    });

    it("can be disabled", () => {
      setAutoApply(false);
      assert.strictEqual(isAutoApplyEnabled(), false);
    });

    it("can be re-enabled", () => {
      setAutoApply(false);
      setAutoApply(true);
      assert.strictEqual(isAutoApplyEnabled(), true);
    });
  });

  describe("getVegaLiteTheme", () => {
    it("returns user config unchanged when no theme set", () => {
      const userConfig = { background: "#fff" };
      const result = getVegaLiteTheme(userConfig);
      assert.deepStrictEqual(result, userConfig);
    });

    it("merges theme into user config", () => {
      setChartTheme(testTheme);
      const result = getVegaLiteTheme({});

      assert.strictEqual(result.background, testTheme.background);
      assert.strictEqual(result.config.axis.domainColor, testTheme.foreground);
      assert.strictEqual(result.config.style.fontFamily, testTheme.font.family);
    });

    it("user explicit config takes priority", () => {
      setChartTheme(testTheme);
      const userConfig = {
        background: "#user-bg",
        config: {
          axis: { domainColor: "#user-color" }
        }
      };

      const result = getVegaLiteTheme(userConfig);

      assert.strictEqual(result.background, "#user-bg");
      assert.strictEqual(result.config.axis.domainColor, "#user-color");
    });

    it("does not override user false/null values", () => {
      setChartTheme({ background: "#theme-bg" });
      const userConfig = { background: null };
      const result = getVegaLiteTheme(userConfig);
      assert.strictEqual(result.background, null);
    });

    it("applies theme defaults when user config empty", () => {
      setChartTheme(testTheme);
      const result = getVegaLiteTheme({});
      assert.strictEqual(result.background, testTheme.background);
      assert.strictEqual(result.config.range.category, testTheme.color.scheme);
    });

    it("handles deep merging of nested config", () => {
      setChartTheme({
        foreground: "#theme-fg",
        font: { family: "Theme Font" }
      });

      const userConfig = {
        config: {
          legend: { titleFontSize: 12 }
        }
      };

      const result = getVegaLiteTheme(userConfig);

      assert.strictEqual(result.config.axis.domainColor, "#theme-fg");
      assert.strictEqual(result.config.style.fontFamily, "Theme Font");
      assert.strictEqual(result.config.legend.titleFontSize, 12);
    });
  });

  describe("getVgplotTheme", () => {
    it("returns user config unchanged when no theme set", () => {
      const userConfig = { background: "#fff" };
      const result = getVgplotTheme(userConfig);
      assert.deepStrictEqual(result, userConfig);
    });

    it("merges theme into user config", () => {
      setChartTheme(testTheme);
      const result = getVgplotTheme({});

      assert.strictEqual(result.background, testTheme.background);
      assert.strictEqual(result.foreground, testTheme.foreground);
      assert.strictEqual(result.fontFamily, testTheme.font.family);
      assert.strictEqual(result.colorScheme, testTheme.color.scheme);
    });

    it("user explicit config takes priority", () => {
      setChartTheme(testTheme);
      const userConfig = {
        background: "#user-bg",
        foreground: "#user-fg"
      };

      const result = getVgplotTheme(userConfig);

      assert.strictEqual(result.background, "#user-bg");
      assert.strictEqual(result.foreground, "#user-fg");
    });

    it("does not override user null values", () => {
      setChartTheme({ background: "#theme-bg" });
      const userConfig = { background: null };
      const result = getVgplotTheme(userConfig);
      assert.strictEqual(result.background, null);
    });

    it("applies theme defaults when user config empty", () => {
      setChartTheme(testTheme);
      const result = getVgplotTheme({});
      assert.strictEqual(result.background, testTheme.background);
    });
  });

  describe("getPlotTheme", () => {
    it("returns user config unchanged when no theme set", () => {
      const userConfig = { color: "red" };
      const result = getPlotTheme(userConfig);
      assert.deepStrictEqual(result, userConfig);
    });

    it("merges theme into user config", () => {
      setChartTheme(testTheme);
      const result = getPlotTheme({});

      assert.strictEqual(result.style.background, testTheme.background);
      assert.strictEqual(result.style.color, testTheme.foreground);
      assert.strictEqual(result.style.fontFamily, testTheme.font.family);
      assert.strictEqual(result.color, testTheme.color.scheme);
    });

    it("user explicit config takes priority", () => {
      setChartTheme(testTheme);
      const userConfig = {
        style: {
          background: "#user-bg",
          color: "#user-fg"
        },
        color: "user-scheme"
      };

      const result = getPlotTheme(userConfig);

      assert.strictEqual(result.style.background, "#user-bg");
      assert.strictEqual(result.style.color, "#user-fg");
      assert.strictEqual(result.color, "user-scheme");
    });

    it("does not override user null values", () => {
      setChartTheme({ background: "#theme-bg" });
      const userConfig = { style: { background: null } };
      const result = getPlotTheme(userConfig);
      assert.strictEqual(result.style.background, null);
    });

    it("applies theme defaults when user config empty", () => {
      setChartTheme(testTheme);
      const result = getPlotTheme({});
      assert.strictEqual(result.style.background, testTheme.background);
    });
  });

  describe("mergeChartTheme", () => {
    it("defaults to vega-lite library", () => {
      setChartTheme(testTheme);
      const result = mergeChartTheme({});
      assert.strictEqual(result.background, testTheme.background);
    });

    it("supports vega-lite library", () => {
      setChartTheme(testTheme);
      const result = mergeChartTheme({}, "vega-lite");
      assert.strictEqual(result.config.axis.domainColor, testTheme.foreground);
    });

    it("supports vgplot library", () => {
      setChartTheme(testTheme);
      const result = mergeChartTheme({}, "vgplot");
      assert.strictEqual(result.foreground, testTheme.foreground);
    });

    it("supports plot library", () => {
      setChartTheme(testTheme);
      const result = mergeChartTheme({}, "plot");
      assert.strictEqual(result.style.background, testTheme.background);
    });

    it("returns user config unchanged for unknown library", () => {
      setChartTheme(testTheme);
      const userConfig = { custom: "value" };
      const result = mergeChartTheme(userConfig, "unknown");
      assert.deepStrictEqual(result, userConfig);
    });

    it("returns user config unchanged when no theme", () => {
      const userConfig = { custom: "value" };
      const result = mergeChartTheme(userConfig, "vega-lite");
      assert.deepStrictEqual(result, userConfig);
    });
  });
});
