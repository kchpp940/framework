import { createDisplayHandlers } from "./displayHandlers.js";
import * as interactionEnhancer from "./interactionEnhancer.js";
import { main, runtime } from "./main.js";
import * as moduleLoader from "./moduleLoader.js";
import {
  createPreviewSocket,
  createPreviewUpdateHandlers,
  replaceRoot
} from "./previewSocket.js";
import * as styleInjector from "./styleInjector.js";

export * from "./index.js";

const displayHandlers = createDisplayHandlers();

export function open({hash, eval: compile} = {}) {
  const updateHandlers = createPreviewUpdateHandlers({
    moduleLoader: {
      ...moduleLoader,
      runtime,
      main
    },
    displayHandlers,
    styleInjector,
    interactionEnhancer,
    compile
  });

  createPreviewSocket({
    hash,
    compile,
    onUpdate: (message) => updateHandlers.handleUpdate(message)
  });
}

export { replaceRoot };
