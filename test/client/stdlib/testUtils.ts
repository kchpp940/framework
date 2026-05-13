import {JSDOM} from "jsdom";

export interface JSDOMContext {
  dom: JSDOM;
  window: any;
  document: any;
}

const propertiesToCopy = [
  "window",
  "document",
  "HTMLElement",
  "customElements",
  "MutationObserver",
  "requestAnimationFrame",
  "cancelAnimationFrame",
  "Node",
  "Document",
  "Element",
  "Text",
  "Comment",
  "DOMParser",
  "XMLSerializer",
  "getComputedStyle",
  "NodeList",
  "HTMLCollection",
  "Event",
  "MouseEvent",
  "DOMTokenList",
  "NamedNodeMap",
  "CSSStyleDeclaration",
  "SVGElement",
  "SVGSVGElement",
  "HTMLDivElement",
  "HTMLTableElement",
  "HTMLTableRowElement",
  "HTMLTableCellElement",
  "HTMLButtonElement",
  "HTMLPreElement",
  "HTMLHeadElement",
  "HTMLBodyElement",
  "HTMLHtmlElement",
  "HTMLAnchorElement",
  "HTMLSpanElement",
  "HTMLTableSectionElement",
  "Map",
  "Set",
  "WeakMap",
  "WeakSet",
  "Array",
  "Object",
  "String",
  "Number",
  "Boolean",
  "Symbol",
  "Promise",
  "Error",
  "TypeError",
  "RangeError",
  "ReferenceError",
  "SyntaxError",
  "Date",
  "Math",
  "JSON",
  "console",
  "navigator",
  "location",
  "history",
  "screen",
  "innerWidth",
  "innerHeight",
  "outerWidth",
  "outerHeight",
  "scrollX",
  "scrollY",
  "pageXOffset",
  "pageYOffset",
  "requestIdleCallback",
  "cancelIdleCallback",
  "IntersectionObserver",
  "ResizeObserver",
  "Performance",
  "performance",
  "Reflect",
  "Proxy",
  "Intl",
  "WebAssembly",
  "Atomics",
  "SharedArrayBuffer",
  "ArrayBuffer",
  "DataView",
  "Float32Array",
  "Float64Array",
  "Int8Array",
  "Int16Array",
  "Int32Array",
  "Uint8Array",
  "Uint16Array",
  "Uint32Array",
  "Uint8ClampedArray",
  "BigInt64Array",
  "BigUint64Array",
  "URL",
  "URLSearchParams",
  "Blob",
  "File",
  "FileReader",
  "FormData",
  "Headers",
  "Request",
  "Response",
  "fetch",
  "AbortController",
  "AbortSignal",
  "TextDecoder",
  "TextEncoder",
  "DOMException",
  "DOMStringMap",
  "DOMRect",
  "DOMRectList",
  "ClientRect",
  "ClientRectList",
  "Touch",
  "TouchList",
  "TouchEvent",
  "KeyboardEvent",
  "WheelEvent",
  "FocusEvent",
  "InputEvent",
  "CompositionEvent",
  "UIEvent",
  "AnimationEvent",
  "TransitionEvent",
  "ClipboardEvent",
  "DragEvent",
  "HashChangeEvent",
  "PopStateEvent",
  "PageTransitionEvent",
  "StorageEvent",
  "ErrorEvent",
  "MessageEvent",
  "CloseEvent",
  "WebSocket",
  "EventSource",
  "BroadcastChannel",
  "ChannelMessaging",
  "MessageChannel",
  "MessagePort",
  "ImageData",
  "Canvas",
  "CanvasRenderingContext2D",
  "Image",
  "Audio",
  "Video",
  "HTMLMediaElement",
  "HTMLAudioElement",
  "HTMLVideoElement",
  "HTMLCanvasElement",
  "HTMLImageElement",
  "HTMLScriptElement",
  "HTMLLinkElement",
  "HTMLStyleElement",
  "HTMLMetaElement",
  "HTMLTitleElement",
  "HTMLBaseElement",
  "HTMLParagraphElement",
  "HTMLHeadingElement",
  "HTMLUListElement",
  "HTMLOListElement",
  "HTMLLIElement",
  "HTMLDListElement",
  "HTMLQuoteElement",
  "HTMLBRElement",
  "HTMLHRElement",
  "HTMLAreaElement",
  "HTMLMapElement",
  "HTMLTableCaptionElement",
  "HTMLTableColElement",
  "HTMLFormElement",
  "HTMLFieldSetElement",
  "HTMLLegendElement",
  "HTMLLabelElement",
  "HTMLInputElement",
  "HTMLSelectElement",
  "HTMLDataListElement",
  "HTMLOptGroupElement",
  "HTMLOptionElement",
  "HTMLTextAreaElement",
  "HTMLIFrameElement",
  "HTMLObjectElement",
  "HTMLParamElement",
  "HTMLEmbedElement",
  "HTMLTrackElement",
  "HTMLSourceElement",
  "SVGCircleElement",
  "SVGRectElement",
  "SVGLineElement",
  "SVGPathElement",
  "SVGPolygonElement",
  "SVGPolylineElement",
  "SVGEllipseElement",
  "SVGGElement",
  "SVGDefsElement",
  "SVGUseElement",
  "SVGTextElement",
  "SVGTSpanElement",
  "SVGTextPathElement",
  "SVGClipPathElement",
  "SVGMarkerElement",
  "SVGMaskElement",
  "SVGPatternElement",
  "SVGGradientElement",
  "SVGLinearGradientElement",
  "SVGRadialGradientElement",
  "SVGStopElement",
  "SVGFilterElement",
  "SVGFEBlendElement",
  "SVGFEColorMatrixElement",
  "SVGFEComponentTransferElement",
  "SVGFECompositeElement",
  "SVGFEConvolveMatrixElement",
  "SVGFEDiffuseLightingElement",
  "SVGFEDisplacementMapElement",
  "SVGFEDistantLightElement",
  "SVGFEFloodElement",
  "SVGFEFuncAElement",
  "SVGFEFuncBElement",
  "SVGFEFuncGElement",
  "SVGFEFuncRElement",
  "SVGFEGaussianBlurElement",
  "SVGFEImageElement",
  "SVGFEMergeElement",
  "SVGFEMergeNodeElement",
  "SVGFEMorphologyElement",
  "SVGFESpecularLightingElement",
  "SVGFESpotLightElement",
  "SVGFETileElement",
  "SVGFETurbulenceElement",
  "SVGViewElement"
];

