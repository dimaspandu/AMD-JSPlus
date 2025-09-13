import $addToCart from "./utils/$add-to-cart.js";

import("./app.css");

import("./resources/rpc.js").then(({ getAllProducts }) => {
  const products = getAllProducts();

  // Keep both the full list and a filtered list
  let allProducts = products;
  let filteredProducts = products;

  let currentIndex = 0;
  const pageSize = 10;

  const ProductList = document.getElementById("product-list");
  const LoadMoreContainer = document.getElementById("load-more-container");
  const SearchInput = document.getElementById("search-input");

  // --- Wrap search input for clear icon ---
  const SearchWrapper = document.createElement("div");
  SearchWrapper.className = "search-wrapper";
  SearchInput.parentNode.insertBefore(SearchWrapper, SearchInput);
  SearchWrapper.appendChild(SearchInput);

  // Create SVG clear icon
  const SearchClear = document.createElement("span");
  SearchClear.id = "search-clear";
  SearchClear.innerHTML = `
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M20.7457 3.32851C20.3552 2.93798 19.722 2.93798 19.3315 3.32851L12.0371 10.6229L4.74275 3.32851C4.35223 2.93798 3.71906 2.93798 3.32854 3.32851C2.93801 3.71903 2.93801 4.3522 3.32854 4.74272L10.6229 12.0371L3.32856 19.3314C2.93803 19.722 2.93803 20.3551 3.32856 20.7457C3.71908 21.1362 4.35225 21.1362 4.74277 20.7457L12.0371 13.4513L19.3315 20.7457C19.722 21.1362 20.3552 21.1362 20.7457 20.7457C21.1362 20.3551 21.1362 19.722 20.7457 19.3315L13.4513 12.0371L20.7457 4.74272C21.1362 4.3522 21.1362 3.71903 20.7457 3.32851Z" fill="#0F0F0F"/>
  </svg>`;
  SearchWrapper.appendChild(SearchClear);

  // --- Render next batch of products ---
  const LoadMoreBtn = document.createElement("button");
  LoadMoreBtn.textContent = "Load More";
  LoadMoreBtn.className = "load-more-btn";

  function renderNext() {
    const nextProducts = filteredProducts.slice(currentIndex, currentIndex + pageSize);
    nextProducts.forEach(p => {
      const Div = document.createElement("div");
      Div.className = "product";

      const Strong = document.createElement("strong");
      Strong.textContent = p.name;
      Strong.setAttribute("title", p.name);

      const Price = document.createElement("div");
      Price.className = "price";
      Price.textContent = `$${p.price}`;

      const Btn = document.createElement("button");
      Btn.textContent = "Add to Cart";
      Btn.addEventListener("click", () => $addToCart(p));

      Div.appendChild(Strong);
      Div.appendChild(Price);
      Div.appendChild(Btn);

      ProductList.appendChild(Div);
    });

    currentIndex += nextProducts.length;

    LoadMoreBtn.style.display = currentIndex >= filteredProducts.length ? "none" : "inline-block";
  }

  // --- Reset rendering on search ---
  function renderFromStart() {
    ProductList.innerHTML = "";
    currentIndex = 0;
    renderNext();
  }

  // --- Apply search filter ---
  function applySearch() {
    const query = SearchInput.value.toLowerCase();
    filteredProducts = allProducts.filter(p =>
      p.name.toLowerCase().includes(query)
    );
    renderFromStart();

    // Show/hide clear icon
    SearchClear.style.display = SearchInput.value.length > 0 ? "block" : "none";
  }

  // --- Clear search ---
  SearchClear.addEventListener("click", () => {
    SearchInput.value = "";
    applySearch();
    SearchInput.focus();
  });

  // Event listeners
  SearchInput.addEventListener("input", applySearch);
  LoadMoreBtn.addEventListener("click", renderNext);
  LoadMoreContainer.appendChild(LoadMoreBtn);

  // Initial render
  renderNext();
});
