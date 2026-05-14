import {readFileSync, existsSync, readdirSync, statSync} from "node:fs";
import {join, dirname, extname} from "node:path";
import {fileURLToPath} from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");

const errors = [];
const warnings = [];

function error(msg) {
  errors.push(msg);
  console.error(`✗ ${msg}`);
}

function warn(msg) {
  warnings.push(msg);
  console.warn(`⚠ ${msg}`);
}

function info(msg) {
  console.log(`ℹ ${msg}`);
}

function success(msg) {
  console.log(`✓ ${msg}`);
}

function jsFileExists(path) {
  return existsSync(path) || existsSync(path.replace(/\.js$/, ".ts"));
}

function parseExportsFromFile(filePath) {
  const content = readFileSync(filePath, "utf-8");
  const exports = [];
  const namedExportRegex = /export\s+(?:const|let|var|function|class)\s+(\w+)/g;
  const exportFromRegex = /export\s*\{([^}]+)\}\s*from/g;
  const exportStarAsRegex = /export\s+\*\s+as\s+(\w+)\s+from/g;

  let match;
  while ((match = namedExportRegex.exec(content)) !== null) {
    exports.push(match[1]);
  }

  while ((match = exportFromRegex.exec(content)) !== null) {
    const names = match[1].split(",").map((n) => n.trim().split(/\s+as\s+/)[0]);
    exports.push(...names);
  }

  while ((match = exportStarAsRegex.exec(content)) !== null) {
    exports.push(match[1]);
  }

  return [...new Set(exports)];
}

function parseImplicitFileMethods() {
  const content = readFileSync(join(root, "src", "libraries.ts"), "utf-8");
  const methods = [];
  const regex = /if\s*\(set\.has\("([^"]+)"\)\)/g;
  let match;
  const startIndex = content.indexOf("export function getImplicitFileImports");
  const endIndex = content.indexOf("export function getImplicitInputImports");
  const targetContent = content.slice(startIndex, endIndex);
  while ((match = regex.exec(targetContent)) !== null) {
    methods.push(match[1]);
  }
  return methods;
}

function parseImplicitInputNames() {
  const content = readFileSync(join(root, "src", "libraries.ts"), "utf-8");
  const names = [];
  const regex = /if\s*\(set\.has\("([^"]+)"\)\)/g;
  let match;
  const startIndex = content.indexOf("export function getImplicitInputImports");
  const endIndex = content.indexOf("export function getImplicitStylesheets");
  const targetContent = content.slice(startIndex, endIndex);
  while ((match = regex.exec(targetContent)) !== null) {
    names.push(match[1]);
  }
  return names;
}

function parseFileMethodImports() {
  const content = readFileSync(join(root, "src", "libraries.ts"), "utf-8");
  const startIndex = content.indexOf("export function getImplicitFileImports");
  const endIndex = content.indexOf("export function getImplicitInputImports");
  const targetContent = content.slice(startIndex, endIndex);

  const stdlibMatches = targetContent.match(/observablehq:stdlib\/([a-zA-Z0-9_-]+)/g) || [];
  const stdlibNames = stdlibMatches.map((m) => m.replace("observablehq:stdlib/", ""));

  return [...new Set(stdlibNames)];
}

function parseAllImplicitStdlibImports() {
  const content = readFileSync(join(root, "src", "libraries.ts"), "utf-8");
  const stdlibMatches = content.match(/observablehq:stdlib\/([a-zA-Z0-9_-]+(?:\.[a-zA-Z0-9]+)?)/g) || [];
  const stdlibNames = stdlibMatches.map((m) => m.replace("observablehq:stdlib/", ""));
  return [...new Set(stdlibNames)];
}

function getActualStdlibFiles() {
  const stdlibDir = join(root, "src", "client", "stdlib");
  const files = readdirSync(stdlibDir).filter((f) => {
    const stat = statSync(join(stdlibDir, f));
    if (stat.isDirectory()) return false;
    const ext = extname(f);
    return ext === ".js" || ext === ".ts" || ext === ".css";
  });
  return files;
}

function getExampleDocs() {
  const docsDir = join(root, "docs", "lib");
  if (!existsSync(docsDir)) return [];
  return readdirSync(docsDir)
    .filter((f) => f.endsWith(".md"))
    .map((f) => f.replace(/\.md$/, ""));
}

