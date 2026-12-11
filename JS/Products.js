const ZakProducts = (() => {
  const FALLBACK_IMAGE = "assets/logo.png";
  let allProducts = [];
  let activeCategory = "All";
  let searchQuery = "";

  async function init() {
    const grid = document.getElementById("productsGrid");
    if (!grid) return;

    try {
      const response = await fetch("Data/Products.json");
      if (!response.ok) throw new Error("Failed to load product catalog.");
      allProducts = await response.json();

      renderCategoryFilters();
      renderProducts();
      bindSearch();
    } catch (error) {
      grid.dataset.count = "0";
      grid.innerHTML = `<div class="empty-state">Unable to load products right now. Please check <code>data/products.json</code>.</div>`;
    }
  }

  function renderCategoryFilters() {
    const filterContainer = document.getElementById("categoryFilters");
    if (!filterContainer) return;

    const categories = ["All", ...new Set(allProducts.map((item) => item.category))];

    filterContainer.innerHTML = categories
      .map(
        (category) => `
        <button
          type="button"
          class="filter-pill ${category === activeCategory ? "active" : ""}"
          data-category="${category}">
          ${category}
        </button>`
      )
      .join("");

    filterContainer.querySelectorAll(".filter-pill").forEach((pill) => {
      pill.addEventListener("click", () => {
        activeCategory = pill.dataset.category;
        filterContainer.querySelectorAll(".filter-pill").forEach((p) => p.classList.remove("active"));
        pill.classList.add("active");
        renderProducts();
      });
    });
  }

  function bindSearch() {
    const searchInput = document.getElementById("productSearchInput");
    if (!searchInput) return;

    searchInput.addEventListener("input", (e) => {
      searchQuery = e.target.value.toLowerCase().trim();
      renderProducts();
    });
  }

  function renderProducts() {
    const grid = document.getElementById("productsGrid");
    if (!grid) return;

    const filtered = allProducts.filter((product) => {
      const matchesCategory = activeCategory === "All" || product.category === activeCategory;
      const benefitsText = Array.isArray(product.benefits) ? product.benefits.join(" ") : "";
      const searchableText = `${product.name} ${product.tagline} ${product.category} ${product.packSize} ${benefitsText}`.toLowerCase();
      const matchesQuery = !searchQuery || searchableText.includes(searchQuery);
      return matchesCategory && matchesQuery;
    });

    grid.dataset.count = String(filtered.length);

    if (filtered.length === 0) {
      grid.innerHTML = `<div class="empty-state">No products matched your filter. Try another category or keyword.</div>`;
      return;
    }

    grid.innerHTML = filtered
      .map((product) => {
        const imgSrc = product.image && product.image.trim() ? product.image.trim() : FALLBACK_IMAGE;
        const isInitialFallback = imgSrc === FALLBACK_IMAGE;
        const benefitsList = Array.isArray(product.benefits) ? product.benefits : [];

        return `
        <article class="product-card">
          <div>
            <div class="product-image-wrap">
              <img
                src="${imgSrc}"
                alt="${product.name}"
                class="product-image ${isInitialFallback ? "is-fallback" : ""}"
                loading="lazy"
                onerror="this.onerror=null; this.src='${FALLBACK_IMAGE}'; this.classList.add('is-fallback');"
              />
              <span class="product-category-badge">${product.category}</span>
            </div>

            <div class="product-body">
              <span class="product-pack">${product.packSize}</span>
              <h3>${product.name}</h3>
              <p class="product-tagline">${product.tagline}</p>
              <ul class="product-benefits">
                ${benefitsList.map((benefit) => `<li>${benefit}</li>`).join("")}
              </ul>
            </div>
          </div>

          <div class="product-card-footer">
            <button type="button" class="btn btn-primary btn-full inquire-btn" data-product-id="${product.id}">
              Inquire on WhatsApp
            </button>
          </div>
        </article>`;
      })
      .join("");

    grid.querySelectorAll(".inquire-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const product = allProducts.find((item) => item.id === btn.dataset.productId);
        if (!product) return;

        const message = [
          `I am interested in *${product.name}* (${product.category} — ${product.packSize}).`,
          "Please share product specifications, pricing, and availability."
        ].join("\n");

        ZakStorage.openWhatsApp(message);
      });
    });
  }

  return {
    init
  };
})();