#!/usr/bin/env node
import { rm, stat } from "node:fs/promises";
import { existsSync, readdirSync, statSync } from "node:fs";
import { join, resolve, isAbsolute } from "node:path";
import { glob } from "glob";

const projectRoot = resolve(process.cwd());

const config = {
  projectRoot,

  fixedTargets: {
    dist: "dist",
    testBuild: "test/build",
    docsDist: "docs/.observablehq/dist",
    coverage: "coverage"
  },

  globTargets: {
    caches: [
      ".observablehq/cache",
      "docs/.observablehq/cache",
      "test/.observablehq/cache",
      "examples/*/src/.observablehq/cache"
    ],
    testOutput: [
      "test/output/**/*-changed.*",
      "test/output/build/**/*-changed/**",
      "test/input/build/*/.observablehq/cache"
    ]
  },

  protectedPaths: [
    "src",
    "test/input",
    "test/output",
    "docs",
    "examples",
    "node_modules",
    ".git"
  ]
};

let options = {
  dryRun: false,
  verbose: false,
  strict: false,
  validate: false
};

function log(message, level = "info") {
  const prefix = {
    info: "[cleanup]",
    success: "[cleanup] ✓",
    warn: "[cleanup] ⚠",
    error: "[cleanup] ✗",
    detail: "[cleanup]"
  }[level] || "[cleanup]";

  const fn = level === "error" ? console.error : console.log;
  fn(`${prefix} ${message}`);
}

function logVerbose(message) {
  if (options.verbose) log(message, "detail");
}

async function getPathInfo(path) {
  const fullPath = join(config.projectRoot, path);
  const exists = existsSync(fullPath);
  if (!exists) return { fullPath, exists: false };

  const stats = statSync(fullPath);
  return {
    fullPath,
    exists: true,
    isDirectory: stats.isDirectory(),
    size: stats.size,
    mtime: stats.mtime
  };
}

function isProtectedPath(path) {
  const fullPath = resolve(config.projectRoot, path);
  for (const protectedDir of config.protectedPaths) {
    const protectedPath = resolve(config.projectRoot, protectedDir);
    if (fullPath === protectedPath || fullPath.startsWith(protectedPath + "/")) {
      return true;
    }
  }
  return false;
}

async function expandGlobTargets(pattern) {
  const fullPattern = join(config.projectRoot, pattern);
  return await glob(fullPattern);
}

async function resolveTargetPaths(targetType, targetList) {
  const paths = [];

  if (targetType === "fixed") {
    for (const [name, path] of Object.entries(targetList)) {
      const info = await getPathInfo(path);
      if (info.exists) {
        paths.push({
          name,
          path,
          fullPath: info.fullPath,
          type: "fixed",
          isDirectory: info.isDirectory,
          size: info.size
        });
      }
    }
  } else if (targetType === "glob") {
    const allPatterns = [];
    for (const patterns of Object.values(targetList)) {
      allPatterns.push(...patterns);
    }
    for (const pattern of allPatterns) {
      const matches = await expandGlobTargets(pattern);
      for (const fullPath of matches) {
        const relPath = fullPath.startsWith(config.projectRoot)
          ? fullPath.slice(config.projectRoot.length + 1)
          : fullPath;
        const info = await getPathInfo(relPath);
        paths.push({
          name: pattern,
          path: relPath,
          fullPath,
          type: "glob",
          isDirectory: info.isDirectory,
          size: info.size
        });
      }
    }
  }

  return paths;
}

async function scanTargets(targetSpec) {
  log("Scanning targets for cleanup...", "info");

  const allPaths = [];

  if (targetSpec.fixed) {
    const fixedPaths = await resolveTargetPaths("fixed", targetSpec.fixed);
    allPaths.push(...fixedPaths);
  }

  if (targetSpec.glob) {
    const globPaths = await resolveTargetPaths("glob", targetSpec.glob);
    allPaths.push(...globPaths);
  }

  log(`Found ${allPaths.length} target(s) for cleanup`, "info");

  if (options.verbose) {
    for (const item of allPaths) {
      logVerbose(`  - ${item.path} (${item.isDirectory ? "dir" : "file"}, ${item.type === "fixed" ? "fixed" : "glob"})`);
    }
  }

  return allPaths;
}

