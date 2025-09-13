/**
 * @license JS+ (AMD BUILDER) v1.0.1
 * amd-jsplus/builder/index.js
 *
 * Reference: https://github.com/ronami/minipack/blob/master/src/minipack.js
 * Author: dimaspandu
 *
 * Converts ESM modules into AMD-compatible bundles
 * with support for browser runtime host detection.
 * Licensed under the MIT license.
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { dirname } from "path";
import {
  cleanUpCode,
  cleanUpStyle,
  downlevelConstLet,
  escapeForDoubleQuote,
  mergeRequireNetworkCalls,
  minifyHTML,
  oneLineJS,
  sortModules,
  stripComments,
  tinyTerser,
  transpileESMToCJS
} from "./utils/index.js";

// --- Resolve __filename and __dirname in ES module environment ---
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const resolver = filePath => path.resolve(__dirname, filePath);

// Global state for bundler
let baseDir = __dirname; // base dir of entry file
let moduleIdCounter = 0; // incremental ID for modules
let globalHostValue = `require("*").host`; // default fallback
let globalNamespace = "&";

/**
 * resolveCode(originalCode, dependencies)
 * ---------------------------------------
 * Replaces `require("path")` calls with AMD-compatible paths
 * using `dependencies.pathMapping`.
 */
export function resolveCode(originalCode, dependencies, hostValue = globalHostValue) {
  const mapping = dependencies.pathMapping;
  if (!Object.keys(mapping).length) {
    return originalCode.replace(/\\/g, "/");
  }

  let resolved = originalCode;
  for (const [relPath, refPath] of Object.entries(mapping)) {
    // Skip absolute URLs
    if (/^https?:\/\//.test(relPath) || /^https?:\/\//.test(refPath)) {
      continue;
    }

    const quotedRel = `"${relPath}"`;
    const quotedRef = refPath.includes(`require("*").host`)
      ? hostValue + ` + "${refPath.split('require("*").host')[1]}"`
      : `"${refPath}"`;

    resolved = resolved.replaceAll(quotedRel, quotedRef);
  }
  return resolved;
}

/**
 * createNode(filename)
 * --------------------
 * Reads file, strips comments, finds require() calls,
 * builds dependency mapping, and prepares transformed code.
 */
