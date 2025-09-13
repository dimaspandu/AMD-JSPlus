import http from "http";
import fs from "fs";
import path from "path";
import { cleanUpCode } from "../compiler/lib/cleanUpCode.js";

export default function serve(DIRNAME, PORT = 8080) {
  http.createServer((req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");

    // Handle preflight OPTIONS request (needed for CORS POST requests)
    if (req.method === "OPTIONS") {
      res.writeHead(204); // No content
      res.end();
      return;
    }

    if (req.method === "POST" && req.url === "/remote/secure-module.js") {
      // Serve the secure JS module to the client
      res.writeHead(200, { "Content-Type": "application/javascript" });
      // The JavaScript module code to be served securely via POST
      res.end(cleanUpCode(`
        define("&/securely.mod", ["exports"], function(exports) {
          exports.secretMessage = "Hello from (&/securely.mod) via POST!";
        });
      `));
    } else {
      let requestedPath = req.url === "/" ? "/index.html" : req.url;

      // Prevent directory traversal
      let filePath = path.normalize(path.join(DIRNAME, requestedPath));
      if (!filePath.startsWith(DIRNAME)) {
        res.writeHead(403);
        return res.end("Forbidden");
      }

      const extname = String(path.extname(filePath)).toLowerCase();
      const mimeTypes = {
        ".html": "text/html",
        ".js": "application/javascript",
        ".css": "text/css",
        ".json": "application/json",
        ".png": "image/png",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".gif": "image/gif",
        ".svg": "image/svg+xml"
      };
      const contentType = mimeTypes[extname] || "application/octet-stream";

      fs.readFile(filePath, (error, content) => {
        if (error) {
          res.writeHead(404);
          res.end(`Not found: ${requestedPath}`);
        } else {
          res.writeHead(200, { "Content-Type": contentType });
          res.end(content);
        }
      });
    }
  }).listen(PORT);

  console.log(`Serving at http://localhost:${PORT}`);
}
