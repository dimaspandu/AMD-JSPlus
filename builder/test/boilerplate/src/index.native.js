// Import polyfills and helpers.
// - importPlus → extends native `import()` to support CSS/SVG by fetching them as text
// - injectStyle → injects CSS into the DOM
// - injectSVG → injects SVG markup into a target element
import { importPlus, injectStyle, injectSVG } from "./utils/index.js";

// Load and inject CSS dynamically via importPlus + injectStyle
importPlus("./index.css").then(injectStyle);

// Load and inject SVG dynamically into #logo
importPlus("./assets/logo.svg").then(svg => injectSVG(svg, "#logo"));

// Import regular JS modules (constants and services).
import { greetings } from "./constants/message.js";
import { getUser, updateUser } from "./services/rpc.js";

// Load and inject a remote CSS file
importPlus("./remotes/somewhere.css").then(injectStyle);

// Example usage of imported data and functions.
console.log(greetings);
const user = getUser("vegeta");
updateUser(user, "power", 120000000000);

// Dynamic import of a JS module works natively for real JS files.
import("./remotes/rpc.js").then(({ deleteUser }) => {
  deleteUser("broly");
});
