import showSnackbar from "./show-snackbar.js";

// --- Remote "Add to Cart" call ---
export default function $addToCart(product) {
  import("http://localhost:4002/resources/rpc.js")
    .namespace("&/cart-service/resources/rpc.js")
    .then(({ addToCart }) => {
      addToCart(product);
      showSnackbar(`Added "${product.name}" to cart!`, "success");
    })
    .catch(() => {
      showSnackbar(`Failed to add "${product.name}" to cart`, "error");
    });
}