function getBuiltStdlibFiles() {
  const distDir = join(root, "dist", "client", "stdlib");
  if (!existsSync(distDir)) return [];
  return readdirSync(distDir).filter((f) => {
    const stat = statSync(join(distDir, f));
    if (stat.isDirectory()) return false;
    return true;
  });
}

function stripExt(name) {
  return name.replace(/\.(js|ts|css)$/, "");
}

console.log("=".repeat(70));
console.log("Stdlib Pre-Publish Check");
console.log("=".repeat(70));
console.log();

info("1. Checking stdlib main export (src/client/stdlib.js)");
const stdlibExports = parseExportsFromFile(join(root, "src", "client", "stdlib.js"));
const expectedStdlibExports = [
  "AbstractFile",
  "FileAttachment",
  "registerFile",
  "Generators",
  "Mutable",
  "resize"
];
for (const expected of expectedStdlibExports) {
  if (stdlibExports.includes(expected)) {
    success(`   Export '${expected}' found`);
  } else {
    error(`   Export '${expected}' missing from stdlib.js`);
  }
}

const stdlibExtras = stdlibExports.filter((e) => !expectedStdlibExports.includes(e));
if (stdlibExtras.length > 0) {
  warn(`   Extra exports in stdlib.js: ${stdlibExtras.join(", ")}`);
}
console.log();

const sampleDatasetNames = [
  "aapl",
  "alphabet",
  "cars",
  "citywages",
  "diamonds",
  "flare",
  "industries",
  "miserables",
  "olympians",
  "penguins",
  "pizza",
  "weather"
];

info("2. Checking recommended libraries (src/client/stdlib/recommendedLibraries.js)");
const recommendedLibs = parseExportsFromFile(
  join(root, "src", "client", "stdlib", "recommendedLibraries.js")
);
const implicitInputs = parseImplicitInputNames();
const nonSampleImplicitInputs = implicitInputs.filter((i) => !sampleDatasetNames.includes(i));

for (const input of nonSampleImplicitInputs) {
  if (input === "React" || input === "ReactDOM") continue;
  if (recommendedLibs.includes(input)) {
    success(`   Input '${input}' has recommended library export`);
  } else {
    error(`   Input '${input}' referenced in getImplicitInputImports but missing from recommendedLibraries.js`);
  }
}

const recommendedLibsExtras = recommendedLibs.filter(
  (l) => !implicitInputs.includes(l) && !["React", "ReactDOM"].includes(l)
);
if (recommendedLibsExtras.length > 0) {
  warn(`   Extra exports in recommendedLibraries.js: ${recommendedLibsExtras.join(", ")}`);
}
console.log();

info("3. Checking sample datasets (src/client/stdlib/sampleDatasets.js)");
const sampleDatasetsExports = parseExportsFromFile(
  join(root, "src", "client", "stdlib", "sampleDatasets.js")
);

for (const ds of sampleDatasetNames) {
  if (sampleDatasetsExports.includes(ds)) {
    success(`   Sample dataset '${ds}' exported`);
  } else {
    error(`   Sample dataset '${ds}' missing from sampleDatasets.js`);
  }
  if (implicitInputs.includes(ds)) {
    success(`   Sample dataset '${ds}' in implicit input imports`);
  } else {
    error(`   Sample dataset '${ds}' exported but not in getImplicitInputImports`);
  }
}
console.log();

info("4. Checking generators (src/client/stdlib/generators/index.ts)");
const generatorsExports = parseExportsFromFile(
  join(root, "src", "client", "stdlib", "generators", "index.ts")
);
const expectedGenerators = ["dark", "input", "now", "observe", "queue", "width"];
for (const gen of expectedGenerators) {
  if (generatorsExports.includes(gen)) {
    success(`   Generator '${gen}' found`);
  } else {
    error(`   Generator '${gen}' missing from generators/index.ts`);
  }
}
console.log();

info("5. Checking file attachment methods vs. implicit stdlib imports");
const fileMethods = parseImplicitFileMethods();
const fileMethodStdlibImports = parseFileMethodImports();

