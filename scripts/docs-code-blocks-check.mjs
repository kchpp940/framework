#!/usr/bin/env node

import { readdirSync, readFileSync, existsSync, statSync, lstatSync } from "node:fs";
import { join, dirname, extname, relative } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = join(__dirname, "..");

const DOCUMENTATION_DIRECTORIES = [
  join(rootDir, "docs"),
  join(rootDir, "test", "input")
];

const FILE_ATTACHMENT_METHODS = [
  "blob", "arrayBuffer", "text", "json", "stream",
  "csv", "tsv", "dsv", "image", "url",
  "arrow", "parquet", "arquero", "xlsx", "zip",
  "sqlite", "href", "xml", "html"
];

const GENERATORS_METHODS = [
  "filter", "map", "observe", "input", "queue",
  "valueAt", "now", "disposable", "defined",
  "dark", "width"
];

const RESIZE_METHODS = ["width", "node"];

const VALID_IMPORT_PROTOCOLS = [
  "npm:", "jsr:", "node_modules", "observablehq:",
  "node:", "http://", "https://", "./", "../", "/"
];

const VALID_CODE_LANGUAGES = [
  "js", "javascript", "ts", "typescript", 
  "jsx", "tsx", "html", "css", "yaml",
  "json", "ini", "bash", "sh", "shell",
  "markdown", "md", "diff", "text", "plaintext",
  "sql", "dot", "tex", "mermaid", "py", "python",
  "perl", "r", "rust", "go", "java", "c", "cpp"
];

