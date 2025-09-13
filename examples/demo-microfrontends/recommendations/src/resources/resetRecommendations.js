export default function resetRecommendations() {
  const RecBox = document.getElementById("rec-box");

  if (RecBox) {
    RecBox.innerText = `Select a product to see recommendations`;
  }
}