let originalGlobals: Record<string, any> = {};
let currentContext: JSDOMContext | null = null;

export function setupJSDOM(): JSDOMContext {
  const dom = new JSDOM("<!DOCTYPE html><html><body></body></html>", {
    runScripts: "dangerously",
    pretendToBeVisual: true
  });

  const window = dom.window;
  const document = window.document;

  originalGlobals = {};
  propertiesToCopy.forEach((prop) => {
    try {
      if ((window as any)[prop] !== undefined) {
        originalGlobals[prop] = (globalThis as any)[prop];
        (globalThis as any)[prop] = (window as any)[prop];
      }
    } catch {
      // Skip properties that cannot be assigned
    }
  });

  currentContext = {dom, window, document};
  return currentContext;
}

export function teardownJSDOM(): void {
  Object.keys(originalGlobals).forEach((key) => {
    try {
      (globalThis as any)[key] = originalGlobals[key];
    } catch {
      // Skip properties that cannot be restored
    }
  });

  if (currentContext?.dom) {
    currentContext.dom.window.close();
  }

  currentContext = null;
  originalGlobals = {};
}

export function setupClipboardMock(window: any): {clipboardText: string; clipboardCalled: boolean} {
  const state = {clipboardText: "", clipboardCalled: false};

  Object.defineProperty(window.navigator, "clipboard", {
    value: {
      writeText: async (text: string) => {
        state.clipboardCalled = true;
        state.clipboardText = text;
        return Promise.resolve();
      }
    },
    writable: true,
    configurable: true
  });

  return state;
}

export function clearDOM(document: any): void {
  while (document.body.firstChild) {
    document.body.removeChild(document.body.firstChild);
  }
}

export function clearFieldAnalysisPanels(document: any): void {
  document.querySelectorAll(".observablehq-field-analysis-panel").forEach((p: any) => p.remove());
}

export function waitFor(predicate: () => boolean, timeout = 2000): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    const startTime = Date.now();
    const check = () => {
      if (predicate()) {
        resolve();
      } else if (Date.now() - startTime > timeout) {
        reject(new Error("Timeout waiting for condition"));
      } else {
        setTimeout(check, 50);
      }
    };
    check();
  });
}

