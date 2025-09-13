import { useHash, makeUrl } from "./armors.js";
import { renderHome, renderDetail } from "./renderer.js";

/**
 * Main Router
 * - Decides which page to render based on the current URL
 */
function router() {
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
    renderHome();
  } else {
    // Render article detail page
    renderDetail(slug);
  }
}

/**
 * SPA Navigation
 * - Updates URL and triggers router without reloading the page
 */
function navigate(slug) {
  if (useHash) {
    // Update hash and call router
    window.location.hash = slug ? `#/${slug}` : '#/';
    router();
  } else {
    // Push new state into history API
    history.pushState({}, '', makeUrl(slug));
    router();
  }
}

export {
  router,
  navigate
};
