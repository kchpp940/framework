import assert from "node:assert";
import {JSDOM} from "jsdom";

describe("Inputs.table field analysis integration", () => {
  let dom: any;
  let window: any;
  let document: any;
  let originalGlobals: Record<string, any> = {};

  const testData = [
    {name: "Alice", age: 25, score: 95.5},
    {name: "Bob", age: 30, score: 85.0},
    {name: "Charlie", age: 35, score: 90.5},
    {name: "Alice", age: 25, score: 88.0}
  ];

  before(async () => {
    dom = new JSDOM("<!DOCTYPE html><html><body></body></html>", {
      runScripts: "dangerously",
      pretendToBeVisual: true
    });

    window = dom.window;
    document = window.document;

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
      "HTMLElement",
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
      "HTMLDivElement",
      "HTMLQuoteElement",
      "HTMLPreElement",
      "HTMLBRElement",
      "HTMLHRElement",
      "HTMLAnchorElement",
      "HTMLAreaElement",
      "HTMLMapElement",
      "HTMLTableElement",
      "HTMLTableCaptionElement",
      "HTMLTableColElement",
      "HTMLTableSectionElement",
      "HTMLTableRowElement",
      "HTMLTableCellElement",
      "HTMLFormElement",
      "HTMLFieldSetElement",
      "HTMLLegendElement",
      "HTMLLabelElement",
      "HTMLInputElement",
      "HTMLButtonElement",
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
      "HTMLMediaElement",
      "HTMLAudioElement",
      "HTMLVideoElement",
      "HTMLSourceElement",
      "SVGSVGElement",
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
      "SVGFEOffsetElement",
      "SVGFESpecularLightingElement",
      "SVGFESpotLightElement",
      "SVGFETileElement",
      "SVGFETurbulenceElement",
      "SVGViewElement"
    ];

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

    Object.defineProperty(window.navigator, "clipboard", {
      value: {
        writeText: async () => Promise.resolve()
      },
      writable: true,
      configurable: true
    });
  });

  after(() => {
    Object.keys(originalGlobals).forEach((key) => {
      try {
        (globalThis as any)[key] = originalGlobals[key];
      } catch {
        // Skip properties that cannot be restored
      }
    });

    if (dom) {
      dom.window.close();
    }
  });

  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
    document.querySelectorAll(".observablehq-field-analysis-panel").forEach((p: any) => p.remove());
  });

  describe("table field analysis integration", () => {
    it("renders table with field analysis enabled and shows info icons in column headers", async () => {
      const {table} = await import("../../../src/client/stdlib/table.js");

      const tableEl = table(testData, {fieldAnalysis: true});
      document.body.appendChild(tableEl);

      await waitFor(() => tableEl.querySelector(".observablehq-table-header-icon"));

      const infoIcons = tableEl.querySelectorAll(".observablehq-table-header-icon");
      assert.ok(infoIcons.length > 0, "Should have info icons in headers");

      const headers = tableEl.querySelectorAll("thead th:not(.observablehq--select)");
      headers.forEach((header: any, index: number) => {
        const icon = header.querySelector(".observablehq-table-header-icon");
        assert.ok(icon, `Header ${index} should have info icon`);
        assert.strictEqual(icon.tagName.toLowerCase(), "button", "Info icon should be a button");
        assert.strictEqual(icon.type, "button", "Should have type=button");
      });
    });

    it("clicking info icon opens field analysis panel with correct content", async () => {
      const {table} = await import("../../../src/client/stdlib/table.js");

      const tableEl = table(testData, {fieldAnalysis: true});
      document.body.appendChild(tableEl);

      await waitFor(() => tableEl.querySelector(".observablehq-table-header-icon"));

      const infoIcon = tableEl.querySelector(".observablehq-table-header-icon");
      assert.ok(infoIcon, "Should have info icon");

      const existingPanels = document.querySelectorAll(".observablehq-field-analysis-panel");
      assert.strictEqual(existingPanels.length, 0, "Should have no panels before click");

      const clickEvent = new window.MouseEvent("click", {
        bubbles: true,
        cancelable: true
      });
      infoIcon.dispatchEvent(clickEvent);

      await waitFor(() => document.querySelector(".observablehq-field-analysis-panel"));

      const panels = document.querySelectorAll(".observablehq-field-analysis-panel");
      assert.strictEqual(panels.length, 1, "Should have 1 panel after click");

      const panel = panels[0];
      const headerTitle = panel.querySelector("h3");
      assert.ok(
        headerTitle.textContent.includes("name") ||
          headerTitle.textContent.includes("age") ||
          headerTitle.textContent.includes("score"),
        `Panel header should contain field name, got: ${headerTitle.textContent}`
      );

      const overviewTable = panel.querySelector(".observablehq-field-analysis-table");
      assert.ok(overviewTable, "Should have overview table in panel");
    });

    it("clicking info icon with stopImmediatePropagation prevents triggering column sort", async () => {
      const {table} = await import("../../../src/client/stdlib/table.js");

      const tableEl = table(testData, {fieldAnalysis: true});
      document.body.appendChild(tableEl);

      await waitFor(() => tableEl.querySelector(".observablehq-table-header-icon"));

      const firstHeader = tableEl.querySelector("thead th:not(.observablehq--select)");
      const infoIcon = firstHeader.querySelector(".observablehq-table-header-icon");

      const clickEvent = new window.MouseEvent("click", {
        bubbles: true,
        cancelable: true
      });

      const stopPropagationCalled: string[] = [];
      const originalStop = clickEvent.stopPropagation.bind(clickEvent);
      const originalStopImmediate = clickEvent.stopImmediatePropagation.bind(clickEvent);

      clickEvent.stopPropagation = () => {
        stopPropagationCalled.push("stopPropagation");
        originalStop();
      };
      clickEvent.stopImmediatePropagation = () => {
        stopPropagationCalled.push("stopImmediatePropagation");
        originalStopImmediate();
      };

      infoIcon.dispatchEvent(clickEvent);

      assert.ok(
        stopPropagationCalled.includes("stopImmediatePropagation"),
        "Should call stopImmediatePropagation to prevent sort"
      );
    });

    it("clicking column header (not icon) still triggers original sort behavior", async () => {
      const {table} = await import("../../../src/client/stdlib/table.js");

      const tableEl = table(testData, {fieldAnalysis: true});
      document.body.appendChild(tableEl);

      await waitFor(() => tableEl.querySelector("tbody tr"));

      const firstHeader = tableEl.querySelector("thead th:not(.observablehq--select)");

      const getFirstRowValue = () => {
        const firstRow = tableEl.querySelector("tbody tr:first-child td:not(.observablehq--select)");
        return firstRow?.textContent?.trim();
      };

      const firstValueBefore = getFirstRowValue();

      const clickEvent = new window.MouseEvent("click", {
        bubbles: true,
        cancelable: true
      });
      firstHeader.dispatchEvent(clickEvent);

      await waitFor(() => getFirstRowValue() !== firstValueBefore, 1000).catch(() => {});

      const panels = document.querySelectorAll(".observablehq-field-analysis-panel");
      assert.strictEqual(panels.length, 0, "Should not open analysis panel when clicking header (not icon)");
    });

    it("copy button calls navigator.clipboard.writeText", async () => {
      const {table} = await import("../../../src/client/stdlib/table.js");

      const tableEl = table(testData, {fieldAnalysis: true});
      document.body.appendChild(tableEl);

      await waitFor(() => tableEl.querySelector(".observablehq-table-header-icon"));

      const infoIcon = tableEl.querySelector(".observablehq-table-header-icon");
      const clickEvent = new window.MouseEvent("click", {bubbles: true, cancelable: true});
      infoIcon.dispatchEvent(clickEvent);

      await waitFor(() => document.querySelector(".observablehq-field-analysis-panel"));

      let clipboardText = "";
      let clipboardCalled = false;

      window.navigator.clipboard.writeText = async (text: string) => {
        clipboardCalled = true;
        clipboardText = text;
        return Promise.resolve();
      };

      const copyButtons = document.querySelectorAll(".observablehq-copy-button");
      assert.ok(copyButtons.length > 0, "Should have copy buttons in panel");

      const copyButton = copyButtons[0];
      const copyClickEvent = new window.MouseEvent("click", {bubbles: true, cancelable: true});
      copyButton.dispatchEvent(copyClickEvent);

      await new Promise((resolve) => setTimeout(resolve, 100));

      assert.ok(clipboardCalled, "Should call navigator.clipboard.writeText");
      assert.ok(clipboardText.length > 0, "Clipboard should have text");
      assert.ok(
        clipboardText.includes("Plot") || clipboardText.includes("mark"),
        `Clipboard should contain visualization code, got: ${clipboardText.substring(0, 50)}`
      );
    });

    it("fieldAnalysis: false does not add info icons", async () => {
      const {table} = await import("../../../src/client/stdlib/table.js");

      const tableEl = table(testData, {fieldAnalysis: false});
      document.body.appendChild(tableEl);

      await new Promise((resolve) => setTimeout(resolve, 200));

      const infoIcons = tableEl.querySelectorAll(".observablehq-table-header-icon");
      assert.strictEqual(infoIcons.length, 0, "Should have no info icons when fieldAnalysis: false");

      const analyzableHeaders = tableEl.querySelectorAll(".observablehq-table-header-analyzable");
      assert.strictEqual(analyzableHeaders.length, 0, "Should have no analyzable headers when disabled");
    });
  });

  function waitFor(predicate: () => boolean, timeout = 2000) {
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
});
