import {expect} from "chai";
import {JSDOM} from "jsdom";

interface ExtendedComment extends Comment {
  _nodes: Node[];
  _expanded: any[];
  _error: boolean;
  _root: any;
}

describe("displayHandlers", () => {
  let dom: JSDOM;
  let document: Document;
  let displayHandlers: any;
  let consoleErrorMock: any;

  function createRoot(): ExtendedComment {
    const root = document.createComment(":00000000:") as ExtendedComment;
    root._nodes = [];
    root._expanded = [];
    root._error = false;
    return root;
  }

  beforeEach(async () => {
    dom = new JSDOM("<!DOCTYPE html><html><head></head><body></body></html>");
    (global as any).document = dom.window.document;
    (global as any).Node = dom.window.Node;
    document = dom.window.document;

    consoleErrorMock = console.error;
    console.error = () => {};

    const module = await import("../../src/client/displayHandlers.js");
    displayHandlers = module.createDisplayHandlers();
  });

  afterEach(() => {
    delete (global as any).document;
    delete (global as any).Node;
    console.error = consoleErrorMock;
  });

  describe("clear", () => {
    it("should clear all nodes from root", () => {
      const root = createRoot();
      const parent = document.createElement("div");
      parent.appendChild(root);

      const node1 = document.createElement("span");
      const node2 = document.createTextNode("text");
      parent.insertBefore(node1, root);
      parent.insertBefore(node2, root);

      root._nodes = [node1, node2];
      root._expanded = [];

      displayHandlers.clear(root);

      expect(root._nodes.length).to.equal(0);
      expect(parent.contains(node1)).to.be.false;
      expect(parent.contains(node2)).to.be.false;
    });

    it("should save expanded state if root has _expanded", () => {
      const root = createRoot();
      const parent = document.createElement("div");
      parent.appendChild(root);

      const node1 = document.createElement("div");
      node1.classList.add("observablehq");
      const expandedChild = document.createElement("div");
      expandedChild.classList.add("observablehq--expanded");
      node1.appendChild(expandedChild);

      parent.insertBefore(node1, root);

      root._nodes = [node1];
      root._expanded = [];

      displayHandlers.clear(root);

      expect(root._expanded.length).to.equal(1);
    });
  });

  describe("reset", () => {
    it("should clear error flag and restore loading indicator", () => {
      const root = createRoot();
      const parent = document.createElement("div");
      parent.appendChild(root);

      const loading = document.createElement("observablehq-loading");
      parent.insertBefore(loading, root);

      const errorNode = document.createElement("div");
      errorNode.classList.add("observablehq--error");
      parent.insertBefore(errorNode, root);

      root._nodes = [errorNode];
      root._error = true;

      displayHandlers.reset(root, loading);

      expect(root._error).to.be.false;
      expect(parent.contains(loading)).to.be.true;
      expect(parent.contains(errorNode)).to.be.false;
    });

    it("should not do anything if no error flag", () => {
      const root = createRoot();
      const parent = document.createElement("div");
      parent.appendChild(root);

      const loading = document.createElement("observablehq-loading");
      parent.insertBefore(loading, root);

      root._error = false;
      root._nodes = [];

      displayHandlers.reset(root, loading);

      expect(root._error).to.be.false;
    });
  });

  describe("reject", () => {
    it("should set error flag and display error", () => {
      const root = createRoot();
      const parent = document.createElement("div");
      parent.appendChild(root);

      const loading = document.createElement("observablehq-loading");
      parent.insertBefore(loading, root);

      root._nodes = [loading];
      root._error = false;

      const error = new Error("test error");
      displayHandlers.reject(root, error);

      expect(root._error).to.be.true;
      expect(root._nodes.length).to.be.greaterThan(0);

      const errorElement = parent.querySelector(".observablehq--error");
      expect(errorElement).to.not.be.null;
    });

    it("should clear existing nodes before displaying error", () => {
      const root = createRoot();
      const parent = document.createElement("div");
      parent.appendChild(root);

      const existingNode = document.createElement("div");
      parent.insertBefore(existingNode, root);

      root._nodes = [existingNode];
      root._error = false;

      const error = new Error("test error");
      displayHandlers.reject(root, error);

      expect(parent.contains(existingNode)).to.be.false;
    });
  });

  describe("displayNode", () => {
    it("should insert element node before root", () => {
      const root = createRoot();
      const parent = document.createElement("div");
      parent.appendChild(root);

      const node = document.createElement("span");
      node.textContent = "test";

      root._nodes = [];

      displayHandlers.displayNode(root, node);

      expect(root._nodes.length).to.equal(1);
      expect(root._nodes[0]).to.equal(node);
      expect(parent.contains(node)).to.be.true;
      expect(root.previousSibling).to.equal(node);
    });

    it("should handle document fragments", () => {
      const root = createRoot();
      const parent = document.createElement("div");
      parent.appendChild(root);

      const fragment = document.createDocumentFragment();
      const node1 = document.createElement("span");
      const node2 = document.createTextNode("text");
      fragment.appendChild(node1);
      fragment.appendChild(node2);

      root._nodes = [];

      displayHandlers.displayNode(root, fragment);

      expect(root._nodes.length).to.equal(2);
      expect(parent.contains(node1)).to.be.true;
      expect(parent.contains(node2)).to.be.true;
    });
  });

  describe("displayInline", () => {
    it("should display node value directly", () => {
      const root = createRoot();
      const parent = document.createElement("div");
      parent.appendChild(root);

      root._nodes = [];

      const element = document.createElement("span");
      element.textContent = "test";
      displayHandlers.displayInline(root, element);

      expect(root._nodes.length).to.equal(1);
      expect(root._nodes[0]).to.equal(element);
    });

    it("should display string as text node", () => {
      const root = createRoot();
      const parent = document.createElement("div");
      parent.appendChild(root);

      root._nodes = [];

      displayHandlers.displayInline(root, "test string");

      expect(root._nodes.length).to.equal(1);
      expect(root._nodes[0].nodeType).to.equal(3);
      expect(root._nodes[0].textContent).to.equal("test string");
    });

    it("should display iterable values", () => {
      const root = createRoot();
      const parent = document.createElement("div");
      parent.appendChild(root);

      root._nodes = [];

      displayHandlers.displayInline(root, ["a", "b", "c"]);

      expect(root._nodes.length).to.equal(3);
      expect(root._nodes[0].textContent).to.equal("a");
      expect(root._nodes[1].textContent).to.equal("b");
      expect(root._nodes[2].textContent).to.equal("c");
    });
  });

  describe("displayBlock", () => {
    it("should display node value directly", () => {
      const root = createRoot();
      const parent = document.createElement("div");
      parent.appendChild(root);

      root._nodes = [];
      root._expanded = [];

      const element = document.createElement("span");
      element.textContent = "test";
      displayHandlers.displayBlock(root, element);

      expect(root._nodes.length).to.equal(1);
      expect(root._nodes[0]).to.equal(element);
    });
  });

  describe("isNode", () => {
    it("should return true for DOM nodes", () => {
      const element = document.createElement("div");
      const textNode = document.createTextNode("text");
      const comment = document.createComment("comment");

      expect(displayHandlers.isNode(element)).to.be.true;
      expect(displayHandlers.isNode(textNode)).to.be.true;
      expect(displayHandlers.isNode(comment)).to.be.true;
    });

    it("should return false for non-nodes", () => {
      expect(displayHandlers.isNode(null)).to.be.false;
      expect(displayHandlers.isNode(undefined)).to.be.false;
      expect(displayHandlers.isNode({})).to.be.false;
      expect(displayHandlers.isNode("string")).to.be.false;
      expect(displayHandlers.isNode(123)).to.be.false;
    });
  });

  describe("createDisplayHandlers", () => {
    it("should return an object with all expected methods", () => {
      expect(displayHandlers).to.have.property("clear").that.is.a("function");
      expect(displayHandlers).to.have.property("reset").that.is.a("function");
      expect(displayHandlers).to.have.property("reject").that.is.a("function");
      expect(displayHandlers).to.have.property("setupDisplayHandlers").that.is.a("function");
      expect(displayHandlers).to.have.property("displayNode").that.is.a("function");
      expect(displayHandlers).to.have.property("displayInline").that.is.a("function");
      expect(displayHandlers).to.have.property("displayBlock").that.is.a("function");
      expect(displayHandlers).to.have.property("displayJsx").that.is.a("function");
      expect(displayHandlers).to.have.property("isNode").that.is.a("function");
      expect(displayHandlers).to.have.property("getExpanded").that.is.a("function");
      expect(displayHandlers).to.have.property("getNodePath").that.is.a("function");
      expect(displayHandlers).to.have.property("getChildIndex").that.is.a("function");
    });
  });
});
