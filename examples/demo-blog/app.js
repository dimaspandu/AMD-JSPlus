define(["require", "*"], function (require, { host }) {
  // Load weapons script and CSS before running the app
  require(host + "/utils/weapons.js/<HTTP>/&/weapons.script").sync([
    require(host + "/app.css/<HTTP>/")
  ], function ({ useHash, router, navigate }) {
    
    /**
     * Utility: Execute callback when DOM is ready
     */
    function onReady(callback) {
      if (document.readyState === "complete" || document.readyState === "interactive") {
        // If DOM is already ready, run callback asynchronously
        setTimeout(callback, 0);
      } else {
        // Otherwise, wait for DOMContentLoaded event
        document.addEventListener("DOMContentLoaded", callback, false);
      }
    }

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
  });
});
