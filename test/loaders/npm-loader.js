import {resolve as resolvePath} from "path";
import {pathToFileURL} from "url";

const npmPrefix = "npm:";

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith(npmPrefix)) {
    const packageName = specifier.slice(npmPrefix.length);
    try {
      return await nextResolve(packageName, context);
    } catch {
      try {
        const nodeModulesPath = resolvePath(process.cwd(), "node_modules", packageName);
        return {
          url: pathToFileURL(nodeModulesPath).href,
          shortCircuit: true
        };
      } catch {
        return nextResolve(specifier, context);
      }
    }
  }
  return nextResolve(specifier, context);
}