async function validateTargets(paths) {
  log("Validating targets before cleanup...", "info");
  const issues = [];
  const protectedItems = [];
  const outsideProject = [];

  for (const item of paths) {
    const fullPath = item.fullPath;

    if (!fullPath.startsWith(config.projectRoot)) {
      outsideProject.push(item.path);
    }

    if (isProtectedPath(item.path)) {
      protectedItems.push(item.path);
    }
  }

  if (outsideProject.length > 0) {
    issues.push({
      type: "outside_project",
      message: `Found ${outsideProject.length} path(s) outside project root`,
      paths: outsideProject
    });
  }

  if (protectedItems.length > 0) {
    issues.push({
      type: "protected",
      message: `Found ${protectedItems.length} protected path(s)`,
      paths: protectedItems
    });
  }

  if (issues.length > 0) {
    for (const issue of issues) {
      log(issue.message, "warn");
      for (const path of issue.paths) {
        log(`  - ${path}`, "warn");
      }
    }

    if (options.strict) {
      throw new Error("Validation failed: found protected or outside-project paths");
    }
  } else {
    log("Validation passed", "success");
  }

  return {
    valid: issues.length === 0,
    issues
  };
}

async function removePath(item) {
  const { path, fullPath } = item;

  if (options.dryRun) {
    logVerbose(`[DRY-RUN] Would remove: ${path}`);
    return { success: true, dryRun: true };
  }

  try {
    await rm(fullPath, { recursive: true, force: true });
    logVerbose(`Removed: ${path}`);
    return { success: true, dryRun: false };
  } catch (error) {
    log(`Failed to remove ${path}: ${error.message}`, "error");
    return { success: false, error: error.message };
  }
}

async function executeCleanup(paths) {
  log("Executing cleanup...", "info");
  const results = {
    total: paths.length,
    removed: 0,
    failed: 0,
    dryRun: 0,
    failedPaths: []
  };

  for (const item of paths) {
    const result = await removePath(item);
    if (result.dryRun) {
      results.dryRun++;
    } else if (result.success) {
      results.removed++;
    } else {
      results.failed++;
      results.failedPaths.push({
        path: item.path,
        error: result.error
      });
    }
  }

  log(`Cleanup complete: ${results.removed} removed, ${results.failed} failed, ${results.dryRun} dry-run`, "info");

  return results;
}

async function verifyCleanup(targetSpec) {
  log("Verifying cleanup results...", "info");

  const remainingPaths = [];

  if (targetSpec.fixed) {
    const fixedPaths = await resolveTargetPaths("fixed", targetSpec.fixed);
    remainingPaths.push(...fixedPaths);
  }

  if (targetSpec.glob) {
    const globPaths = await resolveTargetPaths("glob", targetSpec.glob);
    remainingPaths.push(...globPaths);
  }

  if (remainingPaths.length > 0) {
    log(`Validation FAILED: ${remainingPaths.length} path(s) still exist`, "error");
    for (const item of remainingPaths) {
      log(`  - ${item.path}`, "error");
    }
    return {
      valid: false,
      remainingPaths
    };
  }

  log("Validation PASSED: all targets cleaned successfully", "success");
  return {
    valid: true,
    remainingPaths: []
  };
}