export function dispatchClick(element: any, window: any): void {
  const clickEvent = new window.MouseEvent("click", {
    bubbles: true,
    cancelable: true
  });
  element.dispatchEvent(clickEvent);
}

export interface TableInteractionHelpers {
  getInfoIcons: (tableEl: any) => any[];
  getHeaders: (tableEl: any) => any[];
  getFirstRowValue: (tableEl: any) => string | undefined;
  getCopyButtons: (document: any) => any[];
  getFieldAnalysisPanels: (document: any) => any[];
}

export function createTableInteractionHelpers(): TableInteractionHelpers {
  return {
    getInfoIcons: (tableEl: any) => Array.from(tableEl.querySelectorAll(".observablehq-table-header-icon")),
    getHeaders: (tableEl: any) => Array.from(tableEl.querySelectorAll("thead th:not(.observablehq--select)")),
    getFirstRowValue: (tableEl: any) => {
      const firstRow = tableEl.querySelector("tbody tr:first-child td:not(.observablehq--select)");
      return firstRow?.textContent?.trim();
    },
    getCopyButtons: (document: any) => Array.from(document.querySelectorAll(".observablehq-copy-button")),
    getFieldAnalysisPanels: (document: any) => Array.from(document.querySelectorAll(".observablehq-field-analysis-panel"))
  };
}

export interface CodeValidationHelpers {
  assertValidPlotCode: (code: string, fieldName: string) => void;
  assertValidVegaLiteCode: (code: string, fieldName: string, expectedType: "quantitative" | "nominal" | "temporal") => void;
  assertContainsVisualizationCode: (code: string) => void;
}

export function createCodeValidationHelpers(assert: any): CodeValidationHelpers {
  return {
    assertValidPlotCode: (code: string, fieldName: string) => {
      assert.ok(code.length > 0, "Code should not be empty");
      assert.ok(code.includes(fieldName), `Plot code should include field name "${fieldName}"`);
    },
    assertValidVegaLiteCode: (code: string, fieldName: string, expectedType: "quantitative" | "nominal" | "temporal") => {
      assert.ok(code.length > 0, "Code should not be empty");
      const spec = JSON.parse(code);
      assert.ok(spec.encoding, "Vega-Lite spec should have encoding");
      assert.strictEqual(spec.encoding.x.field, fieldName, `Vega-Lite spec should have field "${fieldName}"`);
      assert.strictEqual(spec.encoding.x.type, expectedType, `Vega-Lite spec should have type "${expectedType}"`);
    },
    assertContainsVisualizationCode: (code: string) => {
      assert.ok(code.length > 0, "Code should not be empty");
      assert.ok(
        code.includes("Plot") || code.includes("mark"),
        `Code should contain visualization code, got: ${code.substring(0, 50)}`
      );
    }
  };
}

export interface PanelAssertionHelpers {
  assertPanelStructure: (panel: any) => void;
  assertPanelHasFieldName: (panel: any, fieldName: string) => void;
  assertOverviewTableExists: (panel: any) => void;
  assertCodeBlocksExist: (panel: any, expectedCount?: number) => void;
  assertCopyButtonsExist: (panel: any, expectedCount?: number) => void;
}

export function createPanelAssertionHelpers(assert: any): PanelAssertionHelpers {
  return {
    assertPanelStructure: (panel: any) => {
      assert.ok(panel.classList.contains("observablehq-field-analysis-panel"), "Should have correct class");

      const header = panel.querySelector(".observablehq-field-analysis-header");
      assert.ok(header, "Should have header");

      const closeButton = header.querySelector(".observablehq-field-analysis-close");
      assert.ok(closeButton, "Should have close button");

      const content = panel.querySelector(".observablehq-field-analysis-content");
      assert.ok(content, "Should have content");
    },
    assertPanelHasFieldName: (panel: any, fieldName: string) => {
      const header = panel.querySelector(".observablehq-field-analysis-header");
      const headerTitle = header.querySelector("h3");
      assert.ok(
        headerTitle.textContent.includes(fieldName),
        `Header should include field name "${fieldName}", got: ${headerTitle.textContent}`
      );
    },
    assertOverviewTableExists: (panel: any) => {
      const overviewTable = panel.querySelector(".observablehq-field-analysis-table");
      assert.ok(overviewTable, "Should have overview table in panel");
    },
    assertCodeBlocksExist: (panel: any, expectedCount = 2) => {
      const codeBlocks = panel.querySelectorAll(".observablehq-code-block");
      assert.strictEqual(codeBlocks.length, expectedCount, `Should have ${expectedCount} code blocks`);
    },
    assertCopyButtonsExist: (panel: any, expectedCount = 2) => {
      const copyButtons = panel.querySelectorAll(".observablehq-copy-button");
      assert.strictEqual(copyButtons.length, expectedCount, `Should have ${expectedCount} copy buttons`);
    }
  };
}

