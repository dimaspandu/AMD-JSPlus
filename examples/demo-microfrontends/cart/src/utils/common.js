import cart from "../models/cart.js";

// --- Remote "Update Recommendations" call ---
function $updateRecommendations(product) {
  import("http://localhost:4003/resources/rpc.js")
    .namespace("&/recommendations-service/resources/rpc.js")
    .then(({ updateRecommendations }) => updateRecommendations(product));
}

// --- Remote "Reset Recommendations" call ---
function $resetRecommendations(callback = () => {}) {
  import("http://localhost:4003/resources/rpc.js")
    .namespace("&/recommendations-service/resources/rpc.js")
    .then(({ resetRecommendations }) => {
      resetRecommendations();
      callback();
    });
}

function removeFromCart(index) {
  cart.splice(index, 1);
  
  if (cart.length > 0) {
    const lastIndex = cart.length - 1;
    $updateRecommendations(cart[lastIndex]);
  } else {
    $resetRecommendations();
  }

  renderCounter();
  renderCart();
};

function showPaymentSuccess() {
  const SuccessEl = document.getElementById("payment-success");

  if (!SuccessEl) {
    return;
  }

  SuccessEl.style.display = "flex";
  
  $resetRecommendations(() =>
    setTimeout(() => {
      SuccessEl.style.display = "none";
      cart.length = 0;
      renderCounter();
      renderCart();
    }, 1500)
  );
};

function renderCounter() {
  const Counter = document.getElementById("counter");

  if (Counter) {
    if (cart.length > 0) {
      Counter.innerHTML = `${` `}(${cart.length})`;
    } else {
      Counter.innerText = "";
    }
  }
}

function renderCart() {
  const CartList = document.getElementById("cart-items");
  const EmptyEl = document.getElementById("cart-empty");
  const SummaryEl = document.getElementById("cart-summary");
  const TotalEl = document.getElementById("cart-total-price");
  const CheckoutBtn = document.getElementById("checkout-btn");

  if (!CartList) {
    return;
  }

  CartList.innerHTML = "";

  if (cart.length === 0) {
    if (EmptyEl) {
      EmptyEl.style.display = "block";
    }
    if (SummaryEl) {
      SummaryEl.style.display = "none";
    }
    if (CheckoutBtn) {
      CheckoutBtn.style.display = "none";
    }
    return;
  }

  if (EmptyEl) {
    EmptyEl.style.display = "none";
  }
  if (SummaryEl) {
    SummaryEl.style.display = "flex";
  }
  if (CheckoutBtn) {
    CheckoutBtn.style.display = "block";
  }

  let total = 0;

  cart.forEach((product, index) => {
    total += product.price || 0;

    const li = document.createElement("li");

    li.innerHTML = `
      <div class="cart-info">
        <figure>
          <img 
            class="cart-thumb" 
            src="https://picsum.photos/seed/${encodeURIComponent(product.name)}/100/100" 
            alt="${product.name}" 
          />
        </figure>
        <div class="cart-texts">
          <span class="cart-name">${product.name}</span>
          <span class="cart-price">$${(product.price || 0).toFixed(2)}</span>
        </div>
      </div>
      <button class="remove-btn">Remove</button>
    `;

    li.querySelector(".remove-btn").addEventListener("click", () => {
      removeFromCart(index);
    });

    CartList.appendChild(li);
  });

  if (TotalEl) {
    TotalEl.textContent = `$${total.toFixed(2)}`;
  }

  if (CheckoutBtn) {
    CheckoutBtn.onclick = () => {
      const modal = document.getElementById("checkout-modal");
      if (!modal) {
        return;
      }
      modal.style.display = "flex";

      const cancelBtn = document.getElementById("cancel-btn");
      const confirmBtn = document.getElementById("confirm-btn");

      cancelBtn.onclick = () => {
        modal.style.display = "none";
      };

      confirmBtn.onclick = () => {
        modal.style.display = "none";
        showPaymentSuccess();
      };
    };
  }
};

export {
  $updateRecommendations,
  renderCounter,
  renderCart
};