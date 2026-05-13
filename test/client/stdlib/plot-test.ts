import assert from "node:assert";
import { setChartTheme, setAutoApply, getPlotTheme } from "../../../src/client/stdlib/chartTheme.js";

const testTheme = {
  background: "#1a1a2e",
  foreground: "#eaeaea",
  font: { family: "Inter, sans-serif" },
  color: { scheme: "observable10" }
};

describe("plot wrapper integration", () => {
  beforeEach(() => {
    setChartTheme(null);
    setAutoApply(true);
  });

  describe("auto-apply enabled", () => {
    it("applies theme when auto-apply is enabled", () => {
      setChartTheme(testTheme);
      const result = getPlotTheme({});
      assert.strictEqual(result.style.background, testTheme.background);
      assert.strictEqual(result.style.color, testTheme.foreground);
      assert.strictEqual(result.style.fontFamily, testTheme.font.family);
      assert.strictEqual(result.color, testTheme.color.scheme);
    });

    it("user explicit config takes priority over theme", () => {
      setChartTheme(testTheme);
      const result = getPlotTheme({
        style: {
          background: "#user-bg",
          color: "#user-color"
        },
        color: "user-scheme"
      });

      assert.strictEqual(result.style.background, "#user-bg");
      assert.strictEqual(result.style.color, "#user-color");
      assert.strictEqual(result.color, "user-scheme");
    });

    it("does not override user null values in style", () => {
      setChartTheme({ background: "#theme-bg" });
      const result = getPlotTheme({ style: { background: null } });
      assert.strictEqual(result.style.background, null);
    });

    it("does not override user undefined values - uses theme", () => {
      setChartTheme(testTheme);
      const result = getPlotTheme({
        style: {
          background: "#user-bg"
        }
      });

      assert.strictEqual(result.style.background, "#user-bg");
      assert.strictEqual(result.style.color, testTheme.foreground);
      assert.strictEqual(result.style.fontFamily, testTheme.font.family);
    });

    it("applies default values from theme when user config empty", () => {
      setChartTheme(testTheme);
      const result = getPlotTheme({});
      assert.strictEqual(result.style.background, testTheme.background);
      assert.strictEqual(result.color, testTheme.color.scheme);
    });

    it("creates style object when user provides none", () => {
      setChartTheme(testTheme);
      const result = getPlotTheme({});
      assert.ok(result.style);
      assert.strictEqual(typeof result.style, "object");
    });

    it("preserves user style properties not in theme", () => {
      setChartTheme(testTheme);
      const result = getPlotTheme({
        style: {
          background: "#user-bg",
          padding: 20,
          fontSize: 16
        }
      });

      assert.strictEqual(result.style.background, "#user-bg");
      assert.strictEqual(result.style.padding, 20);
      assert.strictEqual(result.style.fontSize, 16);
      assert.strictEqual(result.style.color, testTheme.foreground);
    });
  });

  describe("auto-apply disabled", () => {
    beforeEach(() => {
      setAutoApply(false);
    });

    it("does not apply theme when auto-apply is disabled", () => {
      setChartTheme(testTheme);
      const result = getPlotTheme({});
      assert.strictEqual(result.style?.background, testTheme.background);
    });

    it("does not modify user config when auto-apply disabled", () => {
      setChartTheme(testTheme);
      const userConfig = {
        style: { background: "#user-bg" },
        color: "user-scheme"
      };
      const result = getPlotTheme(userConfig);
      assert.strictEqual(result.style?.background, "#user-bg");
      assert.strictEqual(result.color, "user-scheme");
    });
  });

  describe("no theme set", () => {
    it("returns user config unchanged when no theme", () => {
      const userConfig = {
        style: { background: "#white", color: "#black" },
        color: "category10",
        margin: 10
      };
      const result = getPlotTheme(userConfig);
      assert.deepStrictEqual(result, userConfig);
    });

    it("returns empty object when no theme and no config", () => {
      const result = getPlotTheme({});
      assert.deepStrictEqual(result, {});
    });

    it("does not create style object when no theme and user has none", () => {
      const result = getPlotTheme({ color: "red" });
      assert.strictEqual(result.style, undefined);
      assert.strictEqual(result.color, "red");
    });
  });

  describe("theme switching", () => {
    it("handles theme updates correctly", () => {
      setChartTheme({ background: "#first-bg" });
      let result = getPlotTheme({});
      assert.strictEqual(result.style.background, "#first-bg");

      setChartTheme({
        background: "#second-bg",
        foreground: "#second-fg"
      });
      result = getPlotTheme({});
      assert.strictEqual(result.style.background, "#second-bg");
      assert.strictEqual(result.style.color, "#second-fg");
    });

    it("returns user config unchanged when theme set to null", () => {
      setChartTheme(testTheme);
      let result = getPlotTheme({});
      assert.strictEqual(result.style.background, testTheme.background);

      setChartTheme(null);
      const userConfig = { color: "blue" };
      result = getPlotTheme(userConfig);
      assert.deepStrictEqual(result, userConfig);
    });
  });

  describe("partial themes", () => {
    it("applies only background from partial theme", () => {
      setChartTheme({ background: "#custom-bg" });
      const result = getPlotTheme({});
      assert.strictEqual(result.style.background, "#custom-bg");
      assert.strictEqual(result.style.color, undefined);
    });

    it("applies only foreground from partial theme", () => {
      setChartTheme({ foreground: "#custom-fg" });
      const result = getPlotTheme({});
      assert.strictEqual(result.style.color, "#custom-fg");
      assert.strictEqual(result.style.background, undefined);
    });

    it("applies only font from partial theme", () => {
      setChartTheme({ font: { family: "Custom Font" } });
      const result = getPlotTheme({});
      assert.strictEqual(result.style.fontFamily, "Custom Font");
      assert.strictEqual(result.style.background, undefined);
    });

    it("applies only color scheme from partial theme", () => {
      setChartTheme({ color: { scheme: "custom-scheme" } });
      const result = getPlotTheme({});
      assert.strictEqual(result.color, "custom-scheme");
      assert.strictEqual(result.style, undefined);
    });
  });
});
