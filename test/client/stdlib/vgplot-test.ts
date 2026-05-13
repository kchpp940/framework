import assert from "node:assert";
import { setChartTheme, setAutoApply, getVgplotTheme } from "../../../src/client/stdlib/chartTheme.js";

const testTheme = {
  background: "#1a1a2e",
  foreground: "#eaeaea",
  font: { family: "Inter, sans-serif" },
  color: { scheme: "observable10" }
};

describe("vgplot wrapper integration", () => {
  beforeEach(() => {
    setChartTheme(null);
    setAutoApply(true);
  });

  describe("auto-apply enabled", () => {
    it("applies theme when auto-apply is enabled", () => {
      setChartTheme(testTheme);
      const result = getVgplotTheme({});
      assert.strictEqual(result.background, testTheme.background);
      assert.strictEqual(result.foreground, testTheme.foreground);
      assert.strictEqual(result.fontFamily, testTheme.font.family);
      assert.strictEqual(result.colorScheme, testTheme.color.scheme);
    });

    it("user explicit config takes priority over theme", () => {
      setChartTheme(testTheme);
      const result = getVgplotTheme({
        background: "#user-bg",
        foreground: "#user-fg"
      });

      assert.strictEqual(result.background, "#user-bg");
      assert.strictEqual(result.foreground, "#user-fg");
    });

    it("does not override user null values", () => {
      setChartTheme({ background: "#theme-bg" });
      const result = getVgplotTheme({ background: null });
      assert.strictEqual(result.background, null);
    });

    it("does not override user null values", () => {
      setChartTheme({
        background: "#theme-bg",
        foreground: "#theme-fg"
      });
      const result = getVgplotTheme({
        background: null
      });
      assert.strictEqual(result.background, null);
      assert.strictEqual(result.foreground, "#theme-fg");
    });

    it("applies default values from theme when user config empty", () => {
      setChartTheme(testTheme);
      const result = getVgplotTheme({});
      assert.strictEqual(result.background, testTheme.background);
      assert.strictEqual(result.foreground, testTheme.foreground);
    });

    it("merges partial user config with theme", () => {
      setChartTheme(testTheme);
      const result = getVgplotTheme({
        background: "#user-bg"
      });

      assert.strictEqual(result.background, "#user-bg");
      assert.strictEqual(result.foreground, testTheme.foreground);
      assert.strictEqual(result.fontFamily, testTheme.font.family);
    });
  });

  describe("auto-apply disabled", () => {
    beforeEach(() => {
      setAutoApply(false);
    });

    it("does not apply theme when auto-apply is disabled", () => {
      setChartTheme(testTheme);
      const result = getVgplotTheme({});
      assert.strictEqual(result.background, testTheme.background);
    });

    it("does not modify user config when auto-apply disabled", () => {
      setChartTheme(testTheme);
      const userConfig = { background: "#user-bg" };
      const result = getVgplotTheme(userConfig);
      assert.strictEqual(result.background, "#user-bg");
    });
  });

  describe("no theme set", () => {
    it("returns user config unchanged when no theme", () => {
      const userConfig = {
        background: "#white",
        foreground: "#black",
        colorScheme: "category10"
      };
      const result = getVgplotTheme(userConfig);
      assert.deepStrictEqual(result, userConfig);
    });

    it("returns empty object when no theme and no config", () => {
      const result = getVgplotTheme({});
      assert.deepStrictEqual(result, {});
    });
  });

  describe("theme switching", () => {
    it("returns empty theme object when theme switched to null", () => {
      setChartTheme(testTheme);
      let result = getVgplotTheme({});
      assert.strictEqual(result.background, testTheme.background);

      setChartTheme(null);
      result = getVgplotTheme({});
      assert.deepStrictEqual(result, {});
    });

    it("handles theme updates correctly", () => {
      setChartTheme({ background: "#first-bg" });
      let result = getVgplotTheme({});
      assert.strictEqual(result.background, "#first-bg");

      setChartTheme({ background: "#second-bg", foreground: "#second-fg" });
      result = getVgplotTheme({});
      assert.strictEqual(result.background, "#second-bg");
      assert.strictEqual(result.foreground, "#second-fg");
    });
  });
});
