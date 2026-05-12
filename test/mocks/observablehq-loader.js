import {fileURLToPath, pathToFileURL} from "node:url";
import {dirname, resolve as pathResolve, extname, sep} from "node:path";
import fs from "node:fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

function findProjectRoot(startDir) {
  let currentDir = startDir;
  while (currentDir !== dirname(currentDir)) {
    const packageJsonPath = pathResolve(currentDir, "package.json");
    try {
      if (fs.existsSync(packageJsonPath)) {
        const pkg = JSON.parse(fs.readFileSync(packageJsonPath, "utf-8"));
        if (pkg.name === "@observablehq/framework") {
          return currentDir;
        }
      }
    } catch {
    }
    currentDir = dirname(currentDir);
  }
  return startDir;
}

const projectRoot = findProjectRoot(__dirname);

const observablehqMappings = (buildDir) => ({
  "observablehq:stdlib": pathResolve(buildDir, "src", "client", "stdlib.js"),
  "observablehq:stdlib/xlsx": pathResolve(buildDir, "src", "client", "stdlib", "xlsx.js"),
});

function isInBuildDir(dir) {
  return dir.includes(`${sep}test${sep}build${sep}`) || dir.endsWith(`${sep}test${sep}build`);
}

function getBuildDir(currentDir) {
  if (isInBuildDir(currentDir)) {
    let dir = currentDir;
    while (dir !== dirname(dir)) {
      if (dir.endsWith(`${sep}test${sep}build`)) {
        return dir;
      }
      const parent = dirname(dir);
      if (parent === dir) break;
      dir = parent;
    }
    return pathResolve(projectRoot, "test", "build");
  }
  return pathResolve(projectRoot, "test", "build");
}

export function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("observablehq:")) {
    const buildDir = getBuildDir(__dirname);
    const mappings = observablehqMappings(buildDir);
    const mappedPath = mappings[specifier];
    if (mappedPath) {
      return {
        shortCircuit: true,
        url: pathToFileURL(mappedPath).href,
      };
    }
    const suffix = specifier.slice("observablehq:".length);
    const candidatePath = pathResolve(buildDir, "src", "client", suffix + (extname(suffix) ? "" : ".js"));
    return {
      shortCircuit: true,
      url: pathToFileURL(candidatePath).href,
    };
  }
  
  if (specifier.startsWith("npm:")) {
    const npmSpecifier = specifier.slice("npm:".length);
    return nextResolve(npmSpecifier, context);
  }
  
  return nextResolve(specifier, context);
}

export function load(url, context, nextLoad) {
  return nextLoad(url, context);
}
