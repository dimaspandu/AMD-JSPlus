// Import polyfills and helpers.
// - importPlus → extends native `import()` to support CSS/SVG by fetching them as text
// - injectStyle → injects CSS into the DOM
import { importPlus, injectStyle } from "./helpers/index.js";

// Load and inject CSS dynamically via importPlus + injectStyle
importPlus("./app.css").then(injectStyle);

import { useHash, onReady } from "./utils/armors.js";
import { router, navigate } from "./utils/weapons.js";

onReady(function () {
  /**
   * Global click listener for SPA navigation
   * - Intercepts anchor tag clicks
   * - Prevents full page reload and uses SPA navigate instead
   */
  document.addEventListener("click", function (e) {
    const link = e.target.closest ? e.target.closest("a") : (function (el) {
      // Fallback for older browsers without Element.closest()
      while (el && el.nodeType === 1) {
        if (el.tagName && el.tagName.toLowerCase() === "a") return el;
        el = el.parentNode;
      }
      return null;
    })(e.target);

    if (!link) return;

    const href = link.getAttribute("href");
    if (!href) return;

    if (useHash && href.indexOf("#/") === 0) {
      // Hash-based navigation
      e.preventDefault();
      navigate(href.replace(/^#\//, ""));
    } else if (!useHash && href.indexOf("/") === 0) {
      // History API-based navigation
      e.preventDefault();
      navigate(href.slice(1));
    }
  }, false);

  // Listen for router changes (hashchange or popstate)
  window.addEventListener(useHash ? "hashchange" : "popstate", router, false);

  // Initial route rendering
  router();
});
