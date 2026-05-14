#!/usr/bin/env node

import { readdirSync, readFileSync, existsSync, statSync, lstatSync } from "node:fs";
import { join, dirname, extname, basename, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { Parser } from "acorn";

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = join(__dirname, "..");

const CONFIG_KEYS = [
  "root",
  "output",
  "base",
  "title",
  "sidebar",
  "pages",
  "pager",
  "dynamicPaths",
  "head",
  "header",
  "footer",
  "toc",
  "style",
  "globalStylesheets",
  "theme",
  "search",
  "markdownIt",
  "typographer",
  "quotes",
  "linkify",
  "interpreters",
  "home",
  "preserveIndex",
  "preserveExtension",
  "duckdb",
  "deploy",
  "scripts",
  "cleanUrls"
];

const FILE_ATTACHMENT_METHODS = [
  "blob",
  "arrayBuffer",
  "text",
  "json",
  "stream",
  "csv",
  "tsv",
  "dsv",
  "image",
  "url",
  "arrow",
  "parquet",
  "arquero",
  "xlsx",
  "zip",
  "sqlite",
  "href",
  "xml",
  "html"
];

const GENERATORS_METHODS = [
  "filter",
  "map",
  "observe",
  "input",
  "queue",
  "valueAt",
  "now",
  "disposable",
  "defined",
  "dark",
  "width"
];

const RESIZE_METHODS = [
  "width",
  "node"
];

const IMPLICIT_LIBRARIES = [
  "d3", "Inputs", "Plot", "htl", "html", "svg", "L", "mapboxgl",
  "mermaid", "tex", "duckdb", "DuckDBClient", "sql", "SQLite",
  "SQLiteDatabaseClient", "Arrow", "aq", "echarts", "_", "topojson",
  "resize", "FileAttachment", "Generators", "Mutable", "dot", "vl", "vg"
];

const VALID_IMPORT_PROTOCOLS = [
  "npm:",
  "jsr:",
  "node_modules",
  "observablehq:",
  "node:",
  "http://",
  "https://",
  "./",
  "../",
  "/"
];

const INTENTIONALLY_INVALID_FILES = new Set([
  "illegal-import.js",
  "static-import-noent.js",
  "dynamic-import-noent.js",
  "fetch-parent-dir.md",
  "static-all-import.js"
]);

const SKIP_DIRECTORIES = new Set([
  ".observablehq",
  "node_modules",
  "dist",
  ".git"
]);

function isDocumentationFile(filePath, rootDir) {
  const docsDir = join(rootDir, "docs");
  return filePath.startsWith(docsDir);
}

function isIntentionallyInvalid(filePath) {
  const fileName = basename(filePath);
  return INTENTIONALLY_INVALID_FILES.has(fileName);
}

function walkDirectory(dir, baseDir = dir) {
  const results = [];
  const items = readdirSync(dir);
  
  for (const item of items) {
    if (SKIP_DIRECTORIES.has(item)) {
      continue;
    }
    
    const fullPath = join(dir, item);
    try {
      const stat = lstatSync(fullPath);
      
      if (stat.isSymbolicLink()) {
        continue;
      }
      
      if (stat.isDirectory()) {
        results.push(...walkDirectory(fullPath, baseDir));
      } else if (stat.isFile()) {
        results.push(relative(baseDir, fullPath));
      }
    } catch (e) {
      console.warn(`  Skipping problematic path: ${fullPath}`);
    }
  }
  
  return results;
}

function extractImports(code) {
  const imports = [];
  try {
    const ast = Parser.parse(code, {
      ecmaVersion: 2024,
      sourceType: "module",
      locations: true
    });
    
    for (const node of ast.body) {
      if (node.type === "ImportDeclaration") {
        imports.push({
          type: "static",
          specifier: node.source.value,
          line: node.loc.start.line
        });
      } else if (node.type === "ExpressionStatement" && 
                 node.expression.type === "CallExpression" &&
                 node.expression.callee.type === "Import") {
        if (node.expression.arguments[0]?.type === "Literal") {
          imports.push({
            type: "dynamic",
            specifier: node.expression.arguments[0].value,
            line: node.expression.loc.start.line
          });
        }
      } else if (node.type === "VariableDeclaration") {
        for (const decl of node.declarations) {
          if (decl.init?.type === "CallExpression" &&
              decl.init.callee?.type === "Import" &&
              decl.init.arguments[0]?.type === "Literal") {
            imports.push({
              type: "dynamic",
              specifier: decl.init.arguments[0].value,
              line: decl.init.loc.start.line
            });
          }
        }
      }
    }
  } catch (e) {
    console.warn(`  Warning: Could not parse JavaScript: ${e.message}`);
  }
  return imports;
}

function validateImport(specifier, filePath, isDocumentation = false) {
  const errors = [];
  
  if (!specifier) return errors;
  
  if (specifier.startsWith("./") || specifier.startsWith("../")) {
    if (isDocumentation) {
      return errors;
    }
    
    const baseDir = dirname(filePath);
    const resolvedPath = join(baseDir, specifier);
    
    const possibleExtensions = ["", ".js", ".ts", ".jsx", ".tsx", ".md"];
    let found = false;
    
    for (const ext of possibleExtensions) {
      const candidatePath = resolvedPath + ext;
      if (existsSync(candidatePath)) {
        if (statSync(candidatePath).isFile()) {
          found = true;
          break;
        }
      }
      
      const candidateDir = resolvedPath;
      if (existsSync(candidateDir) && statSync(candidateDir).isDirectory()) {
        for (const ext2 of [".js", ".ts", ".jsx", ".tsx", ".md"]) {
          if (existsSync(join(candidateDir, "index" + ext2))) {
            found = true;
            break;
          }
        }
      }
      
      if (found) break;
    }
    
    if (!found && specifier.endsWith(".js")) {
      const tsPath = resolvedPath.replace(/\.js$/, ".ts");
      const tsxPath = resolvedPath.replace(/\.js$/, ".tsx");
      
      if ((existsSync(tsPath) && statSync(tsPath).isFile()) ||
          (existsSync(tsxPath) && statSync(tsxPath).isFile())) {
        found = true;
      }
    }
    
    if (!found) {
      errors.push(`  Invalid local import: ${specifier} (file not found)`);
    }
  }
  
  return errors;
}

function validateGenerators(code, filePath) {
  const errors = [];
  const methodPattern = /Generators\s*\.\s*(\w+)/g;
  let match;
  
  while ((match = methodPattern.exec(code))) {
    const method = match[1];
    if (!GENERATORS_METHODS.includes(method)) {
      errors.push(`  Unknown Generators method: ${method}`);
    }
  }
  
  return errors;
}

function validateResize(code, filePath) {
  const errors = [];
  const methodPattern = /resize\s*\.\s*(\w+)/g;
  let match;
  
  while ((match = methodPattern.exec(code))) {
    const method = match[1];
    if (!RESIZE_METHODS.includes(method)) {
      errors.push(`  Unknown resize method: ${method}`);
    }
  }
  
  return errors;
}

function validateMutable(code, filePath) {
  const errors = [];
  const methodPattern = /Mutable\s*\(\s*["']([^"']+)["']\s*\)/g;
  let match;
  
  while ((match = methodPattern.exec(code))) {
    const name = match[1];
    if (!/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(name)) {
      errors.push(`  Invalid Mutable variable name: ${name}`);
    }
  }
  
  return errors;
}

function validateFileAttachment(code, filePath) {
  const errors = [];
  const methodPattern = /FileAttachment\s*\(\s*["']([^"']+)["']\s*\)\s*\.(\w+)/g;
  let match;
  
  while ((match = methodPattern.exec(code))) {
    const fileName = match[1];
    const method = match[2];
    if (!FILE_ATTACHMENT_METHODS.includes(method)) {
      errors.push(`  Unknown FileAttachment method: ${method}`);
    }
  }
  
  return errors;
}

function extractConfigKeys(code) {
  const keys = [];
  try {
    const ast = Parser.parse(code, {
      ecmaVersion: 2024,
      sourceType: "module",
      locations: true
    });
    
    for (const node of ast.body) {
      if (node.type === "ExportDefaultDeclaration" &&
          node.declaration.type === "ObjectExpression") {
        for (const prop of node.declaration.properties) {
          if (prop.key.type === "Identifier" || prop.key.type === "Literal") {
            keys.push(prop.key.type === "Identifier" ? prop.key.name : prop.key.value);
          }
        }
      }
    }
  } catch (e) {
    console.warn(`  Warning: Could not parse config: ${e.message}`);
  }
  return keys;
}

function validateConfig(keys, filePath) {
  const errors = [];
  
  for (const key of keys) {
    if (!CONFIG_KEYS.includes(key)) {
      errors.push(`  Unknown config option: ${key}`);
    }
  }
  
  return errors;
}

function extractCodeBlocks(content, filePath) {
  const codeBlocks = [];
  const blockPattern = /```(js|javascript|ts|typescript|jsx|tsx)\s*([^\n]*)\n([\s\S]*?)```/g;
  let match;
  
  while ((match = blockPattern.exec(content))) {
    const lang = match[1];
    const options = match[2].trim();
    const code = match[3];
    
    if (!options.includes("run=false")) {
      codeBlocks.push({
        lang,
        code,
        line: content.substr(0, match.index).split("\n").length
      });
    }
  }
  
  return codeBlocks;
}

async function checkDirectory(directory, type) {
  console.log(`\nChecking ${type}: ${directory}`);
  
  if (!existsSync(directory)) {
    console.log(`  Directory not found: ${directory}`);
    return;
  }
  
  const files = walkDirectory(directory);
  let totalErrors = 0;
  let totalWarnings = 0;
  
  for (const file of files) {
    const fullPath = join(directory, file);
    
    if (!statSync(fullPath).isFile()) continue;
    
    const ext = extname(file);
    
    if (ext === ".md" || ext === ".js" || ext === ".ts" || ext === ".jsx" || ext === ".tsx") {
      const content = readFileSync(fullPath, "utf-8");
      let fileErrors = [];
      
      if (ext === ".md") {
        if (isIntentionallyInvalid(fullPath)) {
          continue;
        }
        
        const codeBlocks = extractCodeBlocks(content, fullPath);
        const isDoc = isDocumentationFile(fullPath, rootDir);
        
        for (const block of codeBlocks) {
          const imports = extractImports(block.code);
          for (const imp of imports) {
            const importErrors = validateImport(imp.specifier, fullPath, isDoc);
            for (const error of importErrors) {
              fileErrors.push(`Line ${block.line + imp.line - 1}: ${error}`);
            }
          }
          
          const faErrors = validateFileAttachment(block.code, fullPath);
          for (const error of faErrors) {
            fileErrors.push(`Line ${block.line}: ${error}`);
          }
          
          const genErrors = validateGenerators(block.code, fullPath);
          for (const error of genErrors) {
            fileErrors.push(`Line ${block.line}: ${error}`);
          }
          
          const resizeErrors = validateResize(block.code, fullPath);
          for (const error of resizeErrors) {
            fileErrors.push(`Line ${block.line}: ${error}`);
          }
          
          const mutableErrors = validateMutable(block.code, fullPath);
          for (const error of mutableErrors) {
            fileErrors.push(`Line ${block.line}: ${error}`);
          }
        }
      } else if (file.includes("observablehq.config")) {
        const configKeys = extractConfigKeys(content);
        const configErrors = validateConfig(configKeys, fullPath);
        for (const error of configErrors) {
          fileErrors.push(`  ${error}`);
        }
      } else {
        if (isIntentionallyInvalid(fullPath)) {
          continue;
        }
        
        const imports = extractImports(content);
        for (const imp of imports) {
          const importErrors = validateImport(imp.specifier, fullPath, false);
          for (const error of importErrors) {
            fileErrors.push(`Line ${imp.line}: ${error}`);
          }
        }
        
        const faErrors = validateFileAttachment(content, fullPath);
        for (const error of faErrors) {
          fileErrors.push(`  ${error}`);
        }
        
        const genErrors = validateGenerators(content, fullPath);
        for (const error of genErrors) {
          fileErrors.push(`  ${error}`);
        }
        
        const resizeErrors = validateResize(content, fullPath);
        for (const error of resizeErrors) {
          fileErrors.push(`  ${error}`);
        }
        
        const mutableErrors = validateMutable(content, fullPath);
        for (const error of mutableErrors) {
          fileErrors.push(`  ${error}`);
        }
      }
      
      if (fileErrors.length > 0) {
        console.log(`\n  ${file}:`);
        for (const error of fileErrors) {
          console.log(`    ${error}`);
        }
        totalErrors += fileErrors.length;
      }
    }
  }
  
  if (totalErrors === 0) {
    console.log("  ✓ All checks passed!");
  } else {
    console.log(`\n  Total errors: ${totalErrors}`);
  }
  
  return totalErrors;
}

async function checkExamples() {
  console.log("\nChecking examples...");
  
  const examplesDir = join(rootDir, "examples");
  if (!existsSync(examplesDir)) {
    console.log("  Examples directory not found");
    return 0;
  }
  
  const exampleDirs = readdirSync(examplesDir);
  let totalErrors = 0;
  
  for (const exampleDir of exampleDirs) {
    const fullPath = join(examplesDir, exampleDir);
    if (!statSync(fullPath).isDirectory()) continue;
    
    const packageJsonPath = join(fullPath, "package.json");
    if (existsSync(packageJsonPath)) {
      try {
        const packageJson = JSON.parse(readFileSync(packageJsonPath, "utf-8"));
        console.log(`\n  Example: ${exampleDir}`);
        
        if (packageJson.scripts?.build) {
          console.log(`    ✓ Has build script`);
        } else {
            console.log(`    ⚠ No build script found`);
        }
        
        if (packageJson.dependencies?.["@observablehq/framework"]) {
          console.log(`    ✓ Has framework dependency`);
        } else {
          console.log(`    ⚠ Missing @observablehq/framework dependency`);
        }
        
        const srcDir = join(fullPath, "src");
        if (existsSync(srcDir)) {
          console.log(`    ✓ Has src directory`);
        }
      } catch (e) {
        console.log(`    Error reading package.json: ${e.message}`);
        totalErrors++;
      }
    }
    
    const configPath = join(fullPath, "observablehq.config.js");
    const configPathTs = join(fullPath, "observablehq.config.ts");
    
    if (existsSync(configPath) || existsSync(configPathTs)) {
      console.log(`    ✓ Has config file`);
    }
  }
  
  return totalErrors;
}

async function main() {
  console.log("=" .repeat(60));
  console.log("Observable Framework Documentation & Examples Validation");
  console.log("=" .repeat(60));
  
  let totalErrors = 0;
  
  totalErrors += await checkDirectory(join(rootDir, "docs"), "docs");
  totalErrors += await checkDirectory(join(rootDir, "test", "input"), "test/input");
  
  totalErrors += await checkExamples();
  
  console.log("\n" + "=" .repeat(60));
  if (totalErrors === 0) {
    console.log("✓ All validation checks passed!");
    process.exit(0);
  } else {
    console.log(`✗ Found ${totalErrors} error(s)`);
    process.exit(1);
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
