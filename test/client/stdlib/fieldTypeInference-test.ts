import {expect} from "chai";
import {computeFieldStatistics, inferFieldType} from "../../../src/client/stdlib/fieldTypeInference.js";

describe("fieldTypeInference", () => {
  describe("inferFieldType", () => {
    it("should return 'empty' for empty array", () => {
      expect(inferFieldType([])).to.equal("empty");
      expect(inferFieldType(null as any)).to.equal("empty");
      expect(inferFieldType(undefined as any)).to.equal("empty");
    });

    it("should infer 'number' type for numeric values", () => {
      expect(inferFieldType([1, 2, 3, 4, 5])).to.equal("number");
      expect(inferFieldType([3.14, 2.71, 1.41])).to.equal("number");
    });

    it("should infer 'string' type for string values", () => {
      expect(inferFieldType(["a", "b", "c"])).to.equal("string");
      expect(inferFieldType(["hello", "world"])).to.equal("string");
    });

    it("should infer 'boolean' type for boolean values", () => {
      expect(inferFieldType([true, false, true])).to.equal("boolean");
    });

    it("should infer 'date' type for Date values", () => {
      expect(inferFieldType([new Date(), new Date("2024-01-01")])).to.equal("date");
    });

    it("should infer 'object' type for arrays", () => {
      expect(inferFieldType([[1, 2], ["a", "b"]])).to.equal("object");
    });

    it("should infer 'object' type for objects", () => {
      expect(inferFieldType([{a: 1}, {b: 2}])).to.equal("object");
    });

    it("should infer 'string' when mixed numbers and strings", () => {
      expect(inferFieldType([1, "2", 3])).to.equal("string");
    });

    it("should skip null, undefined, and NaN values during inference", () => {
      expect(inferFieldType([1, null, 2, undefined, 3, NaN])).to.equal("number");
    });

    it("should infer 'string' for Infinity values", () => {
      expect(inferFieldType([Infinity, -Infinity])).to.equal("string");
    });

    it("should return 'unknown' when all values are null-like (they are skipped during inference)", () => {
      expect(inferFieldType([null, undefined, NaN])).to.equal("unknown");
    });

    it("should infer 'string' as fallback for unknown primitive types", () => {
      expect(inferFieldType([Symbol("test") as any])).to.equal("string");
    });
  });

  describe("computeFieldStatistics", () => {
    it("should return empty object for empty values", () => {
      expect(computeFieldStatistics([], "number")).to.deep.equal({});
      expect(computeFieldStatistics(null as any, "number")).to.deep.equal({});
    });

    describe("numeric statistics", () => {
      it("should compute basic numeric statistics", () => {
        const stats = computeFieldStatistics([1, 2, 3, 4, 5], "number");
        expect(stats.min).to.equal(1);
        expect(stats.max).to.equal(5);
        expect(stats.mean).to.equal(3);
        expect(stats.median).to.equal(3);
        expect(stats.sum).to.equal(15);
        expect(stats.range).to.equal(4);
      });

      it("should compute standard deviation", () => {
        const stats = computeFieldStatistics([2, 4, 4, 4, 5, 5, 7, 9], "number");
        expect(stats.mean).to.equal(5);
        expect(stats.stdDev).to.be.a("number");
        expect(stats.stdDev).to.be.greaterThan(0);
      });

      it("should handle even and odd length arrays for median", () => {
        const statsOdd = computeFieldStatistics([1, 3, 5], "number");
        expect(statsOdd.median).to.equal(3);

        const statsEven = computeFieldStatistics([1, 2, 3, 4], "number");
        expect(statsEven.median).to.equal(2.5);
      });

      it("should filter non-finite values", () => {
        const stats = computeFieldStatistics([1, NaN, 2, Infinity, 3], "number");
        expect(stats.min).to.equal(1);
        expect(stats.max).to.equal(3);
        expect(stats.sum).to.equal(6);
      });

      it("should return empty object if no valid numeric values", () => {
        expect(computeFieldStatistics([NaN, Infinity, "not a number"], "number")).to.deep.equal({});
      });
    });

    describe("date statistics", () => {
      it("should compute date range", () => {
        const date1 = new Date("2024-01-01");
        const date2 = new Date("2024-01-15");
        const date3 = new Date("2024-01-31");

        const stats = computeFieldStatistics([date1, date2, date3], "date");
        expect(stats.min).to.equal(date1);
        expect(stats.max).to.equal(date3);
        expect(stats.range).to.equal(date3.getTime() - date1.getTime());
      });

      it("should filter invalid dates", () => {
        const validDate = new Date("2024-01-01");
        const invalidDate = new Date("invalid");

        const stats = computeFieldStatistics([validDate, invalidDate], "date");
        expect(stats.min).to.equal(validDate);
        expect(stats.max).to.equal(validDate);
      });

      it("should return empty object if no valid dates", () => {
        expect(computeFieldStatistics([new Date("invalid"), "not a date"], "date")).to.deep.equal({});
      });
    });

    describe("string/boolean/object length statistics", () => {
      it("should compute string length statistics", () => {
        const stats = computeFieldStatistics(["a", "ab", "abc", "abcd"], "string");
        expect(stats.minLength).to.equal(1);
        expect(stats.maxLength).to.equal(4);
        expect(stats.avgLength).to.equal(2.5);
      });

      it("should handle boolean values (length 1)", () => {
        const stats = computeFieldStatistics([true, false, true], "boolean");
        expect(stats.minLength).to.equal(1);
        expect(stats.maxLength).to.equal(1);
        expect(stats.avgLength).to.equal(1);
      });

      it("should convert objects to strings for length calculation", () => {
        const stats = computeFieldStatistics([{a: 1}, {b: 2, c: 3}], "object");
        expect(stats.minLength).to.be.a("number");
        expect(stats.maxLength).to.be.a("number");
        expect(stats.avgLength).to.be.a("number");
      });

      it("should handle null/undefined as length 0", () => {
        const stats = computeFieldStatistics(["a", null, undefined, "ab"], "string");
        expect(stats.minLength).to.equal(0);
        expect(stats.maxLength).to.equal(2);
      });

      it("should return empty object if no values", () => {
        expect(computeFieldStatistics([], "string")).to.deep.equal({});
      });
    });

    describe("unknown type", () => {
      it("should return empty object for unknown type", () => {
        expect(computeFieldStatistics([1, 2, 3], "unknown" as any)).to.deep.equal({});
      });
    });
  });
});