function createNode(filename) {
  // Detect external separated modules (either /<HTTP>/ or /<HTTPS>/)
  let separated = filename.includes("\\<HTTP>\\") || filename.includes("\\<HTTPS>\\");

  // Normalize: decide which separator we found
  let separator = null;
  if (filename.includes("\\<HTTP>\\")) {
    separator = "\\<HTTP>\\";
  } else if (filename.includes("\\<HTTPS>\\")) {
    separator = "\\<HTTPS>\\";
  }

  // Strip separator for actual file path (so fs.readFileSync works)
  let actualPath = separated ? filename.split(separator)[0] : filename;

  const rawCode = fs.readFileSync(resolver(actualPath), "utf-8");
  const extension = actualPath.split(".").pop()?.toLowerCase();
  const originalCode = (function() {
    if (extension === "css") {
      return cleanUpStyle(stripComments(rawCode));
    }
    if (extension === "svg") {
      return minifyHTML(rawCode);
    }
    return mergeRequireNetworkCalls(
      cleanUpCode(
        downlevelConstLet(
          transpileESMToCJS(
            oneLineJS(
              stripComments(rawCode)
            )
          )
        )
      )
      .replaceAll(".http()", ".http(\"\")")
      .replaceAll(".https()", ".https(\"\")")
    );
  }());

  const requireRegex = /require\s*\(\s*['"](.*?)['"]\s*\)/g;
  const dependencies = { absolutePath: [], pathMapping: {}, moduleKeys: [], moduleKeyReference: {} };
  const currentDir = path.dirname(actualPath);
  const refRoot = globalNamespace;
  let match;

  while ((match = requireRegex.exec(originalCode)) !== null) {
    const relPath = match[1];

    // Ignore HTTP URLs
    if (/^https?:\/\//.test(relPath)) {
      continue;
    }

    const absPath = path.join(currentDir, relPath);

    // Build AMD-friendly path reference
    let refPath, modKey;

    if (absPath.includes("\\<HTTP>\\")) {
      refPath = absPath.split("\\<HTTP>\\").join("/<HTTP>/")
        .replace(baseDir, "require(\"*\").host")
        .replace(/\\/g, "/");
      modKey = absPath.split("\\<HTTP>\\")[1] || absPath.split("\\<HTTP>\\")[0].replace(baseDir, refRoot);
    } else if (absPath.includes("\\<HTTPS>\\")) {
      refPath = absPath.split("\\<HTTPS>\\").join("/<HTTPS>/")
        .replace(baseDir, "require(\"*\").host")
        .replace(/\\/g, "/");
      modKey = absPath.split("\\<HTTPS>\\")[1] || absPath.split("\\<HTTPS>\\")[0].replace(baseDir, refRoot);
    } else {
      refPath = absPath.replace(baseDir, refRoot).replace(/\\/g, "/");
      modKey = absPath.replace(baseDir, refRoot);
    }

    dependencies.absolutePath.push(absPath);
    dependencies.pathMapping[relPath] = refPath.replace(/\\/g, "/");

    if (!dependencies.moduleKeyReference[modKey]) {
      dependencies.moduleKeys.push(modKey.replace(/\\/g, "/"));
      dependencies.moduleKeyReference[modKey] = 1;

      // Check if refPath ends with /<HTTP>/ or /<HTTPS>/
      if (refPath.endsWith("/<HTTP>/") || refPath.endsWith("/<HTTPS>/")) {
        // Remove the marker first (whichever exists)
        const cleanPath = refPath.replace(/\/<(HTTP|HTTPS)>\/$/, "");

        // Extract file extension (after last ".")
        const ext = cleanPath.split(".").pop()?.toLowerCase();

        // Only map if extension is not css
        if (ext !== "css") {
          dependencies.pathMapping[relPath] = (refPath + modKey).replace(/\\/g, "/");
        }
      }
    }
  }

  const id = moduleIdCounter++;
  const filenameNormalized = separated
    ? filename.split(separator)[1] || filename.split(separator)[0].replace(baseDir, refRoot)
    : actualPath.replace(baseDir, refRoot);

  return {
    id,
    filename: filenameNormalized.replace(/\\/g, "/"),
    actualFilepath: actualPath,
    dependencies: dependencies.absolutePath,
    dependencyKeys: dependencies.moduleKeys,
    code: resolveCode(originalCode, dependencies, globalHostValue),
    codePackageString: "",
    pathMappingInCode: dependencies.pathMapping,
    separated
  };
}

/**
 * createGraph(entry)
 * ------------------
 * Builds the dependency graph starting from entry point.
 * Classifies modules into:
 * - bulk: loaded together in main bundle
 * - separated: loaded separately (e.g. CSS/external)
 */
const bundlePointers = { separated: [], bulk: [], reference: {} };

function createGraph(entry) {
  baseDir = path.dirname(entry);
  const firstNode = createNode(entry);
  const queue = [firstNode];

  bundlePointers.reference[firstNode.filename] = { packed: false, data: firstNode };
  (firstNode.separated ? bundlePointers.separated : bundlePointers.bulk).push(firstNode);

  // BFS: traverse all deps
  for (const node of queue) {
    for (const dep of node.dependencies) {
      const nextNode = createNode(dep);
      queue.push(nextNode);
      bundlePointers.reference[nextNode.filename] = { packed: false, data: nextNode };
      (nextNode.separated ? bundlePointers.separated : bundlePointers.bulk).push(nextNode);
    }
  }

  // DFS: reorder bulk modules by dependency order
  const main = [firstNode];
  (function walk(node) {
    for (const key of node.dependencyKeys) {
      const modRef = bundlePointers.reference[key];
      if (!modRef.packed) {
        const dep = modRef.data;
        if (!dep.separated) {
          main.push(dep);
          if (dep.dependencyKeys.length) walk(dep);
        }
        modRef.packed = true;
      }
    }
  })(main[0]);

  bundlePointers.bulk = main;
  bundlePointers.reference[main[0].filename].packed = true;

  // For separated modules, find their dependent bulk modules
  for (const single of bundlePointers.separated) {
    single.burden = [];
    (function walk(node) {
      for (const key of node.dependencyKeys) {
        const dep = bundlePointers.reference[key].data;
        if (!dep.separated) {
          single.burden.push(dep);
          if (dep.dependencyKeys.length) walk(dep);
        }
      }
    })(single);
    single.burden = sortModules(single.burden);
  }

  return { separated: bundlePointers.separated, bulk: sortModules(bundlePointers.bulk) };
}

/**
 * bundle(graph)
 * -------------
 * Converts graph into AMD `$d()` strings.
 * Handles both CSS modules (inserting <style>) and JS modules.
 */
function bundle(graph) {
  // Handle separated bundles
  for (const single of bundlePointers.separated) {
    const ext = path.extname(single.filename).toLowerCase();
    if (ext === ".css") {
      single.codePackageString += single.code;
    } else if (ext === ".svg") {
      single.codePackageString += single.code;
    } else {
      for (const dep of single.burden) {
        single.codePackageString += tinyTerser(`$d("${dep.filename}",function(require,exports,module){${dep.code}});`);
      }
      single.codePackageString += tinyTerser(`$d("${single.filename}",function(require,exports,module){${single.code}});`);
    }
  }

  // Handle bulk bundle
  let bulkStr = ""; // start with runtime host module
  for (const mod of graph.bulk) {
    const ext = path.extname(mod.filename).toLowerCase();
    if (ext === ".css") {
      bulkStr += tinyTerser(`$d("${mod.filename}",function(require,exports,module){exports.default="${escapeForDoubleQuote(mod.code)}";});`);
    } else if (ext === ".svg") {
      bulkStr += tinyTerser(`$d("${mod.filename}",function(require,exports,module){exports.default="${escapeForDoubleQuote(mod.code)}";});`);
    } else {
      bulkStr += tinyTerser(`$d("${mod.filename}",function(require,exports,module){${mod.code}});`);
    }
  }
  graph.bulk.at(-1).codePackageString = bulkStr;
  bundlePointers.separated.push(graph.bulk.at(-1)); // push final bulk as separated for output
  return bundlePointers.separated;
}

/**
 * generateOutput()
 * ----------------
 * Saves bundled code into output directory,
 * preserving folder structure relative to inputDirectory.
 */
function generateOutput({ inputDirectory, outputDirectory, bundleResult }) {
  for (const bundles of bundleResult) {
    const outputPath = bundles.actualFilepath.split(inputDirectory)[1];
    const outputDir = path.join(outputDirectory, outputPath);

    fs.mkdirSync(path.dirname(outputDir), { recursive: true });
    fs.writeFileSync(outputDir, cleanUpCode(downlevelConstLet(bundles.codePackageString)), "utf8");
  }
}

/**
 * Main entry: compiles ESM modules into AMD bundles.
 * Copies static resources, then writes final bundles.
 */
export default async function({ entryFile, outputDirectory, host, namespace = "&" }) {
  if (host) {
    globalHostValue = JSON.stringify(host);
  } else {
    globalHostValue = tinyTerser(`require("*").host`);
  }

  if (namespace) {
    globalNamespace = namespace;
  }

  const graph = createGraph(resolver(entryFile));
  const bundleResult = bundle(graph);
  const inputDirectory = path.dirname(entryFile);

  generateOutput({ inputDirectory, outputDirectory, bundleResult });
}