function walkDirectory(dir, baseDir = dir) {
  const results = [];
  const items = readdirSync(dir);
  
  for (const item of items) {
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

function extractAllCodeBlocks(content, filePath) {
  const codeBlocks = [];
  const blockPattern = /```([\w-]+)?\s*([^\n]*)\n([\s\S]*?)```/g;
  let match;
  
  while ((match = blockPattern.exec(content))) {
    const language = match[1] || "";
    const options = match[2].trim();
    const code = match[3];
    const lineNumber = content.substr(0, match.index).split("\n").length;
    
    codeBlocks.push({
      language,
      options,
      code,
      lineNumber,
      filePath
    });
  }
  
  return codeBlocks;
}

function validateLocalImportPath(importPath, filePath) {
  if (!importPath.startsWith("./") && !importPath.startsWith("../")) {
    return { valid: true };
  }
  
  const baseDir = dirname(filePath);
  const resolvedPath = join(baseDir, importPath);
  
  const possibleExtensions = ["", ".js", ".ts", ".jsx", ".tsx", ".md"];
  let found = false;
  let foundPath = null;
  
  for (const ext of possibleExtensions) {
    const candidatePath = resolvedPath + ext;
    if (existsSync(candidatePath)) {
      if (statSync(candidatePath).isFile()) {
        found = true;
        foundPath = candidatePath;
        break;
      }
    }
    
    if (existsSync(resolvedPath) && statSync(resolvedPath).isDirectory()) {
      for (const ext2 of [".js", ".ts", ".jsx", ".tsx", ".md"]) {
        const indexPath = join(resolvedPath, "index" + ext2);
        if (existsSync(indexPath)) {
          found = true;
          foundPath = indexPath;
          break;
        }
      }
    }
    
    if (found) break;
  }
  
  if (!found && importPath.endsWith(".js")) {
    const tsPath = resolvedPath.replace(/\.js$/, ".ts");
    const tsxPath = resolvedPath.replace(/\.js$/, ".tsx");
    
    if ((existsSync(tsPath) && statSync(tsPath).isFile()) ||
        (existsSync(tsxPath) && statSync(tsxPath).isFile())) {
      found = true;
    }
  }
  
  return { valid: found, foundPath };
}

function validateCodeBlock(block, isDocumentation = false) {
  const issues = [];
  
  if (block.language && !VALID_CODE_LANGUAGES.includes(block.language.toLowerCase())) {
    issues.push({
      type: "warning",
      message: `Unknown or non-standard code language: ${block.language}`,
      line: block.lineNumber
    });
  }
  
  const code = block.code;
  const filePath = block.filePath;
  
  const importPattern = /from\s+["']([^"']+)["']/g;
  let importMatch;
  while ((importMatch = importPattern.exec(code))) {
    const importPath = importMatch[1];
    
    if (!isDocumentation && (importPath.startsWith("./") || importPath.startsWith("../"))) {
      const result = validateLocalImportPath(importPath, filePath);
      if (!result.valid) {
        issues.push({
          type: "error",
          message: `Invalid local import: ${importPath} (file not found)`,
          line: block.lineNumber
        });
      }
    }
  }
  
  const fileAttachmentPattern = /FileAttachment\s*\(\s*["']([^"']+)["']\s*\)\s*\.(\w+)/g;
  let faMatch;
  while ((faMatch = fileAttachmentPattern.exec(code))) {
    const method = faMatch[2];
    if (!FILE_ATTACHMENT_METHODS.includes(method)) {
      issues.push({
        type: "error",
        message: `Unknown FileAttachment method: ${method}`,
        line: block.lineNumber
      });
    }
  }
  
  const generatorsPattern = /Generators\s*\.\s*(\w+)/g;
  let genMatch;
  while ((genMatch = generatorsPattern.exec(code))) {
    const method = genMatch[1];
    if (!GENERATORS_METHODS.includes(method)) {
      issues.push({
        type: "error",
        message: `Unknown Generators method: ${method}`,
        line: block.lineNumber
      });
    }
  }
  
  const resizePattern = /resize\s*\.\s*(\w+)/g;
  let resizeMatch;
  while ((resizeMatch = resizePattern.exec(code))) {
    const method = resizeMatch[1];
    if (!RESIZE_METHODS.includes(method)) {
      issues.push({
        type: "error",
        message: `Unknown resize method: ${method}`,
        line: block.lineNumber
      });
    }
  }
  
  return issues;
}

function processDirectory(directory, isDocumentation = false) {
  if (!existsSync(directory)) {
    console.log(`Directory not found: ${directory}`);
    return { files: 0, blocks: 0, errors: 0, warnings: 0 };
  }
  
  const files = walkDirectory(directory);
  let totalBlocks = 0;
  let totalWarnings = 0;
  let totalErrors = 0;
  let totalFiles = 0;
  
  for (const file of files) {
    const fullPath = join(directory, file);
    
    const ext = extname(file);
    if (ext !== ".md") continue;
    
    totalFiles++;
    const content = readFileSync(fullPath, "utf-8");
    const codeBlocks = extractAllCodeBlocks(content, fullPath);
    
    if (codeBlocks.length === 0) continue;
    
    console.log(`\nFile: ${file}`);
    totalBlocks += codeBlocks.length;
    
    let fileHasIssues = false;
    for (const block of codeBlocks) {
      const issues = validateCodeBlock(block, isDocumentation);
      
      if (issues.length > 0) {
        fileHasIssues = true;
        console.log(`  Code block at line ${block.lineNumber} (${block.language || "no language"}):`);
        
        for (const issue of issues) {
          if (issue.type === "error") {
            console.log(`    ✗ ${issue.message}`);
            totalErrors++;
          } else {
            console.log(`    ⚠ ${issue.message}`);
            totalWarnings++;
          }
        }
      }
    }
    
    if (!fileHasIssues) {
      console.log(`  ✓ All ${codeBlocks.length} code block(s) valid`);
    }
  }
  
  return { files: totalFiles, blocks: totalBlocks, errors: totalErrors, warnings: totalWarnings };
}

async function main() {
  console.log("=".repeat(60));
  console.log("Observable Framework Documentation Code Block Validation");
  console.log("=".repeat(60));
  
  let grandTotal = { files: 0, blocks: 0, errors: 0, warnings: 0 };
  
  const docsDir = join(rootDir, "docs");
  const testInputDir = join(rootDir, "test", "input");
  
  console.log(`\n\nScanning directory: ${docsDir} (docs - relaxed local import check)`);
  const docsStats = processDirectory(docsDir, true);
  
  grandTotal.files += docsStats.files;
  grandTotal.blocks += docsStats.blocks;
  grandTotal.errors += docsStats.errors;
  grandTotal.warnings += docsStats.warnings;
  
  console.log(`\n\nScanning directory: ${testInputDir} (test/input - strict check)`);
  const testStats = processDirectory(testInputDir, false);
  
  grandTotal.files += testStats.files;
  grandTotal.blocks += testStats.blocks;
  grandTotal.errors += testStats.errors;
  grandTotal.warnings += testStats.warnings;
  
  console.log("\n\n" + "=".repeat(60));
  console.log("Summary:");
  console.log(`  Total Markdown files scanned: ${grandTotal.files}`);
  console.log(`  Total code blocks found: ${grandTotal.blocks}`);
  console.log(`  Warnings: ${grandTotal.warnings}`);
  console.log(`  Errors: ${grandTotal.errors}`);
  
  if (grandTotal.errors > 0) {
    console.log("\n✗ Found errors in documentation code blocks");
    process.exit(1);
  } else {
    console.log("\n✓ All documentation code block checks passed!");
    process.exit(0);
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
