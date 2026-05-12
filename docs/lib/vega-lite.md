# Vega-Lite

[Vega-Lite](https://vega.github.io/vega-lite/) is a “high-level grammar of interactive graphics” with “concise, declarative syntax to create an expressive range of visualizations for data analysis and presentation.” It is an alternative to [Observable Plot](./plot). Vega-Lite is available by default in Markdown as `vl`, but you can import it explicitly as:

```js run=false
import * as vega from "npm:vega";
import * as vegaLite from "npm:vega-lite";
import * as vegaLiteApi from "npm:vega-lite-api";

const vl = vegaLiteApi.register(vega, vegaLite);
```

## Theming

Vega-Lite charts in Framework automatically respect the current [theme](../themes), including support for both light and dark color schemes. Axes, legends, tooltips, and other chart elements are styled using Framework's theme colors for a consistent appearance.

When switching between light and dark themes, Vega-Lite charts will re-render automatically to apply the appropriate colors. The chart background is transparent by default, allowing it to blend seamlessly with the page background.

## Basic Usage

You can use the [Vega-Lite JavaScript API](https://vega.github.io/vega-lite-api/) to construct a chart:

```js echo
vl.markBar()
  .data(alphabet)
  .encode(vl.x().fieldQ("frequency"), vl.y().fieldN("letter"))
  .width(640)
  .render()
```

Or you can use a [Vega-Lite JSON view specification](https://vega.github.io/vega-lite/docs/spec.html):

```js echo
vl.render({
  spec: {
    width: 640,
    height: 400,
    data: {url: await FileAttachment("gistemp.csv").url(), format: {type: "csv"}},
    mark: "point",
    encoding: {
      x: {type: "temporal", field: "Date"},
      y: {type: "quantitative", field: "Anomaly"},
      color: {type: "quantitative", field: "Anomaly", scale: {range: "diverging", reverse: true}}
    }
  }
})
```

<div class="tip">When loading data from a file as above, use <a href="../files"><code>FileAttachment</code></a> so that referenced files are included on <a href="../files#static-analysis">build</a>.</div>

## Customization

Framework automatically applies theme-appropriate colors to your Vega-Lite charts, but you can still customize individual aspects by providing your own configuration. Any configuration you provide in the `config` option will be merged with the theme defaults, with your customizations taking precedence.

For example, to override specific colors while keeping other theme settings:

```js echo
vl.render({
  spec: {
    width: 640,
    height: 400,
    config: {
      axis: {
        grid: true
      }
    },
    data: {url: "https://vega.github.io/vega-lite/data/cars.json"},
    mark: "bar",
    encoding: {
      x: {field: "Cylinders"},
      y: {aggregate: "count", title: "Number of cars"}
    }
  }
})
```
