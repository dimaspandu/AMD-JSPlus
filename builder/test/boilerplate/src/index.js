// Import CSS and SVG as modules. In bundler environments,
// non-JS assets like CSS and SVG can be directly imported and will be transformed
// into strings or data URLs during the build.
import style from "./index.css";
import logo from "./assets/logo.svg";

// Import regular JavaScript modules (constants and services).
import { greetings } from "./constants/message.js";
import { getUser, updateUser } from "./services/rpc.js";

// Inject the imported CSS string into the DOM via a <style> tag.
const styleElement = document.createElement("style");
styleElement.innerText = style;
document.head.appendChild(styleElement);

// Inject the imported SVG string into the #logo element.
const figureElement = document.getElementById("logo");
figureElement.innerHTML = logo;

// Example of dynamic import for CSS. In most bundlers, this creates a lazy-loaded chunk.
// The CSS will be processed by the bundler's loader and applied automatically.
import("./remotes/somewhere.css");

// Example usage of imported data and functions.
console.log(greetings);
const user = getUser("vegeta");
updateUser(user, "power", 120000000000);

// Example of dynamic import for JS modules. This loads the remote RPC module
// only when needed and destructures the `deleteUser` function from it.
import("./remotes/rpc.js").then(({ deleteUser }) => {
  deleteUser("broly");
});
