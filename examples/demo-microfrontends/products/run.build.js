import {
  cleanUpCode,
  cleanUpStyle,
  downlevelConstLet,
  minifyHTML,
  stripComments,
  stripHTMLComments,
  tinyTerser
} from "../../../builder/utils/index.js";
import { exec } from "child_process";
import { promisify } from "util";
import fs from "fs";
import fsp from "fs/promises";
import path, { dirname } from "path";
import { fileURLToPath } from "url";

const run = promisify(exec);

async function build() {
  const __filename = fileURLToPath(import.meta.url);
  const __dirname = dirname(__filename);

  // Read configuration JSON
  const configPath = path.join(__dirname, "config.json");
  const config = JSON.parse(fs.readFileSync(configPath, "utf8"));

  const distDir = path.join(__dirname, config.outputDirectory);

  // Step 1: Run bundle.js to generate index.js in dist
  console.log("Running bundle.js...");
  await run("node run.bundle.js", { cwd: __dirname });
  console.log("Bundle completed.");

  // Step 2: Copy directories
  for (const dir of config.copyDirs || []) {
    const srcDir = path.join(__dirname, dir);
    const destDir = path.join(distDir, dir);
    if (fs.existsSync(srcDir)) {
      console.log("Copying directory:", dir);
      await copyDir(srcDir, destDir);
    }
  }

  // Step 3: Copy files (only the file itself, without folder structure)
  for (const file of config.copyFiles || []) {
    const srcFile = path.join(__dirname, file);
    const destFile = path.join(distDir, path.basename(file)); // only filename

    if (fs.existsSync(srcFile)) {
      console.log("Copying file:", path.basename(file));
      await processAndCopyFile(srcFile, destFile);
    }
  }

  console.log("Build finished successfully.");
}

/**
 * Apply transformations only for certain file types
 */
async function processAndCopyFile(src, dest) {
  const ext = path.extname(src).toLowerCase();
  await fsp.mkdir(path.dirname(dest), { recursive: true });

  // Only preprocess .js, .html, and .css files
  if (ext === ".js" || ext === ".html" || ext === ".css") {
    const alreadyMinified = src.includes(".min.js");
    let content = await fsp.readFile(src, "utf-8");

    if (ext === ".js" && !alreadyMinified) {
      content = stripComments(content);
      content = cleanUpCode(content);
      content = downlevelConstLet(content);
      content = await tinyTerser(content);
    } else if (ext === ".html") {
      content = minifyHTML(stripHTMLComments(content));
    } else if (ext === ".css") {
      content = stripComments(content);
      content = cleanUpStyle(content);
    }

    await fsp.writeFile(dest, content, "utf-8");
  } else {
    // Copy other file types (images, fonts, JSON, etc) directly
    await fsp.copyFile(src, dest);
  }
}

/**
 * Recursively copy a directory and process files
 */
async function copyDir(src, dest) {
  await fsp.mkdir(dest, { recursive: true });
  const entries = await fsp.readdir(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      await copyDir(srcPath, destPath);
    } else {
      await processAndCopyFile(srcPath, destPath);
    }
  }
}

// Run build
build().catch((err) => {
  console.error("Build failed:", err);
  process.exit(1);
});
