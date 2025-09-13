// Second step in sequential loading demo
// ---------------------------------------
// Another message exporter for demonstration purposes.

define("./test/remote/sequential/second.js", function(require, exports, module) {
  exports.message = "[SEQUENTIAL]: I'm the second messenger!";
});