export const testDataSets = {
  simple: [
    {name: "Alice", age: 25, score: 95.5},
    {name: "Bob", age: 30, score: 85.0},
    {name: "Charlie", age: 35, score: 90.5},
    {name: "Alice", age: 25, score: 88.0}
  ],
  withMissing: [
    {name: "Alice", age: 25, score: 95.5, active: true},
    {name: "Bob", age: 30, score: 85.0, active: false},
    {name: "Charlie", age: 35, score: 90.5, active: true},
    {name: "Alice", age: 25, score: null, active: true},
    {name: null, age: 40, score: 80.0, active: false}
  ],
  allNull: [{value: null}, {value: null}, {value: null}],
  numeric: [
    {value: 1},
    {value: 2},
    {value: 3},
    {value: 4},
    {value: 5}
  ],
  numericWithStats: [
    {value: 2},
    {value: 4},
    {value: 4},
    {value: 4},
    {value: 5},
    {value: 5},
    {value: 7},
    {value: 9}
  ],
  categorical: [
    {category: "A"},
    {category: "A"},
    {category: "A"},
    {category: "B"},
    {category: "B"},
    {category: "C"}
  ],
  strings: [
    {name: "Alice"},
    {name: "Bob"},
    {name: "Charlie"}
  ],
  booleans: [
    {active: true},
    {active: false},
    {active: true}
  ],
  dates: [
    {date: new Date("2024-01-01")},
    {date: new Date("2024-01-15")},
    {date: new Date("2024-01-31")}
  ],
  stringsWithLength: [
    {text: "a"},
    {text: "ab"},
    {text: "abc"}
  ],
  arrays: [
    {tags: ["a", "b"]},
    {tags: ["c"]}
  ],
  objects: [
    {nested: {a: 1}},
    {nested: {b: 2}}
  ],
  specialNumeric: [
    {value: Infinity},
    {value: -Infinity},
    {value: NaN}
  ],
  withMissingValues: [
    {value: 1},
    {value: null},
    {value: 2},
    {value: undefined},
    {value: NaN}
  ]
};

export interface MockAnalysis {
  fieldName: string;
  inferredType: string;
  total: number;
  nullCount: number;
  missingRate: number;
  uniqueCount: number;
  topValues: any[];
  statistics: any;
}

export function createMockAnalysis(fieldName: string, inferredType: string, options: Partial<MockAnalysis> = {}): MockAnalysis {
  return {
    fieldName,
    inferredType,
    total: options.total ?? 100,
    nullCount: options.nullCount ?? 0,
    missingRate: options.missingRate ?? 0,
    uniqueCount: options.uniqueCount ?? 50,
    topValues: options.topValues ?? [],
    statistics: options.statistics ?? {}
  };
}

export interface GenerateCodeAssertions {
  assertNumericPlotCode: (code: string, fieldName: string) => void;
  assertNumericVegaLiteCode: (code: string, fieldName: string) => void;
  assertCategoricalPlotCode: (code: string, fieldName: string) => void;
  assertCategoricalVegaLiteCode: (code: string, fieldName: string) => void;
  assertDatePlotCode: (code: string, fieldName: string) => void;
  assertDateVegaLiteCode: (code: string, fieldName: string) => void;
  assertEmptyFieldCode: (code: string, isVegaLite?: boolean) => void;
  assertPlotCodeContainsFieldName: (code: string, fieldName: string) => void;
  assertVegaLiteCodeContainsFieldName: (code: string, fieldName: string) => void;
}

