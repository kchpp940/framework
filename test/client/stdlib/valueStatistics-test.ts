import {expect} from "chai";
import {computeTopValues, computeUniqueCount} from "../../../src/client/stdlib/valueStatistics.js";

describe("valueStatistics", () => {
  describe("computeUniqueCount", () => {
    it("should return 0 for empty array", () => {
      expect(computeUniqueCount([])).to.equal(0);
      expect(computeUniqueCount(null as any)).to.equal(0);
      expect(computeUniqueCount(undefined as any)).to.equal(0);
    });

    it("should count unique primitive values", () => {
      expect(computeUniqueCount([1, 2, 3, 2, 1])).to.equal(3);
      expect(computeUniqueCount(["a", "b", "a", "c"])).to.equal(3);
      expect(computeUniqueCount([true, false, true])).to.equal(2);
    });

    it("should treat null and undefined as the same (both normalized to null)", () => {
      expect(computeUniqueCount([null, undefined, null])).to.equal(1);
    });

    it("should normalize Date objects by timestamp", () => {
      const date1 = new Date("2024-01-01");
      const date2 = new Date("2024-01-01");
      const date3 = new Date("2024-01-02");

      expect(computeUniqueCount([date1, date2, date3])).to.equal(2);
    });

    it("should treat NaN as a single unique value", () => {
      expect(computeUniqueCount([NaN, NaN, NaN])).to.equal(1);
    });

    it("should count all unique values", () => {
      expect(computeUniqueCount([1, 1, 2, 2, 3, 3, 3])).to.equal(3);
    });
  });

  describe("computeTopValues", () => {
    it("should return empty array for empty values", () => {
      expect(computeTopValues([])).to.deep.equal([]);
      expect(computeTopValues(null as any)).to.deep.equal([]);
      expect(computeTopValues(undefined as any)).to.deep.equal([]);
    });

    it("should compute top values with counts and percentages", () => {
      const values = ["A", "A", "A", "B", "B", "C"];
      const result = computeTopValues(values);

      expect(result.length).to.equal(3);
      expect(result[0].value).to.equal("A");
      expect(result[0].count).to.equal(3);
      expect(result[0].percentage).to.equal(0.5);
      expect(result[1].value).to.equal("B");
      expect(result[1].count).to.equal(2);
      expect(result[1].percentage).to.equal(2 / 6);
      expect(result[2].value).to.equal("C");
      expect(result[2].count).to.equal(1);
      expect(result[2].percentage).to.equal(1 / 6);
    });

    it("should sort by count descending", () => {
      const values = ["C", "B", "B", "A", "A", "A"];
      const result = computeTopValues(values);

      expect(result[0].value).to.equal("A");
      expect(result[1].value).to.equal("B");
      expect(result[2].value).to.equal("C");
    });

    it("should respect the limit parameter", () => {
      const values = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K"];
      const result = computeTopValues(values, 5);

      expect(result.length).to.equal(5);
    });

    it("should use default limit of 10", () => {
      const values = Array.from({length: 15}, (_, i) => String.fromCharCode(65 + i));
      const result = computeTopValues(values);

      expect(result.length).to.equal(10);
    });

    it("should handle duplicate values correctly", () => {
      const values = [1, 1, 1, 2, 2, 3];
      const result = computeTopValues(values);

      expect(result[0].count).to.equal(3);
      expect(result[1].count).to.equal(2);
      expect(result[2].count).to.equal(1);
    });

    it("should normalize Date objects by timestamp", () => {
      const date1 = new Date("2024-01-01");
      const date2 = new Date("2024-01-01");
      const date3 = new Date("2024-01-02");

      const result = computeTopValues([date1, date2, date3]);

      expect(result.length).to.equal(2);
      expect(result[0].count).to.equal(2);
      expect(result[1].count).to.equal(1);
    });

    it("should handle null and undefined values (normalized to same value)", () => {
      const values = [null, null, undefined, 1];
      const result = computeTopValues(values);

      expect(result.length).to.equal(2);
    });

    it("should treat NaN as a single value", () => {
      const values = [NaN, NaN, 1, 2];
      const result = computeTopValues(values);

      expect(result.find((r) => Number.isNaN(r.value))?.count).to.equal(2);
    });

    it("should preserve original value references", () => {
      const obj1 = {id: 1};
      const obj2 = {id: 2};
      const values = [obj1, obj1, obj2];

      const result = computeTopValues(values);

      expect(result[0].value).to.equal(obj1);
      expect(result[1].value).to.equal(obj2);
    });
  });
});
