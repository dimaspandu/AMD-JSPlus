import {
  cleanUpCode,
  cleanUpStyle,
  downlevelConstLet,
  minifyHTML,
  stripComments,
  stripHTMLComments,
  tinyTerser
} from "../../builder/utils/index.js";
import { exec } from "child_process";
import { promisify } from "util";
import fs from "fs";
import fsp from "fs/promises";
import path, { dirname } from "path";
import { fileURLToPath } from "url";
import articles from "./src/models/articles.js";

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

  // Step 4: Generate article pages
  console.log("Generating article HTML pages...");
  await generateArticlePages(distDir);

  // Step 5: Generate 404 page
  console.log("Generating 404 page...");
  await generate404Page(distDir);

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

/**
 * Generate HTML pages for each article
 */
async function generateArticlePages(distDir) {
  const template = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>{{TITLE}}</title>
    <meta name="description" content="{{DESCRIPTION}}" />

    <!-- Open Graph (for social media sharing) -->
    <meta property="og:title" content="{{TITLE}}" />
    <meta property="og:description" content="{{DESCRIPTION}}" />
    <meta property="og:image" content="{{IMAGE}}" />
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="AI Insights" />

    <link href="./app.css" rel="stylesheet" type="text/css" />
    <script>
      (function () {
        window.isLiveServer =
          window.location.hostname === "127.0.0.1" &&
          window.location.port === "5500";
        window.loadAppBundle = function () {
          var script = document.createElement("script");
          script.src = window.isLiveServer ? "./app.native.js" : "./app.js";
          script.type = "module";
          document.body.appendChild(script);
        };
      })();
    </script>
    <script>
      (function () {
        if (!window.isLiveServer) {
          var amdScript = document.createElement("script");
          amdScript.src = "./amd.min.js";
          amdScript.onload = function () {
            window.loadAppBundle();
          };
          document.head.appendChild(amdScript);
        }
      })();
    </script>
  </head>
  <body>
    <header>
      <h1>AI Insights</h1>
    </header>

    <main id="app"></main>

    <footer>
      <p>&copy; 2025 AI Insights</p>
    </footer>

    <script>
      (function () {
        if (window.isLiveServer) {
          window.loadAppBundle();
        }
      })();
    </script>
  </body>
</html>`;

  for (const article of articles) {
    // Generate SEO-friendly description (max 160 chars)
    let description = article.content;
    if (description.length > 160) {
      description = description.substring(0, 157).trim() + "...";
    }

    // Replace placeholders with article-specific content
    const htmlContent = template
      .replace(/{{TITLE}}/g, article.title)
      .replace(/{{DESCRIPTION}}/g, description)
      .replace(/{{IMAGE}}/g, article.featuredImage);

    // Write file to dist using slug as filename
    const filePath = path.join(distDir, `${article.slug}.html`);
    await fsp.writeFile(
      filePath,
      minifyHTML(stripHTMLComments(htmlContent)),
      "utf-8"
    );

    console.log(`Generated: ${article.slug}.html`);
  }
}

/**
 * Generate 404.html page
 */
async function generate404Page(distDir) {
  const template = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>404 - AI Insights</title>
    <link href="./app.css" rel="stylesheet" type="text/css" />
    <script>
      (function () {
        window.isLiveServer =
          window.location.hostname === "127.0.0.1" &&
          window.location.port === "5500";
        window.loadAppBundle = function () {
          var script = document.createElement("script");
          script.src = window.isLiveServer ? "./app.native.js" : "./app.js";
          script.type = "module";
          document.body.appendChild(script);
        };
      })();
    </script>
    <script>
      (function () {
        if (!window.isLiveServer) {
          var amdScript = document.createElement("script");
          amdScript.src = "./amd.min.js";
          amdScript.onload = function () {
            window.loadAppBundle();
          };
          document.head.appendChild(amdScript);
        }
      })();
    </script>
  </head>
  <body>
    <header>
      <h1>AI Insights</h1>
    </header>

    <main id="app">
      <h2>404 - Page Not Found</h2>
      <p>Sorry, the page you are looking for doesn't exist.</p>
      <p><a href="\${makeUrl('')}">← Back to home</a></p>
    </main>

    <footer>
      <p>&copy; 2025 AI Insights</p>
    </footer>

    <script>
      (function () {
        if (window.isLiveServer) {
          window.loadAppBundle();
        }
      })();
    </script>
  </body>
</html>`;

  const filePath = path.join(distDir, "404.html");
  await fsp.writeFile(filePath, minifyHTML(stripHTMLComments(template)), "utf-8");
  console.log("Generated: 404.html");
}

// Run build
build().catch((err) => {
  console.error("Build failed:", err);
  process.exit(1);
});
