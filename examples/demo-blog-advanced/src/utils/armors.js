/**
 * Mode detection:
 * - Hash mode is used when running locally (file:// or .html file)
 * - Otherwise, use History API mode
 */
const useHash = window.location.protocol === 'file:' || window.location.pathname.endsWith('.html');

/**
 * Build a proper URL depending on the routing mode
 */
function makeUrl(slug) {
  if (useHash) {
    return slug ? `#/${slug}` : '#/';
  }
  return slug ? `/${slug}` : '/';
}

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

export {
  useHash,
  makeUrl,
  onReady
};
