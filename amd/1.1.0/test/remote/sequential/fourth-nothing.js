// Special "no export" module
// -------------------------------------------------
// This module demonstrates a case where a file executes
// code (side effect) but does not export anything.
// In the sequential loading demo, its slot is skipped
// when destructuring Promise.all results.

define(function(require) {
  const renderer = require("./renderer.js").default;
  const message =
    "[SEQUENTIAL-NOTHING]: I'm actually the fourth messenger. " +
    "However, I don't export anything! My effect is immediate.";

  renderer("p", message);
});
