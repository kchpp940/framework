# Data to Chart Demo

This page demonstrates three ways to use the "Data to Chart" feature:

## 1. Inputs.table - Most Direct Entry

The table input automatically adds a "Data to Chart" button above the table. Click it to see recommended visualizations.

```js echo
const salesData = [
  {month: "Jan", sales: 1200, expenses: 800, profit: 400},
  {month: "Feb", sales: 1500, expenses: 950, profit: 550},
  {month: "Mar", sales: 1800, expenses: 1100, profit: 700},
  {month: "Apr", sales: 1400, expenses: 850, profit: 550},
  {month: "May", sales: 1600, expenses: 1000, profit: 600},
  {month: "Jun", sales: 1900, expenses: 1200, profit: 700}
];

Inputs.table(salesData, {
  dataVariableName: "salesData"
})
```

## 2. chartFrom - Programmatic API

Use `chartFrom` to programmatically generate chart recommendations and display a panel.

```js echo
import {chartFrom} from "observablehq:stdlib";

const demoData = [
  {product: "Widget A", price: 25, quantity: 100, category: "Electronics"},
  {product: "Widget B", price: 45, quantity: 75, category: "Electronics"},
  {product: "Gadget X", price: 15, quantity: 200, category: "Accessories"},
  {product: "Gadget Y", price: 30, quantity: 150, category: "Accessories"},
  {product: "Tool Alpha", price: 55, quantity: 50, category: "Tools"},
  {product: "Tool Beta", price: 65, quantity: 40, category: "Tools"}
];

const chartResult = chartFrom(demoData, {variableName: "demoData"});
```

```js
chartResult.show();
```

The result object provides:
- `analysis` - dataset analysis
- `recommendations` - all chart recommendations
- `show()` - display the interactive panel
- `getCode(type)` - get code for specific chart type
- `getAllCodes()` - get all generated codes

```js echo
// Get all available chart types
chartResult.recommendations.map(r => r.name)
```

```js echo
// Get specific chart code
const scatterCode = chartResult.getCode("scatter");
```

## 3. quickChart - Quick Code Generation

Use `quickChart` to directly get code for a specific chart type without displaying a panel.

```js echo
import {quickChart} from "observablehq:stdlib";

const timeSeriesData = [
  {date: new Date("2024-01-01"), value: 100},
  {date: new Date("2024-02-01"), value: 120},
  {date: new Date("2024-03-01"), value: 90},
  {date: new Date("2024-04-01"), value: 150},
  {date: new Date("2024-05-01"), value: 130},
  {date: new Date("2024-06-01"), value: 170}
];

const lineChartCode = quickChart(timeSeriesData, "line", {
  variableName: "timeSeriesData"
});
```

```js echo
// Observable Plot code
lineChartCode.plot
```

```js echo
// Vega-Lite code (JSON)
lineChartCode.vegaLite
```

## 4. Registry Pattern - Multiple Datasets

If you have multiple datasets, use the registry pattern to discover them.

```js echo
import {discoverFromRegistry} from "observablehq:stdlib";

const dataRegistry = {
  salesData,
  demoData,
  timeSeriesData
};

const discoveredVariables = discoverFromRegistry(dataRegistry);
```

```js echo
discoveredVariables
```

## Supported Chart Types

The system automatically recommends charts based on field types:

| Chart Type | Required Fields | Description |
|------------|-----------------|-------------|
| Scatter Plot | 2+ numeric | Compare two numeric fields |
| Bar Chart | 1 categorical + 1 numeric | Show values by category |
| Line Chart | 1 date + 1 numeric | Show trends over time |
| Count Bar Chart | 1 categorical | Count records by category |
| Histogram | 1 numeric | Show distribution |
| Bubble Chart | 3+ numeric | Three numeric dimensions |
| Faceted Chart | 2 categorical + 1 numeric | Faceted visualization |
| Summary Table | any | Summary of all fields |

## Example: Full Workflow

```js echo
import {chartFrom} from "observablehq:stdlib";

// Step 1: Define your data
const sampleData = [
  {x: 1, y: 2, z: 100},
  {x: 2, y: 4, z: 200},
  {x: 3, y: 6, z: 300},
  {x: 4, y: 8, z: 400},
  {x: 5, y: 10, z: 500}
];

// Step 2: Generate chart recommendations
const result = chartFrom(sampleData, {variableName: "sampleData"});

// Step 3: Get code for a specific chart
const bubbleCode = result.getCode("bubble");
```

```js echo
// Use the generated Plot code directly
Plot.plot({
  marks: [Plot.dot(sampleData, {x: "x", y: "y", r: "z"})],
  x: {grid: true},
  y: {grid: true}
})
```

```js
// Or display the interactive panel
result.show();
```