export function createGenerateCodeAssertions(expect: any): GenerateCodeAssertions {
  return {
    assertNumericPlotCode: (code: string, fieldName: string) => {
      expect(code).to.contain("Plot.histogram");
      expect(code).to.contain(fieldName);
    },
    assertNumericVegaLiteCode: (code: string, fieldName: string) => {
      const spec = JSON.parse(code);
      expect(spec.mark).to.equal("bar");
      expect(spec.encoding.x.bin).to.be.true;
      expect(spec.encoding.x.type).to.equal("quantitative");
      expect(spec.encoding.x.field).to.equal(fieldName);
    },
    assertCategoricalPlotCode: (code: string, fieldName: string) => {
      expect(code).to.contain("Plot.barY");
      expect(code).to.contain(fieldName);
    },
    assertCategoricalVegaLiteCode: (code: string, fieldName: string) => {
      const spec = JSON.parse(code);
      expect(spec.mark).to.equal("bar");
      expect(spec.encoding.x.type).to.equal("nominal");
      expect(spec.encoding.x.field).to.equal(fieldName);
    },
    assertDatePlotCode: (code: string, fieldName: string) => {
      expect(code).to.contain("Plot.lineY");
      expect(code).to.contain(fieldName);
    },
    assertDateVegaLiteCode: (code: string, fieldName: string) => {
      const spec = JSON.parse(code);
      expect(spec.mark).to.equal("line");
      expect(spec.encoding.x.type).to.equal("temporal");
      expect(spec.encoding.x.field).to.equal(fieldName);
    },
    assertEmptyFieldCode: (code: string, isVegaLite = false) => {
      if (isVegaLite) {
        const spec = JSON.parse(code);
        expect(spec.note).to.contain("null values");
      } else {
        expect(code).to.contain("only null values");
      }
    },
    assertPlotCodeContainsFieldName: (code: string, fieldName: string) => {
      const escapedFieldName = fieldName.includes(" ") ? `"${fieldName}"` : fieldName;
      expect(code).to.contain(escapedFieldName);
    },
    assertVegaLiteCodeContainsFieldName: (code: string, fieldName: string) => {
      const spec = JSON.parse(code);
      expect(spec.encoding.x.field).to.equal(fieldName);
    }
  };
}

export interface FieldAnalysisAssertions {
  assertAnalysisNotNull: (analysis: any) => void;
  assertAnalysisIsNull: (analysis: any) => void;
  assertFieldName: (analysis: any, expectedFieldName: string) => void;
  assertInferredType: (analysis: any, expectedType: string) => void;
  assertCounts: (analysis: any, total: number, nullCount: number, uniqueCount?: number) => void;
  assertMissingRate: (analysis: any, expectedRate: number) => void;
  assertNumericStats: (analysis: any, stats: {min?: number; max?: number; mean?: number; median?: number; sum?: number}) => void;
  assertTopValues: (analysis: any, topValues: Array<{value: any; count: number; percentage: number}>) => void;
  assertStringLengthStats: (analysis: any, minLength: number, maxLength: number, avgLength: number) => void;
  assertDateStats: (analysis: any) => void;
}

