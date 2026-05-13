import {expect} from "chai";
import {JSDOM} from "jsdom";

describe("moduleLoader", () => {
  let dom: JSDOM;
  let document: Document;

  beforeEach(() => {
    dom = new JSDOM("<!DOCTYPE html><html><head></head><body></body></html>");
    (global as any).document = dom.window.document;
    (global as any).Node = dom.window.Node;
    (global as any).NodeFilter = dom.window.NodeFilter;
    document = dom.window.document;
  });

  afterEach(() => {
    delete (global as any).document;
    delete (global as any).Node;
    delete (global as any).NodeFilter;
  });

  describe("findRoots", () => {
    it("should find root comments in document", async () => {
      const {findRoots} = await import("../../src/client/moduleLoader.js");

      const root1 = document.createComment(":00000000:");
      const root2 = document.createComment(":12345678:");
      const root3 = document.createComment(":abcdef12-1:");

      const div = document.createElement("div");
      div.appendChild(root1);
      div.appendChild(document.createTextNode("text"));
      div.appendChild(root2);

      const nested = document.createElement("span");
      nested.appendChild(root3);
      div.appendChild(nested);

      document.body.appendChild(div);

      const roots = findRoots(document.body);

      expect(roots.size).to.equal(3);
      expect(roots.has("00000000")).to.be.true;
      expect(roots.has("12345678")).to.be.true;
      expect(roots.has("abcdef12-1")).to.be.true;
    });

    it("should ignore non-root comments", async () => {
      const {findRoots} = await import("../../src/client/moduleLoader.js");

      const regularComment = document.createComment("regular comment");
      const invalidComment = document.createComment(":notvalid:");
      const validRoot = document.createComment(":00000000:");

      document.body.appendChild(regularComment);
      document.body.appendChild(invalidComment);
      document.body.appendChild(validRoot);

      const roots = findRoots(document.body);

      expect(roots.size).to.equal(1);
      expect(roots.has("00000000")).to.be.true;
    });

    it("should return empty map if no roots found", async () => {
      const {findRoots} = await import("../../src/client/moduleLoader.js");

      const div = document.createElement("div");
      div.textContent = "no roots here";
      document.body.appendChild(div);

      const roots = findRoots(document.body);

      expect(roots.size).to.equal(0);
    });
  });

  describe("findLoading", () => {
    it("should find loading element before root", async () => {
      const {findLoading} = await import("../../src/client/moduleLoader.js");

      const root = document.createComment(":00000000:");
      const loading = document.createElement("observablehq-loading");

      const parent = document.createElement("div");
      parent.appendChild(loading);
      parent.appendChild(root);

      document.body.appendChild(parent);

      const found = findLoading(root);

      expect(found).to.equal(loading);
    });

    it("should return null if no loading element before root", async () => {
      const {findLoading} = await import("../../src/client/moduleLoader.js");

      const root = document.createComment(":00000000:");
      const otherElement = document.createElement("span");

      const parent = document.createElement("div");
      parent.appendChild(otherElement);
      parent.appendChild(root);

      document.body.appendChild(parent);

      const found = findLoading(root);

      expect(found).to.be.null;
    });

    it("should return null if root has no previous sibling", async () => {
      const {findLoading} = await import("../../src/client/moduleLoader.js");

      const root = document.createComment(":00000000:");
      const parent = document.createElement("div");
      parent.appendChild(root);
      document.body.appendChild(parent);

      const found = findLoading(root);

      expect(found).to.be.null;
    });
  });

  describe("initRoots", () => {
    it("should initialize roots from document body", async () => {
      const {initRoots, getRootsById} = await import("../../src/client/moduleLoader.js");

      const root1 = document.createComment(":00000000:");
      const root2 = document.createComment(":11111111:");

      document.body.appendChild(root1);
      document.body.appendChild(root2);

      initRoots(document.body);
      const rootsById = getRootsById();

      expect(rootsById.size).to.equal(2);
      expect(rootsById.has("00000000")).to.be.true;
      expect(rootsById.has("11111111")).to.be.true;
    });
  });

  describe("registerRoot", () => {
    it("should register a root", async () => {
      const {registerRoot, getRootsById} = await import("../../src/client/moduleLoader.js");

      const root = document.createComment(":22222222:");
      registerRoot("22222222", root);

      const rootsById = getRootsById();
      expect(rootsById.get("22222222")).to.equal(root);
    });

    it("should unregister a root when node is null", async () => {
      const {registerRoot, getRootsById} = await import("../../src/client/moduleLoader.js");

      const root = document.createComment(":33333333:");
      registerRoot("33333333", root);

      let rootsById = getRootsById();
      expect(rootsById.has("33333333")).to.be.true;

      registerRoot("33333333", null);

      rootsById = getRootsById();
      expect(rootsById.has("33333333")).to.be.false;
    });
  });
});
