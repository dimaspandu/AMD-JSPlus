import http from "http";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { dirname } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const PORT = 5600;

const mimeTypes = {
  ".html": "text/html",
  ".js": "application/javascript",
  ".css": "text/css",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".json": "application/json",
};

const server = http.createServer((req, res) => {
  let filePath = req.url;

  if (filePath === "/") {
    filePath = "/index.html";
  }

  const ext = path.extname(filePath);
  let absPath = path.join(__dirname, filePath);

  if (!fs.existsSync(absPath) || !ext) {
    absPath = path.join(__dirname, "index.html");
  }

  fs.readFile(absPath, (err, data) => {
    if (err) {
      res.writeHead(500);
      res.end("Internal Server Error");
    } else {
      const contentType = mimeTypes[ext] || "text/html";
      res.writeHead(200, { "Content-Type": contentType });
      res.end(data);
    }
  });
});

server.listen(PORT, () =>
  console.log(`Server running at http://localhost:${PORT}`)
);
