import {expect} from "chai";
import {JSDOM} from "jsdom";

describe("styleInjector", () => {
  let dom: JSDOM;
  let document: Document;
  let injectStylesheet: (href: string) => any;
  let removeStylesheet: (href: string) => boolean;
  let updateStylesheet: (oldHref: string, newHref: string) => any;
  let applyStylesheetChanges: (added?: string[], removed?: string[]) => any[];

  beforeEach(async () => {
    dom = new JSDOM("<!DOCTYPE html><html><head></head><body></body></html>");
    (global as any).document = dom.window.document;
    document = dom.window.document;

    const module = await import("../../src/client/styleInjector.js");
    injectStylesheet = module.injectStylesheet;
    removeStylesheet = module.removeStylesheet;
    updateStylesheet = module.updateStylesheet;
    applyStylesheetChanges = module.applyStylesheetChanges;
  });

  afterEach(() => {
    delete (global as any).document;
  });

  describe("injectStylesheet", () => {
    it("should inject a stylesheet link into the head", () => {
      const href = "http://example.com/style.css";
      const link = injectStylesheet(href);

      expect(link).to.be.an.instanceOf(dom.window.HTMLLinkElement);
      expect(link.rel).to.equal("stylesheet");
      expect(link.type).to.equal("text/css");
      expect(link.href).to.equal(href);
      expect(document.head?.contains(link)).to.be.true;
    });

    it("should create a new link element for each call", () => {
      const link1 = injectStylesheet("http://example.com/style1.css");
      const link2 = injectStylesheet("http://example.com/style2.css");

      expect(link1).to.not.equal(link2);
      expect(document.head?.querySelectorAll("link[rel='stylesheet']").length).to.equal(2);
    });
  });

  describe("removeStylesheet", () => {
    it("should remove a stylesheet by href", () => {
      const href = "http://example.com/style.css";
      injectStylesheet(href);

      expect(document.head?.querySelectorAll("link[rel='stylesheet']").length).to.equal(1);

      const result = removeStylesheet(href);
      expect(result).to.be.true;
      expect(document.head?.querySelectorAll("link[rel='stylesheet']").length).to.equal(0);
    });

    it("should return false if stylesheet not found", () => {
      const result = removeStylesheet("http://example.com/nonexistent.css");
      expect(result).to.be.false;
    });
  });

  describe("updateStylesheet", () => {
    it("should update the href of an existing stylesheet", () => {
      const oldHref = "http://example.com/old.css";
      const newHref = "http://example.com/new.css";
      const originalLink = injectStylesheet(oldHref);

      const updatedLink = updateStylesheet(oldHref, newHref);

      expect(updatedLink).to.equal(originalLink);
      expect(updatedLink?.href).to.equal(newHref);
      expect(document.head?.querySelector(`link[href="${oldHref}"]`)).to.be.null;
      expect(document.head?.querySelector(`link[href="${newHref}"]`)).to.not.be.null;
    });

    it("should return null if stylesheet not found", () => {
      const result = updateStylesheet("http://example.com/nonexistent.css", "http://example.com/new.css");
      expect(result).to.be.null;
    });
  });

  describe("applyStylesheetChanges", () => {
    it("should handle single stylesheet update efficiently", () => {
      const oldHref = "http://example.com/old.css";
      const newHref = "http://example.com/new.css";
      injectStylesheet(oldHref);

      const results = applyStylesheetChanges([newHref], [oldHref]);

      expect(results.length).to.equal(1);
      expect(results[0]?.href).to.equal(newHref);
      expect(document.head?.querySelectorAll("link[rel='stylesheet']").length).to.equal(1);
    });

    it("should handle adding multiple stylesheets", () => {
      const href1 = "http://example.com/style1.css";
      const href2 = "http://example.com/style2.css";

      const results = applyStylesheetChanges([href1, href2], []);

      expect(results.length).to.equal(2);
      expect(document.head?.querySelectorAll("link[rel='stylesheet']").length).to.equal(2);
    });

    it("should handle removing multiple stylesheets", () => {
      const href1 = "http://example.com/style1.css";
      const href2 = "http://example.com/style2.css";
      injectStylesheet(href1);
      injectStylesheet(href2);

      expect(document.head?.querySelectorAll("link[rel='stylesheet']").length).to.equal(2);

      applyStylesheetChanges([], [href1, href2]);

      expect(document.head?.querySelectorAll("link[rel='stylesheet']").length).to.equal(0);
    });

    it("should handle both adding and removing stylesheets", () => {
      const oldHref = "http://example.com/old.css";
      const newHref = "http://example.com/new.css";
      injectStylesheet(oldHref);

      expect(document.head?.querySelectorAll("link[rel='stylesheet']").length).to.equal(1);

      applyStylesheetChanges([newHref], [oldHref]);

      const links = document.head?.querySelectorAll("link[rel='stylesheet']") || [];
      expect(links.length).to.equal(1);
      expect(links[0]?.getAttribute("href")).to.equal(newHref);
    });

    it("should handle empty arrays gracefully", () => {
      const results = applyStylesheetChanges([], []);
      expect(results.length).to.equal(0);
      expect(document.head?.querySelectorAll("link[rel='stylesheet']").length).to.equal(0);
    });
  });
});
