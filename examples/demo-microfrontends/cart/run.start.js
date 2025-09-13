import http from "http";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { dirname } from "path";

// Resolve current file and directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Read configuration JSON
const configPath = path.join(__dirname, "config.json");
const config = JSON.parse(fs.readFileSync(configPath, "utf8"));

const PORT = config.port;
const distDir = path.join(__dirname, config.outputDirectory); // Root directory for built files

// Mapping of file extensions to MIME types
const mimeTypes = {
  ".html": "text/html",
  ".js": "application/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".txt": "text/plain"
};

// Path to main SPA entry point (always served on fallback)
const indexHtmlPath = path.join(distDir, "index.html");

/**
 * Adjust the <script> tag so that the bundled index.js
 * can still be loaded correctly when visiting nested routes.
 */
function adjustRelativeScript(htmlContent, reqUrl) {
  // Count folder depth from the requested URL
  const segments = reqUrl.split("/").filter(Boolean);
  let relativePrefix = "";
  if (segments.length > 0) {
    relativePrefix = "../".repeat(segments.length);
  }

  // Replace the default script tag with a corrected relative path
  return htmlContent.replace(
    /<script[^>]*src=["']\.\/index\.js["'][^>]*><\/script>/i,
    `<script type="module" src="${relativePrefix}index.js"></script>`
  );
}

// Create HTTP server
const server = http.createServer((req, res) => {
  // --- Add CORS headers ---
  res.setHeader("Access-Control-Allow-Origin", "http://localhost:7979");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  // Handle preflight (OPTIONS)
  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }
  
  // Default route: map "/" to "/index.html"
  let filePath = req.url === "/" ? "/index.html" : req.url;

  // Serve index.html explicitly
  if (filePath === "/index.html" || filePath === "/") {
    fs.readFile(indexHtmlPath, "utf8", (err, data) => {
      if (err) {
        res.writeHead(500, { "Content-Type": "text/plain" });
        res.end("Error reading index.html");
      } else {
        // Adjust script path before sending
        const html = adjustRelativeScript(data, filePath);
        res.writeHead(200, { "Content-Type": "text/html" });
        res.end(html);
      }
    });
    return;
  }

  // Try to read the requested file from dist directory
  const absPath = path.join(distDir, filePath);

  fs.readFile(absPath, (err, data) => {
    if (err) {
      // If file not found, serve index.html as fallback (SPA routing)
      fs.readFile(indexHtmlPath, "utf8", (fbErr, fbData) => {
        if (fbErr) {
          res.writeHead(404, { "Content-Type": "text/plain" });
          res.end("Not found");
        } else {
          const html = adjustRelativeScript(fbData, filePath);
          res.writeHead(200, { "Content-Type": "text/html" });
          res.end(html);
        }
      });
    } else {
      // Serve static file with correct MIME type
      const ext = path.extname(absPath).toLowerCase();
      const contentType = mimeTypes[ext] || "application/octet-stream";
      res.writeHead(200, { "Content-Type": contentType });
      res.end(data);
    }
  });
});

// Start server
server.listen(PORT, () =>
  console.log(`Start server running at http://localhost:${PORT}`)
);
