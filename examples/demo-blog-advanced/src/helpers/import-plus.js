/**
 * importPlus(path)
 *
 * A small helper that extends the native ES module `import()`
 * to also support non-JS assets like CSS and SVG.
 *
 * Why?
 * - Browsers natively allow only JS/ESM imports.
 * - Bundlers (Webpack, Vite, etc.) let you `import` CSS, SVG, JSON, etc.
 * - This helper makes development in a pure browser environment feel closer
 *   to the bundler experience.
 *
 * Behavior:
 * - `.css` → fetches the file and returns its contents as a string.
 * - `.svg` → fetches the file and returns its contents as a string.
 * - `.js` / `.mjs` → delegates to the native `import()`.
 * - fallback → loads any other file via `<script type="module">`
 *   and resolves with the created `<script>` element.
 *
 * Notes:
 * - Use together with `injectStyle` (for CSS) or `injectSVG` (for SVG).
 * - This is **not** a replacement for bundlers, only a lightweight polyfill
 *   for prototyping or running in dev with native modules.
 *
 * Example:
 *   import importPlus from "./helpers/import-plus.js";
 *
 *   // Load CSS into <head>
 *   importPlus("./styles.css").then(injectStyle);
 *
 *   // Load SVG into #logo
 *   importPlus("./logo.svg").then(svg => injectSVG(svg, "#logo"));
 *
 *   // Load JS module
 *   importPlus("./module.js").then(mod => mod.default());
 *
 * @param {string} path - The relative or absolute path to the asset or module
 * @returns {Promise<string|any|HTMLScriptElement>} 
 *   - CSS/SVG → string
 *   - JS/ESM → imported module object
 *   - fallback → <script> element
 */
export default async function importPlus(path) {
  // Case: CSS file → fetch text and return
  if (path.endsWith(".css")) {
    const res = await fetch(path);
    return await res.text();
  }

  // Case: SVG file → fetch text and return
  if (path.endsWith(".svg")) {
    const res = await fetch(path);
    return await res.text();
  }

  // Case: JS/ESM → real dynamic import
  if (path.endsWith(".js") || path.endsWith(".mjs")) {
    return import(path);
  }

  // Fallback: load anything else via <script type="module">
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = path;
    script.type = "module";
    script.onload = () => resolve(script);
    script.onerror = reject;
    document.head.appendChild(script);
  });
}
