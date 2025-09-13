define("&/armors.utils", ["module"], function(module) {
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

  module.exports = {
    useHash,
    makeUrl
  };
});
