import getRecommendations from "../utils/getRecommendations.js";

// Function to update the recommendations box based on the added product
function updateRecommendations(product) {
  const RecBox = document.getElementById("rec-box");

  if (RecBox) {
    const recommendations = getRecommendations(product);

    RecBox.innerHTML = `
      <div class="rec-title">
        Because you added${` `}<strong>${product.name}</strong>,${` `}we recommend:
      </div>
      <div class="rec-list">
        ${recommendations.map(item => `<div class="rec-item ${item.type || ""}">${item.name}</div>`).join("")}
      </div>
    `;
  }
}

export default updateRecommendations;

// --- Test helper: fill recommendations with dummy products ---
function testDummyRecommendations() {
  const TestBtn = document.getElementById("test-btn-rec");
  document.body.removeChild(TestBtn);

  import("http://localhost:4001/resources/rpc.js")
    .namespace("&/products-service/resources/rpc.js")
    .then(({ getAllProducts }) => {
      getAllProducts().forEach((p, index) => {
        setTimeout(() => updateRecommendations(p), index * 1000);
      });
    });
}

window.inRecommendations = window.location.origin === "http://localhost:4003" || window.location.origin === "https://amdmicrofrontendsrecommendations.netlify.app";;
window.testDummyRecommendations = testDummyRecommendations;

if (!window.inOrchestration && window.inRecommendations) {
  import("http://localhost:4001/resources/rpc.js").then(() => {
    const TestBtn = document.createElement("button");
    TestBtn.textContent = "Test Recommendations";
    TestBtn.className = "test-btn";
    TestBtn.setAttribute("id", "test-btn-rec");
    TestBtn.onclick = testDummyRecommendations;
    document.body.appendChild(TestBtn);
  });
}
