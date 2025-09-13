import cart from "../models/cart.js";
import {
  $updateRecommendations,
  renderCounter,
  renderCart
} from "../utils/common.js";

function addToCart(product) {
  cart.push(product);
  
  renderCounter();
  renderCart();

  // Call remote updateRecommendations
  $updateRecommendations(product);
}

// --- Initial render ---
renderCart();

export { addToCart };

// --- Test helper: fill cart with dummy data ---
function addDummyData() {
  import("http://localhost:4001/resources/rpc.js")
    .namespace("&/products-service/resources/rpc.js")
    .then(({ getAllProducts }) => {
      getAllProducts().forEach((p, index) => {
        setTimeout(() => addToCart(p), index * 1000);
      });
    });

  return true;
}

window.inCart = window.location.origin === "http://localhost:4002" || window.location.origin === "https://amdmicrofrontendscart.netlify.app";
window.addDummyData = addDummyData;

if (!window.inOrchestration && window.inCart) {
  import("http://localhost:4001/resources/rpc.js").then(() => {
    const TestBtn = document.createElement("button");
    TestBtn.textContent = "Test Add Data";
    TestBtn.className = "test-btn";
    TestBtn.setAttribute("id", "test-btn-cart");
    TestBtn.onclick = addDummyData;
    const CartEmptyDiv = document.getElementById("cart-empty");
    CartEmptyDiv.appendChild(TestBtn);
  });
}