export function createFieldAnalysisAssertions(expect: any): FieldAnalysisAssertions {
  return {
    assertAnalysisNotNull: (analysis: any) => {
      expect(analysis).to.not.be.null;
    },
    assertAnalysisIsNull: (analysis: any) => {
      expect(analysis).to.be.null;
    },
    assertFieldName: (analysis: any, expectedFieldName: string) => {
      expect(analysis.fieldName).to.equal(expectedFieldName);
    },
    assertInferredType: (analysis: any, expectedType: string) => {
      expect(analysis.inferredType).to.equal(expectedType);
    },
    assertCounts: (analysis: any, total: number, nullCount: number, uniqueCount?: number) => {
      expect(analysis.total).to.equal(total);
      expect(analysis.nullCount).to.equal(nullCount);
      if (uniqueCount !== undefined) {
        expect(analysis.uniqueCount).to.equal(uniqueCount);
      }
    },
    assertMissingRate: (analysis: any, expectedRate: number) => {
      expect(analysis.missingRate).to.equal(expectedRate);
    },
    assertNumericStats: (analysis: any, stats: {min?: number; max?: number; mean?: number; median?: number; sum?: number}) => {
      if (stats.min !== undefined) {
        expect(analysis.statistics.min).to.equal(stats.min);
      }
      if (stats.max !== undefined) {
        expect(analysis.statistics.max).to.equal(stats.max);
      }
      if (stats.mean !== undefined) {
        expect(analysis.statistics.mean).to.equal(stats.mean);
      }
      if (stats.median !== undefined) {
        expect(analysis.statistics.median).to.equal(stats.median);
      }
      if (stats.sum !== undefined) {
        expect(analysis.statistics.sum).to.equal(stats.sum);
      }
    },
    assertTopValues: (analysis: any, topValues: Array<{value: any; count: number; percentage: number}>) => {
      topValues.forEach((expected, index) => {
        expect(analysis.topValues[index].value).to.equal(expected.value);
        expect(analysis.topValues[index].count).to.equal(expected.count);
        expect(analysis.topValues[index].percentage).to.equal(expected.percentage);
      });
    },
    assertStringLengthStats: (analysis: any, minLength: number, maxLength: number, avgLength: number) => {
      expect(analysis.statistics.minLength).to.equal(minLength);
      expect(analysis.statistics.maxLength).to.equal(maxLength);
      expect(analysis.statistics.avgLength).to.equal(avgLength);
    },
    assertDateStats: (analysis: any) => {
      expect(analysis.statistics.min).to.be.an.instanceOf(Date);
      expect(analysis.statistics.max).to.be.an.instanceOf(Date);
      expect(analysis.statistics.range).to.be.a("number");
    }
  };
}

export interface FormatAssertions {
  assertFormatNull: (formatValue: (v: any) => string) => void;
  assertFormatInteger: (formatValue: (v: any) => string, value: number, expected: string) => void;
  assertFormatFloat: (formatValue: (v: any) => string, value: number, expected: string) => void;
  assertFormatScientific: (formatValue: (v: any) => string, value: number, expectedPrefix: string) => void;
  assertFormatSpecialNumeric: (formatValue: (v: any) => string, value: number, expected: string) => void;
  assertFormatString: (formatValue: (v: any) => string, value: string, expected: string) => void;
  assertFormatLongString: (formatValue: (v: any) => string, longString: string, maxLength: number) => void;
  assertFormatDate: (formatValue: (v: any) => string, date: Date, expected: string) => void;
  assertFormatBoolean: (formatValue: (v: any) => string, value: boolean, expected: string) => void;
  assertFormatArray: (formatValue: (v: any) => string, arr: any[], expectedPattern: string) => void;
  assertFormatObject: (formatValue: (v: any) => string, obj: any, expectedPattern: string) => void;
  assertFormatPercentage: (formatPercentage: (v: any) => string, value: number, expected: string) => void;
  assertFormatPercentageNull: (formatPercentage: (v: any) => string) => void;
}

export function createFormatAssertions(expect: any): FormatAssertions {
  return {
    assertFormatNull: (formatValue: (v: any) => string) => {
      expect(formatValue(null)).to.equal("(null)");
      expect(formatValue(undefined)).to.equal("(null)");
    },
    assertFormatInteger: (formatValue: (v: any) => string, value: number, expected: string) => {
      expect(formatValue(value)).to.equal(expected);
    },
    assertFormatFloat: (formatValue: (v: any) => string, value: number, expected: string) => {
      expect(formatValue(value)).to.equal(expected);
    },
    assertFormatScientific: (formatValue: (v: any) => string, value: number, expectedPrefix: string) => {
      expect(formatValue(value)).to.contain(expectedPrefix);
    },
    assertFormatSpecialNumeric: (formatValue: (v: any) => string, value: number, expected: string) => {
      expect(formatValue(value)).to.equal(expected);
    },
    assertFormatString: (formatValue: (v: any) => string, value: string, expected: string) => {
      expect(formatValue(value)).to.equal(expected);
    },
    assertFormatLongString: (formatValue: (v: any) => string, longString: string, maxLength: number) => {
      const formatted = formatValue(longString);
      expect(formatted.length).to.be.lessThan(maxLength);
      expect(formatted).to.contain("...");
    },
    assertFormatDate: (formatValue: (v: any) => string, date: Date, expected: string) => {
      expect(formatValue(date)).to.equal(expected);
    },
    assertFormatBoolean: (formatValue: (v: any) => string, value: boolean, expected: string) => {
      expect(formatValue(value)).to.equal(expected);
    },
    assertFormatArray: (formatValue: (v: any) => string, arr: any[], expectedPattern: string) => {
      expect(formatValue(arr)).to.contain(expectedPattern);
    },
    assertFormatObject: (formatValue: (v: any) => string, obj: any, expectedPattern: string) => {
      expect(formatValue(obj)).to.contain(expectedPattern);
    },
    assertFormatPercentage: (formatPercentage: (v: any) => string, value: number, expected: string) => {
      expect(formatPercentage(value)).to.equal(expected);
    },
    assertFormatPercentageNull: (formatPercentage: (v: any) => string) => {
      expect(formatPercentage(null)).to.equal("0.0%");
      expect(formatPercentage(undefined)).to.equal("0.0%");
      expect(formatPercentage(NaN)).to.equal("0.0%");
    }
  };
}

