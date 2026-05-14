#!/usr/bin/env node

import { spawnSync } from "node:child_process";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));

function runScript(scriptName, description) {
  console.log("\n" + "=".repeat(60));
  console.log(`Running: ${description}`);
  console.log("=".repeat(60));
  
  const scriptPath = join(__dirname, scriptName);
  
  const result = spawnSync("node", [scriptPath], {
    stdio: "inherit",
    encoding: "utf8"
  });
  
  return result.status === 0;
}

async function main() {
  console.log("=".repeat(60));
  console.log("Observable Framework Comprehensive Validation Suite");
  console.log("=".repeat(60));
  
  const results = [];
  
  results.push({
    name: "stdlib-check",
    description: "Standard Library & Import Validation",
    passed: runScript("stdlib-check.mjs", "Standard Library & Import Validation")
  });
  
  results.push({
    name: "examples-build-check",
    description: "Examples Structure Validation",
    passed: runScript("examples-build-check.mjs", "Examples Structure Validation")
  });
  
  results.push({
    name: "docs-code-blocks-check",
    description: "Documentation Code Blocks Validation",
    passed: runScript("docs-code-blocks-check.mjs", "Documentation Code Blocks Validation")
  });
  
  console.log("\n\n" + "=".repeat(60));
  console.log("FINAL RESULTS");
  console.log("=".repeat(60));
  
  let allPassed = true;
  
  for (const result of results) {
    const status = result.passed ? "✓ PASSED" : "✗ FAILED";
    console.log(`\n${status}: ${result.description}`);
    if (!result.passed) allPassed = false;
  }
  
  console.log("\n" + "=".repeat(60));
  
  if (allPassed) {
    console.log("\n✓ All validation checks passed!");
    process.exit(0);
  } else {
    console.log("\n✗ Some validation checks failed. See details above.");
    process.exit(1);
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
