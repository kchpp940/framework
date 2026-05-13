export function analyzeMissingValues(data, fieldName) {
  if (!data || !Array.isArray(data) || data.length === 0) {
    return null;
  }

  if (!fieldName || typeof fieldName !== "string") {
    return null;
  }

  const total = data.length;
  const nonNullValues = [];
  const nullIndices = [];

  for (let i = 0; i < data.length; i++) {
    const row = data[i];
    const value = row && typeof row === "object" ? row[fieldName] : undefined;

    if (value === null || value === undefined || (typeof value === "number" && isNaN(value))) {
      nullIndices.push(i);
    } else {
      nonNullValues.push(value);
    }
  }

  const nullCount = nullIndices.length;
  const missingRate = total > 0 ? nullCount / total : 0;

  return {
    total,
    nullCount,
    missingRate,
    nullIndices,
    nonNullValues
  };
}
