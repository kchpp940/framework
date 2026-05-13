import {expect} from "chai";
import {JSDOM} from "jsdom";

describe("preview hot update flow", () => {
  let dom: JSDOM;
  let document: Document;
  let styleInjector: any;
  let interactionEnhancer: any;
  let previewSocket: any;
  let displayHandlers: any;
  let moduleLoader: any;

  beforeEach(async () => {
    dom = new JSDOM(`
      <!DOCTYPE html>
      <html>
        <head></head>
        <body>
          <main></main>
        </body>
      </html>
    `);
    
    (global as any).document = dom.window.document;
    (global as any).Node = dom.window.Node;
    (global as any).NodeFilter = dom.window.NodeFilter;
    (global as any).location = new URL("http://localhost:3000/test");
    (global as any).navigator = {
      clipboard: {
        writeText: () => Promise.resolve()
      }
    };
    document = dom.window.document;

    styleInjector = await import("../../src/client/styleInjector.js");
    interactionEnhancer = await import("../../src/client/interactionEnhancer.js");
    previewSocket = await import("../../src/client/previewSocket.js");
    displayHandlers = await import("../../src/client/displayHandlers.js");
    moduleLoader = await import("../../src/client/moduleLoader.js");
  });

  afterEach(() => {
    delete (global as any).document;
    delete (global as any).Node;
    delete (global as any).NodeFilter;
    delete (global as any).location;
    delete (global as any).navigator;
  });

  describe("stylesheet update flow", () => {
    it("should handle initial stylesheet injection", () => {
      const {injectStylesheet} = styleInjector;
      const href = "http://example.com/style.css";
      const link = injectStylesheet(href);
      
      expect(link).to.be.an.instanceOf(dom.window.HTMLLinkElement);
      expect(document.head?.querySelectorAll("link[rel='stylesheet']").length).to.equal(1);
    });

    it("should handle single stylesheet update efficiently", () => {
      const {injectStylesheet, applyStylesheetChanges} = styleInjector;
      const oldHref = "http://example.com/old.css";
      const newHref = "http://example.com/new.css";
      
      injectStylesheet(oldHref);
      const originalLink = document.head?.querySelector(`link[href="${oldHref}"]`);
      
      const results = applyStylesheetChanges([newHref], [oldHref]);
      
      expect(results.length).to.equal(1);
      expect(results[0]).to.equal(originalLink);
      expect(document.head?.querySelector(`link[href="${oldHref}"]`)).to.be.null;
      expect(document.head?.querySelector(`link[href="${newHref}"]`)).to.not.be.null;
    });

    it("should handle adding multiple stylesheets", () => {
      const {applyStylesheetChanges} = styleInjector;
      const href1 = "http://example.com/style1.css";
      const href2 = "http://example.com/style2.css";
      
      const results = applyStylesheetChanges([href1, href2], []);
      
      expect(results.length).to.equal(2);
      expect(document.head?.querySelectorAll("link[rel='stylesheet']").length).to.equal(2);
    });

    it("should handle removing stylesheets", () => {
      const {injectStylesheet, applyStylesheetChanges} = styleInjector;
      const href1 = "http://example.com/style1.css";
      const href2 = "http://example.com/style2.css";
      
      injectStylesheet(href1);
      injectStylesheet(href2);
      expect(document.head?.querySelectorAll("link[rel='stylesheet']").length).to.equal(2);
      
      applyStylesheetChanges([], [href1, href2]);
      
      expect(document.head?.querySelectorAll("link[rel='stylesheet']").length).to.equal(0);
    });
  });

  describe("root replacement flow", () => {
    it("should replace added root with removed root preserving nodes", () => {
      const {replaceRoot} = previewSocket;
      
      const parent = document.createElement("div");
      const main = document.querySelector("main")!;
      main.appendChild(parent);
      
      const added = document.createComment(":00000000:");
      const removed = document.createComment(":11111111:");
      (removed as any)._nodes = [];
      
      parent.appendChild(added);
      
      const preservedNode1 = document.createElement("span");
      preservedNode1.textContent = "preserved 1";
      const preservedNode2 = document.createTextNode("preserved 2");
      (removed as any)._nodes = [preservedNode1, preservedNode2];
      
      replaceRoot(added, removed, () => null);
      
      expect(parent.contains(added)).to.be.false;
      expect(parent.contains(removed)).to.be.true;
      expect(parent.contains(preservedNode1)).to.be.true;
      expect(parent.contains(preservedNode2)).to.be.true;
    });

    it("should remove loading element when replacing root", () => {
      const {replaceRoot} = previewSocket;
      
      const parent = document.createElement("div");
      const main = document.querySelector("main")!;
      main.appendChild(parent);
      
      const loading = document.createElement("observablehq-loading");
      const added = document.createComment(":00000000:");
      const removed = document.createComment(":11111111:");
      (removed as any)._nodes = [];
      
      parent.appendChild(loading);
      parent.appendChild(added);
      
      const findLoadingMock = () => loading;
      
      expect(parent.contains(loading)).to.be.true;
      
      replaceRoot(added, removed, findLoadingMock);
      
      expect(parent.contains(loading)).to.be.false;
    });
  });

  describe("error display flow", () => {
    it("should clear nodes and display error when rejecting", () => {
      const handlers = displayHandlers.createDisplayHandlers();
      
      const root = document.createComment(":00000000:");
      const parent = document.createElement("div");
      parent.appendChild(root);
      
      const existingNode = document.createElement("div");
      existingNode.textContent = "existing content";
      parent.insertBefore(existingNode, root);
      
      (root as any)._nodes = [existingNode];
      (root as any)._error = false;
      
      const testError = new Error("test error message");
      handlers.reject(root, testError);
      
      expect((root as any)._error).to.be.true;
      expect((root as any)._nodes.length).to.be.greaterThan(0);
      expect(parent.contains(existingNode)).to.be.false;
      
      const errorElement = parent.querySelector(".observablehq--error");
      expect(errorElement).to.not.be.null;
    });

    it("should clear error and restore loading indicator when resetting", () => {
      const handlers = displayHandlers.createDisplayHandlers();
      
      const root = document.createComment(":00000000:");
      const parent = document.createElement("div");
      parent.appendChild(root);
      
      const loading = document.createElement("observablehq-loading");
      parent.insertBefore(loading, root);
      
      const errorNode = document.createElement("div");
      errorNode.classList.add("observablehq--error");
      parent.insertBefore(errorNode, root);
      
      (root as any)._nodes = [errorNode];
      (root as any)._error = true;
      
      handlers.reset(root, loading);
      
      expect((root as any)._error).to.be.false;
      expect(parent.contains(loading)).to.be.true;
      expect(parent.contains(errorNode)).to.be.false;
    });
  });

  describe("copy button enhancement flow", () => {
    it("should add copy buttons to pre elements", () => {
      const {enableCopyButtons} = interactionEnhancer;
      
      const pre = document.createElement("pre");
      pre.textContent = "const x = 1;";
      document.body.appendChild(pre);
      
      enableCopyButtons();
      
      const container = document.querySelector(".observablehq-pre-container");
      expect(container).to.not.be.null;
      
      const copyButton = container?.querySelector(".observablehq-pre-copy");
      expect(copyButton).to.not.be.null;
    });

    it("should wrap pre elements in container div", () => {
      const {enableCopyButtons} = interactionEnhancer;
      
      const pre = document.createElement("pre");
      pre.textContent = "test code";
      const parentDiv = document.createElement("div");
      parentDiv.appendChild(pre);
      document.body.appendChild(parentDiv);
      
      enableCopyButtons();
      
      const container = document.querySelector(".observablehq-pre-container");
      expect(container?.parentNode).to.equal(parentDiv);
      expect(container?.querySelector("pre")).to.equal(pre);
    });

    it("should not add duplicate copy buttons", () => {
      const {enableCopyButtons} = interactionEnhancer;
      
      const pre = document.createElement("pre");
      pre.textContent = "test code";
      document.body.appendChild(pre);
      
      enableCopyButtons();
      enableCopyButtons();
      
      const containers = document.querySelectorAll(".observablehq-pre-container");
      expect(containers.length).to.equal(1);
      
      const copyButtons = document.querySelectorAll(".observablehq-pre-copy");
      expect(copyButtons.length).to.equal(1);
    });

    it("should skip pre elements with data-copy=none", () => {
      const {enableCopyButtons} = interactionEnhancer;
      
      const pre1 = document.createElement("pre");
      pre1.setAttribute("data-copy", "none");
      pre1.textContent = "no copy";
      document.body.appendChild(pre1);
      
      const pre2 = document.createElement("pre");
      pre2.textContent = "with copy";
      document.body.appendChild(pre2);
      
      enableCopyButtons();
      
      const containers = document.querySelectorAll(".observablehq-pre-container");
      expect(containers.length).to.equal(1);
    });

    it("should copy data attributes from pre to container", () => {
      const {enableCopyButtons} = interactionEnhancer;
      
      const pre = document.createElement("pre");
      pre.textContent = "test code";
      pre.setAttribute("data-language", "typescript");
      pre.setAttribute("data-testid", "code-block");
      document.body.appendChild(pre);
      
      enableCopyButtons();
      
      const container = document.querySelector(".observablehq-pre-container");
      expect(container?.getAttribute("data-language")).to.equal("typescript");
      expect(container?.getAttribute("data-testid")).to.equal("code-block");
    });
  });

  describe("integrated update handler flow", () => {
    it("should create update handlers with all required methods", () => {
      const {createPreviewUpdateHandlers} = previewSocket;
      
      const mockModuleLoader = {
        findRoots: () => new Map(),
        findLoading: () => null,
        registerRoot: () => {},
        undefineCell: () => {},
        runtime: {
          _updates: new Set(),
          _compute: () => {},
          _builtin: {
            _resolve: () => ({
              define: () => {},
              _definition: () => {}
            })
          }
        },
        main: {
          _resolve: () => ({})
        }
      };

      const mockDisplayHandlers = displayHandlers.createDisplayHandlers();
      const mockStyleInjector = styleInjector;
      const mockInteractionEnhancer = interactionEnhancer;
      const mockCompile = () => {};

      const handlers = createPreviewUpdateHandlers({
        moduleLoader: mockModuleLoader,
        displayHandlers: mockDisplayHandlers,
        styleInjector: mockStyleInjector,
        interactionEnhancer: mockInteractionEnhancer,
        compile: mockCompile
      });

      expect(handlers).to.have.property("handleUpdate").that.is.a("function");
      expect(handlers).to.have.property("handleFileChanges").that.is.a("function");
      expect(handlers).to.have.property("handleTableChanges").that.is.a("function");
    });

    it("should find and register roots from document", () => {
      const {findRoots, registerRoot, getRootsById} = moduleLoader;
      
      const main = document.querySelector("main")!;
      const root1 = document.createComment(":aaaaaaaa:");
      const root2 = document.createComment(":bbbbbbbb:");
      main.appendChild(root1);
      main.appendChild(root2);
      
      const roots = findRoots(document.body);
      expect(roots.size).to.equal(2);
      expect(roots.has("aaaaaaaa")).to.be.true;
      expect(roots.has("bbbbbbbb")).to.be.true;
      
      registerRoot("testid", document.createComment(":cccccccc:"));
      const rootsById = getRootsById();
      expect(rootsById.has("testid")).to.be.true;
      
      registerRoot("testid", null);
      expect(getRootsById().has("testid")).to.be.false;
    });
  });
});
