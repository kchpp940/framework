#!/usr/bin/env node

import { readdirSync, existsSync, readFileSync, statSync, lstatSync, rmSync, mkdirSync } from "node:fs";
import { join, dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync, spawn } from "node:child_process";

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = join(__dirname, "..");
const examplesDir = join(rootDir, "examples");

const SKIP_EXAMPLES = [];

const args = process.argv.slice(2);
const shouldBuild = args.includes("--build") || args.includes("-b");
const shouldInstall = args.includes("--install") || args.includes("-i");
const verbose = args.includes("--verbose") || args.includes("-v");

let targetExample = null;
const exampleIndex = args.findIndex(arg => arg === "--example" || arg === "-e");
if (exampleIndex !== -1 && exampleIndex + 1 < args.length) {
  targetExample = args[exampleIndex + 1];
}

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

async function checkExampleBuild(exampleDir) {
  const results = {
    name: exampleDir,
    valid: true,
    errors: [],
    warnings: [],
    buildResult: null
  };
  
  const fullPath = join(examplesDir, exampleDir);
  
  const packageJsonPath = join(fullPath, "package.json");
  if (!existsSync(packageJsonPath)) {
    results.warnings.push(`No package.json found (may be a documentation-only example)`);
    return results;
  }
  
  try {
    const packageJson = JSON.parse(readFileSync(packageJsonPath, "utf-8"));
    
    if (!packageJson.dependencies?.["@observablehq/framework"]) {
      results.warnings.push(`Missing @observablehq/framework dependency`);
    }
    
    if (!packageJson.scripts?.build) {
      results.errors.push(`No build script found in package.json`);
      results.valid = false;
    }
    
    const srcDir = join(fullPath, "src");
    if (!existsSync(srcDir)) {
      results.errors.push(`Missing src directory`);
      results.valid = false;
    }
    
    const configPath = join(fullPath, "observablehq.config.js");
    const configPathTs = join(fullPath, "observablehq.config.ts");
    if (!existsSync(configPath) && !existsSync(configPathTs)) {
      results.warnings.push(`No observablehq.config.js/ts found (will use defaults)`);
    }
    
    if (existsSync(srcDir)) {
      const mdFiles = walkDirectory(srcDir, srcDir)
        .filter(f => f.endsWith('.md'));
      
      if (mdFiles.length === 0) {
        results.errors.push(`No Markdown files found in src directory`);
        results.valid = false;
      }
      
      for (const mdFile of mdFiles) {
        const fullMdPath = join(srcDir, mdFile);
        const content = readFileSync(fullMdPath, "utf-8");
        
        const codeBlockPattern = /```(?:js|javascript|ts|typescript|jsx|tsx)\s*([^\n]*)\n([\s\S]*?)```/g;
        let codeBlockMatch;
        while ((codeBlockMatch = codeBlockPattern.exec(content))) {
          const options = codeBlockMatch[1].trim();
          const code = codeBlockMatch[2];
          const fullMatch = codeBlockMatch[0];
          
          if (options.includes("run=false")) {
            continue;
          }
          
          const languageMatch = fullMatch.match(/^```(js|javascript|ts|typescript|jsx|tsx)/);
          const language = languageMatch ? languageMatch[1] : "";
          const isEchoBlock = options.includes("echo");
          
          const isExecutableBlock = 
            (language === "js" || language === "javascript" || language === "jsx") && 
            isEchoBlock;
          
          const importPattern = /from\s+["']([^"']+)["']/g;
          let importMatch;
          while ((importMatch = importPattern.exec(code))) {
            const importPath = importMatch[1];
            if (importPath.startsWith("./") || importPath.startsWith("../")) {
              if (!isExecutableBlock) {
                continue;
              }
              
              const baseDir = dirname(fullMdPath);
              const resolvedPath = join(baseDir, importPath);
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
                
                if (existsSync(resolvedPath) && statSync(resolvedPath).isDirectory()) {
                  for (const ext2 of [".js", ".ts", ".jsx", ".tsx", ".md"]) {
                    if (existsSync(join(resolvedPath, "index" + ext2))) {
                      found = true;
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
              
              if (!found) {
                results.errors.push(`Invalid local import in ${mdFile}: ${importPath}`);
                results.valid = false;
              }
            }
          }
        }
      }
    }
    
  } catch (e) {
    results.errors.push(`Error checking example: ${e.message}`);
    results.valid = false;
  }
  
  return results;
}

function runCommand(cmd, args, cwd, timeout = 120000) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {
      cwd,
      env: process.env,
      stdio: verbose ? "inherit" : "pipe"
    });
    
    let stdout = "";
    let stderr = "";
    
    if (!verbose) {
      child.stdout?.on("data", data => stdout += data.toString());
      child.stderr?.on("data", data => stderr += data.toString());
    }
    
    const timer = setTimeout(() => {
      child.kill("SIGTERM");
      reject(new Error("Command timed out"));
    }, timeout);
    
    child.on("error", err => {
      clearTimeout(timer);
      reject(err);
    });
    
    child.on("close", code => {
      clearTimeout(timer);
      resolve({ 
        success: code === 0, 
        code, 
        stdout: verbose ? "" : stdout, 
        stderr: verbose ? "" : stderr 
      });
    });
  });
}

async function installDependencies(exampleDir) {
  console.log(`  Installing dependencies for ${exampleDir}...`);
  const fullPath = join(examplesDir, exampleDir);
  
  try {
    const result = await runCommand("yarn", ["install"], fullPath, 300000);
    return result;
  } catch (e) {
    return { success: false, error: e.message };
  }
}

async function tryBuildExample(exampleDir) {
  const fullPath = join(examplesDir, exampleDir);
  const packageJsonPath = join(fullPath, "package.json");
  
  if (!existsSync(packageJsonPath)) {
    return { built: false, error: "No package.json" };
  }
  
  const hasNodeModules = existsSync(join(fullPath, "node_modules"));
  
  if (!hasNodeModules) {
    if (shouldInstall) {
      const installResult = await installDependencies(exampleDir);
      if (!installResult.success) {
        return { 
          built: false, 
          error: `Failed to install dependencies: ${installResult.stderr || installResult.error}` 
        };
      }
    } else {
      return { 
        built: false, 
        skipped: true,
        reason: "node_modules not installed (use --install to auto-install or --no-build to skip)" 
      };
    }
  }
  
  console.log(`  Building ${exampleDir}...`);
  
  const distDir = join(fullPath, "dist");
  if (existsSync(distDir)) {
    try {
      rmSync(distDir, { recursive: true, force: true });
    } catch (e) {
      // ignore
    }
  }
  
  try {
    const result = await runCommand("yarn", ["build"], fullPath, 120000);
    
    if (result.success) {
      const distExists = existsSync(distDir);
      const indexExists = existsSync(join(distDir, "index.html"));
      
      return { 
        built: true,
        distCreated: distExists,
        indexHtmlFound: indexExists
      };
    } else {
      return { 
        built: false, 
        error: result.stderr || result.stdout || "Unknown error",
        exitCode: result.code
      };
    }
  } catch (e) {
    return { built: false, error: e.message };
  }
}

async function main() {
  console.log("=".repeat(60));
  console.log("Observable Framework Examples Build Validation");
  if (shouldBuild) {
    console.log("  (Build mode enabled - will attempt to build examples)");
  }
  if (shouldInstall) {
    console.log("  (Install mode enabled - will install dependencies if missing)");
  }
  if (targetExample) {
    console.log(`  (Target example: ${targetExample})`);
  }
  console.log("=".repeat(60));
  
  if (!existsSync(examplesDir)) {
    console.log("Examples directory not found");
    process.exit(0);
  }
  
  let exampleDirs = readdirSync(examplesDir)
    .filter(dir => {
      const fullPath = join(examplesDir, dir);
      return statSync(fullPath).isDirectory() && !SKIP_EXAMPLES.includes(dir);
    });
  
  if (targetExample) {
    if (!exampleDirs.includes(targetExample)) {
      console.log(`\nError: Example "${targetExample}" not found`);
      console.log(`Available examples: ${exampleDirs.join(", ")}`);
      process.exit(1);
    }
    exampleDirs = [targetExample];
  }
  
  console.log(`\nFound ${exampleDirs.length} example directory${exampleDirs.length !== 1 ? "ies" : ""}`);
  
  let totalErrors = 0;
  let totalWarnings = 0;
  let buildSuccessCount = 0;
  let buildFailCount = 0;
  let buildSkippedCount = 0;
  
  for (const exampleDir of exampleDirs) {
    console.log(`\nChecking ${exampleDir}...`);
    
    const checkResult = await checkExampleBuild(exampleDir);
    
    for (const warning of checkResult.warnings) {
      console.log(`  ⚠ ${warning}`);
      totalWarnings++;
    }
    
    for (const error of checkResult.errors) {
      console.log(`  ✗ ${error}`);
      totalErrors++;
    }
    
    if (checkResult.valid) {
      console.log(`  ✓ Structure validation passed`);
      
      if (shouldBuild) {
        const buildResult = await tryBuildExample(exampleDir);
        checkResult.buildResult = buildResult;
        
        if (buildResult.skipped) {
          console.log(`  ⏭ Build skipped: ${buildResult.reason}`);
          buildSkippedCount++;
        } else if (buildResult.built) {
          console.log(`  ✓ Build succeeded!`);
          if (buildResult.distCreated) {
            console.log(`    - dist directory created`);
          }
          if (buildResult.indexHtmlFound) {
            console.log(`    - index.html generated`);
          }
          buildSuccessCount++;
        } else {
          console.log(`  ✗ Build failed!`);
          if (buildResult.error) {
            console.log(`    Error: ${buildResult.error}`);
          }
          buildFailCount++;
          totalErrors++;
        }
      }
    }
  }
  
  console.log("\n" + "=".repeat(60));
  console.log("Summary:");
  console.log(`  Total examples checked: ${exampleDirs.length}`);
  console.log(`  Warnings: ${totalWarnings}`);
  console.log(`  Errors: ${totalErrors}`);
  
  if (shouldBuild) {
    console.log(`\n  Build Results:`);
    console.log(`    Success: ${buildSuccessCount}`);
    console.log(`    Failed: ${buildFailCount}`);
    console.log(`    Skipped: ${buildSkippedCount}`);
  }
  
  console.log("\n" + "=".repeat(60));
  if (totalErrors > 0) {
    console.log("\n✗ Found errors in examples");
    if (shouldBuild && buildFailCount > 0) {
      console.log(`  (${buildFailCount} example(s) failed to build)`);
    }
    process.exit(1);
  } else {
    console.log("\n✓ All examples checks passed!");
    if (!shouldBuild) {
      console.log("\nNote: Use --build flag to test actual builds, --install to auto-install dependencies.");
    }
    process.exit(0);
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
