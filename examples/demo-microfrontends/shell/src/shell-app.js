import { loadMicrofrontend, runApp } from "./orchestrator.js";

// --- Load microfrontends: DEV ---
const loadProductHTML = loadMicrofrontend("http://localhost:4001", "products");
const loadProductScript = import("http://localhost:4001/products-app.js").namespace("&/products-service/products-app.js");
const loadRecommendationsHTML = loadMicrofrontend("http://localhost:4003", "recommendations");
const loadRecommendationsScript = import("http://localhost:4003/recommendations-app.js").namespace("&/recommendations-service/recommendations-app.js");
const loadCartHTML = loadMicrofrontend("http://localhost:4002", "cart");
const loadCartScript = import("http://localhost:4002/cart-app.js").namespace("&/cart-service/cart-app.js");

Promise
  .all([
    loadProductHTML,
    loadProductScript,
    loadRecommendationsHTML,
    loadRecommendationsScript,
    loadCartHTML,
    loadCartScript
  ])
  .then(() => runApp());

// --- Load microfrontends: PROD ---
// const loadProductHTML = loadMicrofrontend("https://amdmicrofrontendsproducts.netlify.app", "products");
// const loadProductScript = import("https://amdmicrofrontendsproducts.netlify.app/products-app.js").namespace("&/products-service/products-app.js");
// const loadRecommendationsHTML = loadMicrofrontend("https://amdmicrofrontendsrecommendations.netlify.app", "recommendations");
// const loadRecommendationsScript = import("https://amdmicrofrontendsrecommendations.netlify.app/recommendations-app.js").namespace("&/recommendations-service/recommendations-app.js");
// const loadCartHTML = loadMicrofrontend("https://amdmicrofrontendscart.netlify.app", "cart");
// const loadCartScript = import("https://amdmicrofrontendscart.netlify.app/cart-app.js").namespace("&/cart-service/cart-app.js");

// Promise
//   .all([
//     loadProductHTML,
//     loadProductScript,
//     loadRecommendationsHTML,
//     loadRecommendationsScript,
//     loadCartHTML,
//     loadCartScript
//   ])
//   .then(() => runApp());