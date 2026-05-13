export function inferFieldType(values) {
  if (!values || values.length === 0) {
    return "empty";
  }

  let hasNumber = false;
  let hasDate = false;
  let hasString = false;
  let hasBoolean = false;
  let hasObject = false;

  for (const value of values) {
    if (value === null || value === undefined || (typeof value === "number" && isNaN(value))) {
      continue;
    }

    if (value instanceof Date) {
      hasDate = true;
    } else if (typeof value === "number" && isFinite(value)) {
      hasNumber = true;
    } else if (typeof value === "boolean") {
      hasBoolean = true;
    } else if (typeof value === "string") {
      hasString = true;
    } else if (Array.isArray(value)) {
      hasObject = true;
    } else if (typeof value === "object") {
      hasObject = true;
    } else {
      hasString = true;
    }
  }

  if (hasObject) {
    return "object";
  }

  if (hasDate && !hasNumber && !hasString && !hasBoolean) {
    return "date";
  }
  if (hasNumber && !hasString && !hasBoolean) {
    return "number";
  }
  if (hasBoolean && !hasNumber && !hasString && !hasDate) {
    return "boolean";
  }
  if (hasString || (hasNumber && hasString)) {
    return "string";
  }

  return "unknown";
}

export function computeFieldStatistics(values, type) {
  if (!values || values.length === 0) {
    return {};
  }

  if (type === "number") {
    const numericValues = values.filter((v) => typeof v === "number" && isFinite(v)).sort((a, b) => a - b);

    if (numericValues.length === 0) {
      return {};
    }

    const min = numericValues[0];
    const max = numericValues[numericValues.length - 1];
    const sum = numericValues.reduce((a, b) => a + b, 0);
    const mean = sum / numericValues.length;

    const squaredDifferences = numericValues.reduce((acc, val) => acc + (val - mean) ** 2, 0);
    const variance = squaredDifferences / numericValues.length;
    const stdDev = Math.sqrt(variance);

    const mid = Math.floor(numericValues.length / 2);
    const median =
      numericValues.length % 2 === 1 ? numericValues[mid] : (numericValues[mid - 1] + numericValues[mid]) / 2;

    return {
      min,
      max,
      mean,
      median,
      stdDev,
      sum,
      range: max - min
    };
  }

  if (type === "date") {
    const dateValues = values
      .filter((v) => v instanceof Date && !isNaN(v.getTime()))
      .sort((a, b) => a.getTime() - b.getTime());

    if (dateValues.length === 0) {
      return {};
    }

    const min = dateValues[0];
    const max = dateValues[dateValues.length - 1];

    return {
      min,
      max,
      range: max.getTime() - min.getTime()
    };
  }

  if (type === "string" || type === "boolean" || type === "object") {
    const lengths = values
      .map((v) => {
        if (v === null || v === undefined) return 0;
        if (typeof v === "string") return v.length;
        if (typeof v === "boolean") return 1;
        return String(v).length;
      })
      .sort((a, b) => a - b);

    if (lengths.length === 0) {
      return {};
    }

    return {
      minLength: lengths[0],
      maxLength: lengths[lengths.length - 1],
      avgLength: lengths.reduce((a, b) => a + b, 0) / lengths.length
    };
  }

  return {};
}
