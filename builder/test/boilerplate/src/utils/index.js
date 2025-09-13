/**
 * Barrel file for utility functions.
 * 
 * This file re-exports commonly used utilities so they can
 * be imported from a single entry point instead of multiple files.
 *
 * Example:
 *   import { importPlus, injectStyle, injectSVG } from "./utils/index.js";
 *
 * This improves maintainability and keeps imports clean.
 */
export { default as importPlus } from "./import-plus.js";
export { default as injectStyle } from "./inject-style.js";
export { default as injectSVG } from "./inject-svg.js";