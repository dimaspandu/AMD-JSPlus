define("&/weapons.script", ["require", "module", "*"], function(require, module, { host }) {
  
  const armors = require(host + "/utils/armors.js/<HTTP>/&/armors.utils");
  const renderer = require(host + "/utils/renderer.js/<HTTP>/&/renderer.utils");

  /**
   * Main Router
   * - Decides which page to render based on the current URL
   */
  function router() {
    armors.sync(({ useHash }) => {
      let slug = '';

      if (useHash) {
        // Use hash fragment as route
        slug = window.location.hash.replace(/^#\//, '');
      } else {
        // Use path segment as route
        slug = window.location.pathname.slice(1);
      }

      if (!slug) {
        // No slug → render homepage
        renderer.sync(({ renderHome }) => renderHome());
      } else {
        // Render article detail page
        renderer.sync(({ renderDetail }) => renderDetail(slug));
      }
    });
  }

  /**
   * SPA Navigation
   * - Updates URL and triggers router without reloading the page
   */
  function navigate(slug) {
    armors.sync(({ useHash, makeUrl }) => {
      if (useHash) {
        // Update hash and call router
        window.location.hash = slug ? `#/${slug}` : '#/';
        router();
      } else {
        // Push new state into history API
        history.pushState({}, '', makeUrl(slug));
        router();
      }
    });
  }

  module.exports = {
    router,
    navigate
  };
});
