/**********************************************
 * Remote module simulations for JS+ AMD Test *
 **********************************************/

/**
 * Module ID: &/test/remote.js
 * 
 * This module simulates a remote module.
 * - `called` is a flag indicating whether this module has been executed.
 * - `render` is a function that logs a message to the console.
 * 
 * Important: JS+ AMD caches modules by their **module ID**.
 * So if this module is required multiple times using the same module ID,
 * the same instance is returned (singleton behavior).
 */
define("&/test/remote.js", ["module"], function(module) {
  module.exports = {
    called: false, // Initial state; will be updated externally when this module is used
    render: (message = "It's supposed to be remote!") => {
      console.log(message); // Outputs message to console
    }
  };
});

/**
 * Module ID: &/test/literally-remote.js
 * 
 * Even though this module may point to the same physical file as &/test/remote.js,
 * it uses a different **module ID**. JS+ AMD treats it as a completely separate module instance.
 * Therefore, `called` will remain false until this specific module ID is executed.
 */
define("&/test/literally-remote.js", ["module"], function(module) {
  module.exports = {
    called: false, // Independent from &/test/remote.js
    render: (message = "It's supposed to be remote!") => {
      console.log(message); // Outputs message to console
    }
  };
});
