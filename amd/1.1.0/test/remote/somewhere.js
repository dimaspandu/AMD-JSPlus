/**********************************************
 * ./test/remote/somewhere.js
 *
 * Example of a remote AMD module for JS+ testing.
 * This module has no dependencies and executes immediately
 * when required. Instead of exporting a value, it performs
 * a side effect by rendering a message to the page.
 **********************************************/

define(function(require) {
  const renderer = require("./renderer.js").default;

  // Render a message as soon as the module loads
  renderer("p", "[REMOTE -> ./test/remote/somewhere.js]: You alright, Mate?");
});
