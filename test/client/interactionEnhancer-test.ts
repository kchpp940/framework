import {expect} from "chai";
import {JSDOM} from "jsdom";

describe("interactionEnhancer", () => {
  let dom: JSDOM;
  let document: Document;
  let enableCopyButtons: () => void;
  let copy: (event: {currentTarget: HTMLElement}) => Promise<void>;

  beforeEach(async () => {
    dom = new JSDOM("<!DOCTYPE html><html><head></head><body></body></html>", {
      runScripts: "dangerously",
      pretendToBeVisual: true
    });
    (global as any).document = dom.window.document;
    (global as any).window = dom.window;
    
    Object.defineProperty(global, 'navigator', {
      value: {
        clipboard: {
          writeText: () => Promise.resolve()
        }
      },
      configurable: true,
      writable: true
    });
    
    document = dom.window.document;

    const module = await import("../../src/client/interactionEnhancer.js");
    enableCopyButtons = module.enableCopyButtons;
    copy = module.copy;
  });

  afterEach(() => {
    delete (global as any).document;
    delete (global as any).window;
    delete (global as any).navigator;
  });

  describe("enableCopyButtons", () => {
    it("should add copy buttons to pre elements", () => {
      const pre = document.createElement("pre");
      pre.textContent = "test code";
      document.body.appendChild(pre);

      enableCopyButtons();

      const container = document.querySelector(".observablehq-pre-container");
      expect(container).to.not.be.null;

      const copyButton = container?.querySelector(".observablehq-pre-copy");
      expect(copyButton).to.not.be.null;
    });

    it("should not add copy buttons to pre elements with data-copy=none", () => {
      const pre1 = document.createElement("pre");
      pre1.setAttribute("data-copy", "none");
      pre1.textContent = "test code 1";
      document.body.appendChild(pre1);

      const pre2 = document.createElement("pre");
      pre2.textContent = "test code 2";
      document.body.appendChild(pre2);

      enableCopyButtons();

      const containers = document.querySelectorAll(".observablehq-pre-container");
      expect(containers.length).to.equal(1);
    });

    it("should not add duplicate copy buttons", () => {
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

    it("should wrap pre elements in a container div", () => {
      const pre = document.createElement("pre");
      pre.textContent = "test code";
      const parent = document.createElement("div");
      parent.appendChild(pre);
      document.body.appendChild(parent);

      enableCopyButtons();

      const container = document.querySelector(".observablehq-pre-container");
      expect(container?.parentNode).to.equal(parent);
      expect(container?.querySelector("pre")).to.equal(pre);
    });

    it("should copy data attributes from pre to container", () => {
      const pre = document.createElement("pre");
      pre.textContent = "test code";
      pre.setAttribute("data-language", "javascript");
      pre.setAttribute("data-test", "value");
      document.body.appendChild(pre);

      enableCopyButtons();

      const container = document.querySelector(".observablehq-pre-container");
      expect(container?.getAttribute("data-language")).to.equal("javascript");
      expect(container?.getAttribute("data-test")).to.equal("value");
    });

    it("should handle multiple pre elements", () => {
      for (let i = 0; i < 3; i++) {
        const pre = document.createElement("pre");
        pre.textContent = `test code ${i}`;
        document.body.appendChild(pre);
      }

      enableCopyButtons();

      const containers = document.querySelectorAll(".observablehq-pre-container");
      expect(containers.length).to.equal(3);

      const copyButtons = document.querySelectorAll(".observablehq-pre-copy");
      expect(copyButtons.length).to.equal(3);
    });

    it("should add click event listener to copy button", async () => {
      const pre = document.createElement("pre");
      pre.textContent = "test code to copy";
      document.body.appendChild(pre);

      let copiedText = "";
      (global as any).navigator.clipboard.writeText = (text: string) => {
        copiedText = text;
        return Promise.resolve();
      };

      enableCopyButtons();

      const copyButton = document.querySelector(".observablehq-pre-copy");
      expect(copyButton).to.not.be.null;

      const clickEvent = new dom.window.MouseEvent("click", {bubbles: true});
      copyButton?.dispatchEvent(clickEvent);

      await Promise.resolve();

      expect(copiedText).to.equal("test code to copy");
    });

    it("should add observablehq-pre-copied class after click", async () => {
      const pre = document.createElement("pre");
      pre.textContent = "test code";
      document.body.appendChild(pre);

      enableCopyButtons();

      const copyButton = document.querySelector(".observablehq-pre-copy") as HTMLElement;
      expect(copyButton).to.not.be.null;

      (copyButton as any).getAnimations = () => [];

      await copy({currentTarget: copyButton});

      expect(copyButton.classList.contains("observablehq-pre-copied")).to.be.true;
    });
  });
});