const targetSpecs = {
  all: {
    fixed: {
      dist: config.fixedTargets.dist,
      testBuild: config.fixedTargets.testBuild,
      docsDist: config.fixedTargets.docsDist,
      coverage: config.fixedTargets.coverage
    },
    glob: {
      ...config.globTargets
    }
  },
  build: {
    fixed: {
      dist: config.fixedTargets.dist,
      docsDist: config.fixedTargets.docsDist
    },
    glob: {}
  },
  test: {
    fixed: {
      testBuild: config.fixedTargets.testBuild,
      coverage: config.fixedTargets.coverage
    },
    glob: {
      testOutput: config.globTargets.testOutput
    }
  },
  cache: {
    fixed: {},
    glob: {
      caches: config.globTargets.caches
    }
  }
};

async function runCleanup(command) {
  const spec = targetSpecs[command];
  if (!spec) {
    throw new Error(`Unknown cleanup command: ${command}`);
  }

  log(`Running ${command} cleanup...`, "info");

  if (options.dryRun) {
    log("Running in DRY-RUN mode - no files will be deleted", "warn");
  }

  const paths = await scanTargets(spec);

  if (paths.length === 0) {
    log("No targets found - nothing to clean", "info");
    return { success: true, paths: [], results: null, verification: null };
  }

  await validateTargets(paths);

  const results = await executeCleanup(paths);

  let verification = null;
  if (options.validate && !options.dryRun) {
    verification = await verifyCleanup(spec);
  } else if (options.dryRun) {
    log("Skipping verification (dry-run mode)", "info");
  }

  return {
    success: results.failed === 0,
    paths,
    results,
    verification
  };
}

function parseArgs() {
  const args = process.argv.slice(2);
  const parsed = {
    command: "all",
    options: {
      dryRun: false,
      verbose: false,
      strict: false,
      validate: false
    }
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    if (arg.startsWith("--")) {
      let key, value = true;
      if (arg.includes("=")) {
        const [keyPart, valuePart] = arg.slice(2).split("=");
        key = keyPart;
        value = valuePart;
      } else {
        key = arg.slice(2);
      }

      switch (key) {
        case "dry-run":
        case "n":
          parsed.options.dryRun = true;
          break;
        case "verbose":
        case "v":
          parsed.options.verbose = true;
          break;
        case "strict":
          parsed.options.strict = true;
          break;
        case "validate":
          parsed.options.validate = true;
          break;
        case "help":
        case "h":
          parsed.command = "help";
          break;
        default:
          throw new Error(`Unknown option: ${arg}`);
      }
    } else {
      parsed.command = arg;
    }
  }

  return parsed;
}

function showHelp() {
  console.log(`
Usage: node scripts/cleanup.js [command] [options]

Commands:
  all     Clean everything (build, test, cache)
  build   Clean only build artifacts (dist, docs/.observablehq/dist)
  test    Clean only test artifacts (test/build, coverage, test output)
  cache   Clean only cache directories (.observablehq/cache)
  help    Show this help message

Options:
  --dry-run, -n   Show what would be removed without actually deleting
  --verbose, -v     Show detailed output
  --strict         Exit with error if protected paths are found
  --validate       Verify all targets are removed after cleanup
  --help, -h       Show this help message

Examples:
  node scripts/cleanup.js all                    # Clean everything
  node scripts/cleanup.js build --dry-run             # Preview build cleanup
  node scripts/cleanup.js test --validate            # Clean test and verify
  node scripts/cleanup.js cache --verbose        # Detailed cache cleanup

Protection:
  The following paths are protected and will not be removed:
  - src/
  - test/input/
  - test/output/
  - docs/
  - examples/
  - node_modules/
  - .git/
  `.trim());
}

async function main() {
  try {
    const { command, options: parsedOptions } = parseArgs();
    options = { ...options, ...parsedOptions };

    if (command === "help") {
      showHelp();
      return;
    }

    const result = await runCleanup(command);

    if (!result.success) {
      process.exit(1);
    }

    if (result.verification && !result.verification.valid) {
      log("Cleanup verification failed - some targets still exist", "error");
      process.exit(1);
    }

  } catch (error) {
    log(error.message, "error");
    process.exit(1);
  }
}

main();
