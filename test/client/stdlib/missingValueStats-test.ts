import {expect} from "chai";
import {analyzeMissingValues} from "../../../src/client/stdlib/missingValueStats.js";

describe("missingValueStats", () => {
  describe("analyzeMissingValues", () => {
    it("should return null for empty data", () => {
      expect(analyzeMissingValues([], "test")).to.be.null;
    });

    it("should return null for null/undefined data", () => {
      expect(analyzeMissingValues(null as any, "test")).to.be.null;
      expect(analyzeMissingValues(undefined as any, "test")).to.be.null;
    });

    it("should return null for non-array data", () => {
      expect(analyzeMissingValues({} as any, "test")).to.be.null;
      expect(analyzeMissingValues("not array" as any, "test")).to.be.null;
    });

    it("should return null for invalid field name", () => {
      const data = [{a: 1}];
      expect(analyzeMissingValues(data, "")).to.be.null;
      expect(analyzeMissingValues(data, null as any)).to.be.null;
      expect(analyzeMissingValues(data, undefined as any)).to.be.null;
      expect(analyzeMissingValues(data, 123 as any)).to.be.null;
    });

    it("should analyze data with no missing values", () => {
      const data = [{value: 1}, {value: 2}, {value: 3}];
      const result = analyzeMissingValues(data, "value");

      expect(result).to.not.be.null;
      expect(result!.total).to.equal(3);
      expect(result!.nullCount).to.equal(0);
      expect(result!.missingRate).to.equal(0);
      expect(result!.nullIndices).to.deep.equal([]);
      expect(result!.nonNullValues).to.deep.equal([1, 2, 3]);
    });

    it("should analyze data with all missing values", () => {
      const data = [{value: null}, {value: undefined}, {value: NaN}];
      const result = analyzeMissingValues(data, "value");

      expect(result).to.not.be.null;
      expect(result!.total).to.equal(3);
      expect(result!.nullCount).to.equal(3);
      expect(result!.missingRate).to.equal(1);
      expect(result!.nullIndices).to.deep.equal([0, 1, 2]);
      expect(result!.nonNullValues).to.deep.equal([]);
    });

    it("should analyze data with mixed values", () => {
      const data = [
        {value: 1},
        {value: null},
        {value: 2},
        {value: undefined},
        {value: 3},
        {value: NaN}
      ];
      const result = analyzeMissingValues(data, "value");

      expect(result).to.not.be.null;
      expect(result!.total).to.equal(6);
      expect(result!.nullCount).to.equal(3);
      expect(result!.missingRate).to.equal(0.5);
      expect(result!.nullIndices).to.deep.equal([1, 3, 5]);
      expect(result!.nonNullValues).to.deep.equal([1, 2, 3]);
    });

    it("should handle non-object rows", () => {
      const data = [null, undefined, {value: 1}, "not object", 123];
      const result = analyzeMissingValues(data, "value");

      expect(result).to.not.be.null;
      expect(result!.total).to.equal(5);
      expect(result!.nullCount).to.equal(4);
      expect(result!.nonNullValues).to.deep.equal([1]);
    });

    it("should handle missing field in object", () => {
      const data = [{value: 1}, {other: 2}, {value: 3}];
      const result = analyzeMissingValues(data, "value");

      expect(result).to.not.be.null;
      expect(result!.total).to.equal(3);
      expect(result!.nullCount).to.equal(1);
      expect(result!.nonNullValues).to.deep.equal([1, 3]);
    });

    it("should preserve different value types in nonNullValues", () => {
      const data = [
        {value: 1},
        {value: "hello"},
        {value: true},
        {value: new Date("2024-01-01")},
        {value: {a: 1}},
        {value: [1, 2, 3]}
      ];
      const result = analyzeMissingValues(data, "value");

      expect(result!.nullCount).to.equal(0);
      expect(result!.nonNullValues.length).to.equal(6);
      expect(typeof result!.nonNullValues[0]).to.equal("number");
      expect(typeof result!.nonNullValues[1]).to.equal("string");
      expect(typeof result!.nonNullValues[2]).to.equal("boolean");
      expect(result!.nonNullValues[3]).to.be.an.instanceOf(Date);
      expect(typeof result!.nonNullValues[4]).to.equal("object");
      expect(Array.isArray(result!.nonNullValues[5])).to.be.true;
    });
  });
});
