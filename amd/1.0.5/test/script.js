/**********************************************
 * /test/script.js and related helper module
 * 
 * Demonstrates a small AMD module with:
 * - a helper function module "burden"
 * - a main script module "&/test/script.js"
 * 
 * Shows how modules can execute side effects and export values.
 **********************************************/

/**
 * Helper module: "burden"
 * 
 * Returns a function that logs a message when called.
 * This is intended to be executed automatically by another module.
 */
define("burden", function() {
  return function() {
    console.log("Called automatically when `&/test/script.js` loaded!");
  };
});

/**
 * Main module: "&/test/script.js"
 * 
 * - Depends on the "burden" module.
 * - Executes its function immediately to produce a side effect.
 * - Exports a secretMessage for use by other modules.
 * 
 * Notes:
 * - Side effects (console.log) happen as soon as the module is required.
 * - Exports allow other modules or callbacks (like `sync`) to access data.
 */
define("&/test/script.mod", function(require, exports) {
  // Load the "burden" helper module
  const burden = require("burden");
  
  // Execute the helper function immediately
  burden();

  // Export some data for external use
  exports.secretMessage = "There's nothing here!";
});
