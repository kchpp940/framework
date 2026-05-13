import {expect} from "chai";
import {JSDOM} from "jsdom";

interface ExtendedComment extends Comment {
  _nodes: Node[];
}

describe("previewSocket", () => {
  let dom: JSDOM;
  let document: Document;
  let originalWebSocket: any;

  function createExtendedComment(text: string): ExtendedComment {
    const comment = document.createComment(text) as ExtendedComment;
    comment._nodes = [];
    return comment;
  }

  beforeEach(() => {
    dom = new JSDOM("<!DOCTYPE html><html><head></head><body></body></html>");
    (global as any).document = dom.window.document;
    (global as any).location = new URL("http://localhost:3000/test");
    document = dom.window.document;

    class MockWebSocket {
      onopen: ((event: Event) => void) | null = null;
      onmessage: ((event: MessageEvent) => void) | null = null;
      onclose: (() => void) | null = null;
      messages: any[] = [];

      constructor(url: string) {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const _ = url;
      }

      send(message: string) {
        this.messages.push(JSON.parse(message));
      }

      triggerOpen() {
        if (this.onopen) {
          this.onopen(new Event("open"));
        }
      }

      triggerMessage(data: any) {
        if (this.onmessage) {
          this.onmessage({
            data: JSON.stringify(data)
          } as MessageEvent);
        }
      }

      triggerClose() {
        if (this.onclose) {
          this.onclose();
        }
      }
    }

    originalWebSocket = (global as any).WebSocket;
    (global as any).WebSocket = MockWebSocket;
  });

  afterEach(() => {
    delete (global as any).document;
    delete (global as any).location;
    (global as any).WebSocket = originalWebSocket;
  });

  describe("replaceRoot", () => {
    it("should replace added root with removed root", async () => {
      const {replaceRoot} = await import("../../src/client/previewSocket.js");

      const parent = document.createElement("div");
      const added = createExtendedComment(":00000000:");
      const removed = createExtendedComment(":11111111:");

      parent.appendChild(added);
      document.body.appendChild(parent);

      replaceRoot(added, removed, () => null);

      expect(parent.contains(added)).to.be.false;
      expect(parent.contains(removed)).to.be.true;
    });

    it("should remove loading element if present", async () => {
      const {replaceRoot} = await import("../../src/client/previewSocket.js");

      const parent = document.createElement("div");
      const loading = document.createElement("observablehq-loading");
      const added = createExtendedComment(":00000000:");
      const removed = createExtendedComment(":11111111:");

      parent.appendChild(loading);
      parent.appendChild(added);
      document.body.appendChild(parent);

      const findLoadingMock = () => loading;

      replaceRoot(added, removed, findLoadingMock);

      expect(parent.contains(loading)).to.be.false;
    });

    it("should restore nodes from removed root", async () => {
      const {replaceRoot} = await import("../../src/client/previewSocket.js");

      const parent = document.createElement("div");
      const added = createExtendedComment(":00000000:");
      const removed = createExtendedComment(":11111111:");

      const node1 = document.createElement("span");
      const node2 = document.createTextNode("text");
      removed._nodes = [node1, node2];

      parent.appendChild(added);
      document.body.appendChild(parent);

      replaceRoot(added, removed, () => null);

      expect(parent.contains(node1)).to.be.true;
      expect(parent.contains(node2)).to.be.true;
    });
  });

  describe("createPreviewUpdateHandlers", () => {
    it("should create handlers object with required methods", async () => {
      const {createPreviewUpdateHandlers} = await import("../../src/client/previewSocket.js");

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

      const mockDisplayHandlers = {
        clear: () => {},
        reset: () => {},
        reject: () => {},
        setupDisplayHandlers: () => {},
        displayNode: () => {},
        displayInline: () => {},
        displayBlock: () => {},
        displayJsx: () => {},
        isNode: () => false,
        getExpanded: () => [],
        getNodePath: () => [],
        getChildIndex: () => 0
      };

      const mockStyleInjector = {
        applyStylesheetChanges: () => []
      };

      const mockInteractionEnhancer = {
        enableCopyButtons: () => {}
      };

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
  });

  describe("createPreviewSocket", () => {
    it("should create socket and send hello message on open", async () => {
      const {createPreviewSocket} = await import("../../src/client/previewSocket.js");

      const mockHash = "testhash123";
      let onOpenCalled = false;

      const result = createPreviewSocket({
        hash: mockHash,
        onOpen: () => {
          onOpenCalled = true;
        }
      });

      result.socket.triggerOpen();

      expect(onOpenCalled).to.be.true;
      expect(result.socket.messages.length).to.be.greaterThan(0);

      const helloMessage = result.socket.messages.find((m: any) => m.type === "hello");
      expect(helloMessage).to.not.be.undefined;
      expect(helloMessage.path).to.equal("/test");
      expect(helloMessage.hash).to.equal(mockHash);
    });

    it("should handle welcome message and reset reopen delay", async () => {
      const {createPreviewSocket} = await import("../../src/client/previewSocket.js");

      let welcomeReceived = false;

      const result = createPreviewSocket({
        hash: "testhash",
        onWelcome: () => {
          welcomeReceived = true;
        }
      });

      result.socket.triggerOpen();
      result.socket.triggerMessage({type: "welcome"});

      expect(welcomeReceived).to.be.true;
    });

    it("should call onUpdate when update message is received", async () => {
      const {createPreviewSocket} = await import("../../src/client/previewSocket.js");

      let updateReceived = false;
      let receivedMessage: any = null;

      const result = createPreviewSocket({
        hash: "previoushash",
        onUpdate: (message: any) => {
          updateReceived = true;
          receivedMessage = message;
        }
      });

      result.socket.triggerOpen();
      result.socket.triggerMessage({
        type: "update",
        hash: {
          previous: "previoushash",
          current: "newhash"
        },
        html: [],
        code: {removed: [], added: []},
        files: {removed: [], added: []},
        tables: {removed: [], added: []},
        stylesheets: {removed: [], added: []}
      });

      expect(updateReceived).to.be.true;
      expect(receivedMessage.type).to.equal("update");
      expect(result.getHash()).to.equal("newhash");
    });

    it("should reload page if hash mismatch", async () => {
      const {createPreviewSocket} = await import("../../src/client/previewSocket.js");

      const originalReload = dom.window.location.reload;
      let reloadCalled = false;
      (global as any).location.reload = () => {
        reloadCalled = true;
      };

      const result = createPreviewSocket({
        hash: "differenthash",
        onUpdate: () => {
          throw new Error("Should not be called");
        }
      });

      result.socket.triggerOpen();
      result.socket.triggerMessage({
        type: "update",
        hash: {
          previous: "previoushash",
          current: "newhash"
        },
        html: [],
        code: {removed: [], added: []},
        files: {removed: [], added: []},
        tables: {removed: [], added: []},
        stylesheets: {removed: [], added: []}
      });

      expect(reloadCalled).to.be.true;

      (global as any).location.reload = originalReload;
    });

    it("should get and set hash", async () => {
      const {createPreviewSocket} = await import("../../src/client/previewSocket.js");

      const result = createPreviewSocket({
        hash: "initialhash"
      });

      expect(result.getHash()).to.equal("initialhash");

      result.setHash("newhash");
      expect(result.getHash()).to.equal("newhash");
    });
  });
});
