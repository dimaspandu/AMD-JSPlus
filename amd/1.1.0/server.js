import http from "http";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { dirname } from "path";

// Resolve __filename and __dirname for ES module
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const PORT  = 7777;

// Only allow requests from this origin (where test.html is served)
const ALLOWED_ORIGIN = "http://127.0.0.1:5500";

const server = http.createServer((req, res) => {
  const origin = req.headers.origin;

  // Add CORS headers if the request origin is allowed
  if (origin === ALLOWED_ORIGIN) {
    res.setHeader("Access-Control-Allow-Origin", ALLOWED_ORIGIN);
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  }

  // Handle preflight OPTIONS request (needed for CORS POST requests)
  if (req.method === "OPTIONS") {
    res.writeHead(204); // No content
    res.end();
    return;
  }

  // Block requests from disallowed origins
  if (origin && origin !== ALLOWED_ORIGIN) {
    res.writeHead(403, { "Content-Type": "text/plain" });
    res.end("Forbidden: invalid origin");
    return;
  }
  
  if (req.method === "GET" && req.url === "/test/remote/actually-exists.js") {
    // Serve the secure JS module to the client
    res.writeHead(200, { "Content-Type": "application/javascript" });
    // The JavaScript module code to be served securely via POST
    res.end(`
      define("http://localhost:7777/test/remote/actually-exists.js", function(require, exports, module) {
        exports.message = "Hello from (http://localhost:7777/test/remote/actually-exists.js) via GET!";
      });
    `);
  } else {
    // Serve static files (like test.html or JS files)
    let filePath = req.url === "/" ? "/test.html" : req.url;
    const absPath = path.join(__dirname, filePath);
    fs.readFile(absPath, (err, data) => {
      if (err) {
        res.writeHead(404);
        res.end("Not found");
      } else {
        // Set correct content type based on file extension
        let contentType = "text/html";
        if (filePath.endsWith(".js")) contentType = "application/javascript";
        res.writeHead(200, { "Content-Type": contentType });
        res.end(data);
      }
    });
  }
});

// Start the Node.js server
server.listen(PORT , () => console.log(`Server running at http://localhost:${PORT }`));
