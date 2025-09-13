// Remote greetings module
// -----------------------------------------------------------
// This module simulates a remote file that can be loaded
// asynchronously over HTTP. It simply exports a string message.
// In index.js, this module is consumed with a renderer to display
// a message on the page.

define("./test/remote/greetings.js", ["exports"], function(exports) {
  exports.message = "[REMOTE -> ./test/remote/greetings.js]: I'm a remote message!";
});
