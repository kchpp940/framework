import assert from "node:assert";
import { setChartTheme, setAutoApply, getVegaLiteTheme } from "../../../src/client/stdlib/chartTheme.js";

const testTheme = {
  background: "#1a1a2e",
  foreground: "#eaeaea",
  font: { family: "Inter, sans-serif" },
  color: { scheme: "observable10" }
};

describe("vega-lite wrapper integration", () => {
  beforeEach(() => {
    setChartTheme(null);
    setAutoApply(true);
  });

  describe("auto-apply enabled", () => {
    it("applies theme when auto-apply is enabled", () => {
      setChartTheme(testTheme);
      const result = getVegaLiteTheme({});
      assert.strictEqual(result.background, testTheme.background);
      assert.strictEqual(result.config.range.category, testTheme.color.scheme);
    });

    it("user explicit config takes priority over theme", () => {
      setChartTheme(testTheme);
      const result = getVegaLiteTheme({
        background: "#user-background",
        config: {
          axis: { domainColor: "#user-color" }
        }
      });

      assert.strictEqual(result.background, "#user-background");
      assert.strictEqual(result.config.axis.domainColor, "#user-color");
    });

    it("does not override user null values", () => {
      setChartTheme({ background: "#theme-bg" });
      const result = getVegaLiteTheme({ background: null });
      assert.strictEqual(result.background, null);
    });

    it("does not override user false values for boolean fields", () => {
      setChartTheme(testTheme);
      const result = getVegaLiteTheme({
        config: {
          axis: { grid: false }
        }
      });

      assert.strictEqual(result.config.axis.grid, false);
    });

    it("applies default values from theme when user config empty", () => {
      setChartTheme(testTheme);
      const result = getVegaLiteTheme({});
      assert.strictEqual(result.background, testTheme.background);
      assert.strictEqual(result.config.axis.domainColor, testTheme.foreground);
    });

    it("handles user config with config property", () => {
      setChartTheme(testTheme);
      const result = getVegaLiteTheme({
        config: {
          legend: { titleFontSize: 12 }
        }
      });

      assert.strictEqual(result.config.axis.domainColor, testTheme.foreground);
      assert.strictEqual(result.config.legend.titleFontSize, 12);
    });
  });

  describe("auto-apply disabled", () => {
    beforeEach(() => {
      setAutoApply(false);
    });

    it("does not apply theme when auto-apply is disabled", () => {
      setChartTheme(testTheme);
      const result = getVegaLiteTheme({});
      assert.strictEqual(result.background, testTheme.background);
    });

    it("does not modify user config when auto-apply disabled", () => {
      setChartTheme(testTheme);
      const userConfig = { background: "#user-bg" };
      const result = getVegaLiteTheme(userConfig);
      assert.strictEqual(result.background, "#user-bg");
    });
  });

  describe("no theme set", () => {
    it("returns user config unchanged when no theme", () => {
      const userConfig = {
        background: "#white",
        config: { axis: { grid: true } }
      };
      const result = getVegaLiteTheme(userConfig);
      assert.deepStrictEqual(result, userConfig);
    });

    it("returns empty object when no theme and no config", () => {
      const result = getVegaLiteTheme({});
      assert.deepStrictEqual(result, {});
    });
  });

  describe("deep merging", () => {
    it("merges nested objects without losing user properties", () => {
      setChartTheme({
        foreground: "#theme-fg",
        font: { family: "Theme Font" }
      });

      const result = getVegaLiteTheme({
        config: {
          axis: {
            labelFontSize: 14,
            gridColor: "#user-grid"
          }
        }
      });

      assert.strictEqual(result.config.axis.domainColor, "#theme-fg");
      assert.strictEqual(result.config.axis.labelFontSize, 14);
      assert.strictEqual(result.config.axis.gridColor, "#user-grid");
      assert.strictEqual(result.config.style.fontFamily, "Theme Font");
    });

    it("user config overrides theme at all nesting levels", () => {
      setChartTheme({
        foreground: "#theme-fg",
        grid: { color: "#theme-grid" }
      });

      const result = getVegaLiteTheme({
        config: {
          axis: {
            domainColor: "#user-domain",
            gridColor: "#user-grid"
          }
        }
      });

      assert.strictEqual(result.config.axis.domainColor, "#user-domain");
      assert.strictEqual(result.config.axis.gridColor, "#user-grid");
    });
  });
});