const stdlibFileMethods = ["xlsx", "zip"];
for (const method of stdlibFileMethods) {
  const expectedStdlib = method;
  if (fileMethods.includes(method)) {
    success(`   File method '${method}' defined in getImplicitFileImports`);
  } else {
    warn(`   File method '${method}' not found in getImplicitFileImports`);
  }
  if (fileMethodStdlibImports.includes(expectedStdlib)) {
    success(`   Stdlib 'observablehq:stdlib/${expectedStdlib}' referenced for file method '${method}'`);
  } else {
    error(`   File method '${method}' needs stdlib import but not found in getImplicitFileImports`);
  }
}
console.log();

info("6. Checking all stdlib files exist on disk");
const actualFiles = getActualStdlibFiles();
const actualFileNames = actualFiles.map(stripExt);
const allImplicitStdlib = parseAllImplicitStdlibImports();

const requiredStdlibBaseNames = new Set([
  "fileAttachment",
  "mutable",
  "resize",
  "inputs",
  "table",
  "fieldAnalyzer",
  "fieldAnalysisPanel",
  "recommendedLibraries",
  "sampleDatasets",
  ...allImplicitStdlib.map(stripExt)
]);

for (const baseName of requiredStdlibBaseNames) {
  if (actualFileNames.includes(baseName)) {
    success(`   Module '${baseName}' exists`);
  } else {
    error(`   Module '${baseName}' referenced but file not found in stdlib/`);
  }
}

if (actualFiles.includes("inputs.css")) {
  success(`   Stylesheet 'inputs.css' exists`);
} else {
  error(`   Stylesheet 'inputs.css' referenced but file not found`);
}
console.log();

info("7. Checking example documentation pages (docs/lib/)");
const exampleDocs = getExampleDocs();
const docsWithStdlib = ["dot", "duckdb", "mermaid", "sqlite", "tex", "xlsx", "zip", "vega-lite"];

for (const doc of docsWithStdlib) {
  if (exampleDocs.includes(doc)) {
    success(`   Example doc '${doc}.md' exists`);
  } else {
    warn(`   Example doc '${doc}.md' not found in docs/lib/`);
  }
}
console.log();

info("8. Checking build artifacts (dist/client/stdlib/)");
const builtFiles = getBuiltStdlibFiles();
const builtFileNames = builtFiles.map(stripExt);
const requiredBuiltBaseNames = [
  "fileAttachment",
  "generators",
  "inputs",
  "mutable",
  "recommendedLibraries",
  "resize",
  "sampleDatasets",
  "table"
];

if (builtFiles.length === 0) {
  warn("   Build artifacts not found - run 'yarn build' first for full check");
} else {
  for (const baseName of requiredBuiltBaseNames) {
    const isDir = baseName === "generators";
    const builtPath = isDir
      ? join(root, "dist", "client", "stdlib", baseName)
      : join(root, "dist", "client", "stdlib", `${baseName}.js`);
    if (existsSync(builtPath)) {
      success(`   Built ${isDir ? "directory" : "file"} '${baseName}' exists`);
    } else {
      error(`   Built ${isDir ? "directory" : "file"} '${baseName}' missing from dist/`);
    }
  }

  const stdlibModulesToCheck = allImplicitStdlib.map(stripExt).filter((m) => m !== "inputs");
  const additionalModules = ["fieldAnalyzer", "fieldAnalysisPanel"];
  const allModules = [...stdlibModulesToCheck, ...additionalModules];

  for (const mod of allModules) {
    if (builtFileNames.includes(mod)) {
      success(`   Built module '${mod}' exists`);
    } else {
      error(`   Built module '${mod}' missing from dist/`);
    }
  }

  if (builtFiles.includes("inputs.css")) {
    success(`   Built stylesheet 'inputs.css' exists`);
  } else {
    error(`   Built stylesheet 'inputs.css' missing from dist/`);
  }
}

console.log();
console.log("=".repeat(70));

if (errors.length > 0) {
  console.log();
  error(`FAILED: ${errors.length} error(s) found`);
  console.log();
  errors.forEach((e, i) => console.log(`  ${i + 1}. ${e}`));
  process.exit(1);
} else {
  success("SUCCESS: All critical checks passed");
  if (warnings.length > 0) {
    warn(`Note: ${warnings.length} warning(s)`);
    warnings.forEach((w, i) => console.log(`  ${i + 1}. ${w}`));
  }
  console.log();
}