export interface DOMQueryHelpers {
  queryOne: (selector: string, parent?: any) => any;
  queryAll: (selector: string, parent?: any) => any[];
  assertElementExists: (selector: string, parent?: any, message?: string) => void;
  assertElementCount: (selector: string, expectedCount: number, parent?: any) => void;
  assertElementTextContains: (selector: string, text: string, parent?: any) => void;
  assertElementHasClass: (element: any, className: string) => void;
  assertElementIsButton: (element: any) => void;
}

export function createDOMQueryHelpers(document: any, expect: any): DOMQueryHelpers {
  return {
    queryOne: (selector: string, parent?: any) => {
      const root = parent || document;
      return root.querySelector(selector);
    },
    queryAll: (selector: string, parent?: any) => {
      const root = parent || document;
      return Array.from(root.querySelectorAll(selector));
    },
    assertElementExists: (selector: string, parent?: any, message?: string) => {
      const element = document.querySelector(selector);
      expect(element).to.not.be.null;
      if (message) {
        expect(element).to.not.be.null;
      }
    },
    assertElementCount: (selector: string, expectedCount: number, parent?: any) => {
      const elements = Array.from((parent || document).querySelectorAll(selector));
      expect(elements.length).to.equal(expectedCount);
    },
    assertElementTextContains: (selector: string, text: string, parent?: any) => {
      const element = (parent || document).querySelector(selector);
      expect(element.textContent).to.contain(text);
    },
    assertElementHasClass: (element: any, className: string) => {
      expect(element.classList.contains(className)).to.be.true;
    },
    assertElementIsButton: (element: any) => {
      expect(element.tagName.toLowerCase()).to.equal("button");
      expect(element.type).to.equal("button");
    }
  };
}

export interface EventHelpers {
  createClickEvent: (bubbles?: boolean, cancelable?: boolean) => any;
  dispatchClick: (element: any, bubbles?: boolean, cancelable?: boolean) => void;
  trackEventPropagation: (event: any) => {stopPropagationCalled: string[]; stopImmediateCalled: string[]};
  waitForElement: (selector: string, timeout?: number) => Promise<any>;
  waitForCondition: (predicate: () => boolean, timeout?: number) => Promise<void>;
}

export function createEventHelpers(window: any, document: any): EventHelpers {
  return {
    createClickEvent: (bubbles = true, cancelable = true) => {
      return new window.MouseEvent("click", {bubbles, cancelable});
    },
    dispatchClick: (element: any, bubbles = true, cancelable = true) => {
      const clickEvent = new window.MouseEvent("click", {bubbles, cancelable});
      element.dispatchEvent(clickEvent);
    },
    trackEventPropagation: (event: any) => {
      const stopPropagationCalled: string[] = [];
      const stopImmediateCalled: string[] = [];

      const originalStop = event.stopPropagation.bind(event);
      const originalStopImmediate = event.stopImmediatePropagation.bind(event);

      event.stopPropagation = () => {
        stopPropagationCalled.push("stopPropagation");
        originalStop();
      };
      event.stopImmediatePropagation = () => {
        stopImmediateCalled.push("stopImmediatePropagation");
        originalStopImmediate();
      };

      return {stopPropagationCalled, stopImmediateCalled};
    },
    waitForElement: (selector: string, timeout = 2000) => {
      return waitFor(() => document.querySelector(selector), timeout).then(() => document.querySelector(selector));
    },
    waitForCondition: waitFor
  };
}

