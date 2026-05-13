function normalizeForUnique(value) {
  if (value === null || value === undefined) {
    return null;
  }
  if (value instanceof Date) {
    return value.getTime();
  }
  if (typeof value === "number" && isNaN(value)) {
    return NaN;
  }
  return value;
}

export function computeUniqueCount(values) {
  if (!values || values.length === 0) {
    return 0;
  }

  const uniqueSet = new Set();
  for (const value of values) {
    uniqueSet.add(normalizeForUnique(value));
  }
  return uniqueSet.size;
}

export function computeTopValues(values, limit = 10) {
  if (!values || values.length === 0) {
    return [];
  }

  const counts = new Map();
  const valueMap = new Map();

  for (const value of values) {
    const key = normalizeForUnique(value);
    const count = counts.get(key) || 0;
    counts.set(key, count + 1);
    if (!valueMap.has(key)) {
      valueMap.set(key, value);
    }
  }

  const sorted = Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit);

  return sorted.map(([key, count]) => ({
    value: valueMap.get(key),
    count,
    percentage: count / values.length
  }));
}
