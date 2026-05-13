let minReopenDelay = 1000;
let maxReopenDelay = 30000;
let reopenDelay = minReopenDelay;
let reopenDecay = 1.5;

export function createPreviewSocket(options) {
  const {
    hash,
    compile,
    onUpdate,
    onWelcome,
    onReload,
    onOpen,
    onClose
  } = options;
  
  let opened = false;
  let currentHash = hash;
  let currentCompile = compile;
  
  const socket = new WebSocket(
    Object.assign(new URL("/_observablehq", location.href), {
      protocol: location.protocol === "https:" ? "wss" : "ws"
    })
  );
  
  socket.onopen = () => {
    console.info("socket open");
    opened = true;
    send({type: "hello", path: location.pathname, hash: currentHash});
    if (onOpen) onOpen(socket);
  };
  
  socket.onmessage = async (event) => {
    const message = JSON.parse(event.data);
    console.info("↓", message);
    switch (message.type) {
      case "welcome": {
        reopenDelay = minReopenDelay;
        if (onWelcome) onWelcome(message, socket);
        break;
      }
      case "reload": {
        if (onReload) onReload(message, socket);
        else location.reload();
        break;
      }
      case "update": {
        if (message.hash.previous !== currentHash) {
          console.log("contents out of sync");
          location.reload();
          break;
        }
        currentHash = message.hash.current;
        if (onUpdate) {
          await onUpdate(message, socket);
        }
        break;
      }
    }
  };
  
  socket.onclose = () => {
    if (opened) console.info("socket close");
    reopenDelay = Math.min(maxReopenDelay, reopenDelay * reopenDecay);
    setTimeout(() => {
      createPreviewSocket({
        hash: currentHash,
        compile: currentCompile,
        onUpdate,
        onWelcome,
        onReload,
        onOpen,
        onClose
      });
    }, reopenDelay);
    if (onClose) onClose(socket);
  };
  
  function send(message) {
    console.info("↑", message);
    socket.send(JSON.stringify(message));
  }
  
  return {
    socket,
    send,
    getHash: () => currentHash,
    setHash: (newHash) => { currentHash = newHash; }
  };
}

export function createPreviewUpdateHandlers(options) {
  const {
    moduleLoader,
    displayHandlers,
    styleInjector,
    interactionEnhancer,
    compile
  } = options;
  
  const {
    findRoots,
    findLoading,
    registerRoot
  } = moduleLoader;
  
  const {
    applyStylesheetChanges
  } = styleInjector;
  
  const {
    enableCopyButtons
  } = interactionEnhancer;
  
  return {
    async handleUpdate(message) {
      const root = document.querySelector("main");
      let offset = 0;
      const addedCells = new Map();
      const removedCells = new Map();
      
      for (const {type, oldPos, items} of message.html) {
        switch (type) {
          case "add": {
            for (const item of items) {
              const pos = oldPos + offset;
              if (pos < root.childNodes.length) {
                const child = root.childNodes[pos];
                if (item.type === 1) {
                  if (child.nodeType === 1) {
                    child.insertAdjacentHTML("beforebegin", item.value);
                  } else {
                    root.insertAdjacentHTML("beforeend", item.value);
                    root.insertBefore(root.lastChild, child);
                  }
                } else if (item.type === 3) {
                  root.insertBefore(document.createTextNode(item.value), child);
                } else if (item.type === 8) {
                  root.insertBefore(document.createComment(item.value), child);
                }
              } else {
                if (item.type === 1) {
                  root.insertAdjacentHTML("beforeend", item.value);
                } else if (item.type === 3) {
                  root.appendChild(document.createTextNode(item.value));
                } else if (item.type === 8) {
                  root.appendChild(document.createComment(item.value));
                }
              }
              indexCells(addedCells, root.childNodes[pos]);
              ++offset;
            }
            break;
          }
          case "remove": {
            let removes = 0;
            for (let i = 0; i < items.length; ++i) {
              const pos = oldPos + offset;
              if (pos < root.childNodes.length) {
                const child = root.childNodes[pos];
                indexCells(removedCells, child);
                child.remove();
                ++removes;
              } else {
                console.error(`remove out of range: ${pos} ≮ ${root.childNodes.length}`);
              }
            }
            offset -= removes;
            break;
          }
        }
      }
      
      const {
        undefineCell
      } = moduleLoader;
      
      for (const id of message.code.removed) {
        undefineCell(id, displayHandlers);
      }
      
      for (const [id, removed] of removedCells) {
        if (!addedCells.has(id)) {
          registerRoot(id, null);
        } else {
          replaceRoot(addedCells.get(id), removed, findLoading);
        }
      }
      
      for (const [id, root] of addedCells) {
        if (!removedCells.has(id)) {
          registerRoot(id, root);
        }
      }
      
      for (const body of message.code.added) {
        compile(body);
      }
      
      await this.handleFileChanges(message.files);
      await this.handleTableChanges(message.tables);
      
      applyStylesheetChanges(message.stylesheets.added, message.stylesheets.removed);
      
      enableCopyButtons();
    },
    
    async handleFileChanges(files) {
      const {registerFile} = await import("observablehq:stdlib");
      
      for (const name of files.removed) {
        registerFile(name, null);
      }
      
      for (const file of files.added) {
        registerFile(file.name, file);
      }
    },
    
    async handleTableChanges(tables) {
      if (!tables.removed.length && !tables.added.length) return;
      
      const {registerTable} = await import("npm:@observablehq/duckdb");
      
      const {FileAttachment} = await import("observablehq:stdlib");
      
      for (const name of tables.removed) {
        registerTable(name, null);
      }
      
      for (const table of tables.added) {
        registerTable(table.name, !/^(\w+:|#)/.test(table.path) ? FileAttachment(table.path) : table.path);
      }
      
      const {runtime, main} = moduleLoader;
      
      const sql = main._resolve("sql");
      runtime._updates.add(sql);
      runtime._compute();
      
      const vg = runtime._builtin._resolve("vg");
      vg.define("vg", [], vg._definition);
    }
  };
  
  function indexCells(map, node) {
    for (const [id, root] of findRoots(node)) {
      map.set(id, root);
    }
  }
}

export function replaceRoot(added, removed, findLoading) {
  const loading = findLoading ? findLoading(added) : null;
  if (loading) loading.remove();
  added.replaceWith(removed);
  for (const n of removed._nodes) {
    removed.parentNode.insertBefore(n, removed);
  }
}