export interface PanelHelpers {
  getFieldAnalysisPanels: () => any[];
  getSinglePanel: () => any;
  getPanelHeader: (panel: any) => any;
  getPanelContent: (panel: any) => any;
  getCloseButton: (panel: any) => any;
  getOverviewTable: (panel: any) => any;
  getCodeBlocks: (panel: any) => any[];
  getCopyButtons: (panel: any) => any[];
  getTopValuesSection: (panel: any) => any;
  getTopValueItems: (panel: any) => any[];
}

export function createPanelHelpers(document: any): PanelHelpers {
  return {
    getFieldAnalysisPanels: () => Array.from(document.querySelectorAll(".observablehq-field-analysis-panel")),
    getSinglePanel: () => document.querySelector(".observablehq-field-analysis-panel"),
    getPanelHeader: (panel: any) => panel.querySelector(".observablehq-field-analysis-header"),
    getPanelContent: (panel: any) => panel.querySelector(".observablehq-field-analysis-content"),
    getCloseButton: (panel: any) => panel.querySelector(".observablehq-field-analysis-close"),
    getOverviewTable: (panel: any) => panel.querySelector(".observablehq-field-analysis-table"),
    getCodeBlocks: (panel: any) => Array.from(panel.querySelectorAll(".observablehq-code-block")),
    getCopyButtons: (panel: any) => Array.from(panel.querySelectorAll(".observablehq-copy-button")),
    getTopValuesSection: (panel: any) => panel.querySelector(".observablehq-top-values"),
    getTopValueItems: (panel: any) => Array.from(panel.querySelectorAll(".observablehq-top-value-item"))
  };
}

export interface TableHelpers {
  getInfoIcons: (tableEl: any) => any[];
  getFirstInfoIcon: (tableEl: any) => any;
  getHeaders: (tableEl: any) => any[];
  getFirstHeader: (tableEl: any) => any;
  getFirstRowValue: (tableEl: any) => string | undefined;
  getSelectableHeaders: (tableEl: any) => any[];
  hasAnalyzableHeaders: (tableEl: any) => boolean;
}

export function createTableHelpers(): TableHelpers {
  return {
    getInfoIcons: (tableEl: any) => Array.from(tableEl.querySelectorAll(".observablehq-table-header-icon")),
    getFirstInfoIcon: (tableEl: any) => tableEl.querySelector(".observablehq-table-header-icon"),
    getHeaders: (tableEl: any) => Array.from(tableEl.querySelectorAll("thead th:not(.observablehq--select)")),
    getFirstHeader: (tableEl: any) => tableEl.querySelector("thead th:not(.observablehq--select)"),
    getFirstRowValue: (tableEl: any) => {
      const firstRow = tableEl.querySelector("tbody tr:first-child td:not(.observablehq--select)");
      return firstRow?.textContent?.trim();
    },
    getSelectableHeaders: (tableEl: any) => Array.from(tableEl.querySelectorAll("thead th")),
    hasAnalyzableHeaders: (tableEl: any) => {
      return tableEl.querySelectorAll(".observablehq-table-header-analyzable").length > 0;
    }
  };
}

export interface ClipboardHelpers {
  state: {clipboardText: string; clipboardCalled: boolean};
  setup: () => void;
  reset: () => void;
  assertCalled: () => void;
  assertTextContains: (text: string) => void;
  assertTextContainsVisualization: () => void;
}

export function createClipboardHelpers(window: any, expect: any): ClipboardHelpers {
  const state = {clipboardText: "", clipboardCalled: false};

  return {
    state,
    setup: () => {
      setupClipboardMock(window);
    },
    reset: () => {
      state.clipboardText = "";
      state.clipboardCalled = false;
    },
    assertCalled: () => {
      expect(state.clipboardCalled).to.be.true;
    },
    assertTextContains: (text: string) => {
      expect(state.clipboardText.length).to.be.greaterThan(0);
      expect(state.clipboardText).to.contain(text);
    },
    assertTextContainsVisualization: () => {
      expect(state.clipboardText.length).to.be.greaterThan(0);
      expect(
        state.clipboardText.includes("Plot") || state.clipboardText.includes("mark")
      ).to.be.true;
    }
  };
}
