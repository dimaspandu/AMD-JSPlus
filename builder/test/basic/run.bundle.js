import path, { dirname } from "path";
import { fileURLToPath } from "url";
import builder from "../../index.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const resolver = filePath => path.resolve(__dirname, filePath);

builder({
  entryFile: resolver("./src/index.js"),
  outputDirectory:  resolver("./dist")
});