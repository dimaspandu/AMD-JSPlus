// First step in sequential loading demo
// --------------------------------------
// This module exports a message string. It is used
// in both Promise.all and sync-style sequential loading.

define("./test/remote/sequential/first.js", function(require, exports, module) {
  exports.message = "[SEQUENTIAL]: I'm the first messenger!";
});
