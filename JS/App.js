document.addEventListener("DOMContentLoaded", () => {
  const FALLBACK_IMAGE = "Assets/Logo.png";
  let cartCloseTimer = null;

  ZakStorage.initVisitorModal();
  ZakNavigation.init();
  ZakProducts.init();

  /* ==================== CART DRAWER & VISITOR DETAILS UI ==================== */
  const openCartBtn = document.getElementById("openCartBtn");
  const closeCartBtn = document.getElementById("closeCartBtn");
  const editVisitorBtn = document.getElementById("editVisitorBtn");
  const cartModal = document.getElementById("cartModal");
  const cartItemsContainer = document.getElementById("cartItemsContainer");
  const cartDrawerSubtitle = document.getElementById("cartDrawerSubtitle");
  const cartDrawerFooter = document.getElementById("cartDrawerFooter");
  const sendCartWhatsappBtn = document.getElementById("sendCartWhatsappBtn");

  function renderCartDrawer() {
    if (!cartItemsContainer || !cartDrawerSubtitle || !cartDrawerFooter) return;

    const items = ZakStorage.getCart();
    const totalCount = ZakStorage.getCartCount();

    cartDrawerSubtitle.textContent =
      totalCount === 1 ? "1 item selected" : `${totalCount} items selected`;

    if (items.length === 0) {
      cartDrawerFooter.hidden = true;
      cartItemsContainer.innerHTML = `
        <div class="cart-empty-state">
          <h3>Your Inquiry Cart is Empty</h3>
          <p>Tap any product in our catalog to view details and add items to your inquiry list.</p>
          <button type="button" id="browseProductsFromCartBtn" class="btn btn-primary">
            Browse Products
          </button>
        </div>`;

      const browseBtn = document.getElementById("browseProductsFromCartBtn");
      if (browseBtn) {
        browseBtn.addEventListener("click", () => {
          closeCartDrawer();
          ZakNavigation.switchTab("products");
        });
      }
      return;
    }

    cartDrawerFooter.hidden = false;
    cartItemsContainer.innerHTML = items
      .map((item) => {
        const imgSrc = item.image && item.image.trim() ? item.image.trim() : FALLBACK_IMAGE;
        const isFallback = imgSrc === FALLBACK_IMAGE;

        return `
        <div class="cart-item-row">
          <img
            src="${imgSrc}"
            alt="${item.name}"
            class="cart-item-thumb ${isFallback ? "is-fallback" : ""}"
            onerror="this.onerror=null; this.src='${FALLBACK_IMAGE}'; this.classList.add('is-fallback');"
          />
          <div class="cart-item-info">
            <h4>${item.name}</h4>
            <span class="cart-item-meta">${item.category} &bull; ${item.packSize}</span>
            <div class="cart-item-controls">
              <div class="cart-qty-box">
                <button type="button" class="cart-qty-btn" data-action="decrease" data-id="${item.id}" aria-label="Decrease quantity">&minus;</button>
                <span class="cart-qty-num">${item.quantity}</span>
                <button type="button" class="cart-qty-btn" data-action="increase" data-id="${item.id}" aria-label="Increase quantity">&plus;</button>
              </div>
              <button type="button" class="cart-remove-btn" data-action="remove" data-id="${item.id}">
                Remove
              </button>
            </div>
          </div>
        </div>`;
      })
      .join("");

    cartItemsContainer.querySelectorAll("[data-action]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const { action, id } = btn.dataset;
        if (action === "increase") {
          ZakStorage.updateCartQuantity(id, 1);
        } else if (action === "decrease") {
          ZakStorage.updateCartQuantity(id, -1);
        } else if (action === "remove") {
          ZakStorage.removeFromCart(id);
        }
      });
    });
  }

  function openCartDrawer() {
    if (!cartModal) return;

    if (cartCloseTimer) {
      clearTimeout(cartCloseTimer);
      cartCloseTimer = null;
    }

    renderCartDrawer();
    cartModal.classList.remove("is-closing", "is-opening");
    cartModal.hidden = false;
    void cartModal.offsetWidth;
    cartModal.classList.add("is-opening");
  }

  function closeCartDrawer() {
    if (!cartModal || cartModal.hidden || cartModal.classList.contains("is-closing")) return;

    cartModal.classList.remove("is-opening");
    void cartModal.offsetWidth;
    cartModal.classList.add("is-closing");

    cartCloseTimer = setTimeout(() => {
      cartModal.hidden = true;
      cartModal.classList.remove("is-closing");
      cartCloseTimer = null;
    }, 350);
  }

  ZakStorage.onCartChange(renderCartDrawer);

  if (openCartBtn) {
    openCartBtn.addEventListener("click", openCartDrawer);
  }

  if (closeCartBtn) {
    closeCartBtn.addEventListener("click", closeCartDrawer);
  }

  if (editVisitorBtn) {
    editVisitorBtn.addEventListener("click", () => {
      ZakStorage.openVisitorModal({ isCartInquiry: false });
    });
  }

  if (cartModal) {
    cartModal.addEventListener("click", (e) => {
      if (e.target === cartModal) closeCartDrawer();
    });
  }

  if (sendCartWhatsappBtn) {
    sendCartWhatsappBtn.addEventListener("click", () => {
      ZakStorage.sendCartWhatsApp();
    });
  }

  document.addEventListener("keydown", (e) => {
    const visitorModal = document.getElementById("visitorModal");
    if (e.key === "Escape" && cartModal && !cartModal.hidden && (!visitorModal || visitorModal.hidden)) {
      closeCartDrawer();
    }
  });

  /* ==================== EXISTING WHATSAPP CTAs ==================== */
  const heroWhatsappBtn = document.getElementById("heroWhatsappBtn");
  if (heroWhatsappBtn) {
    heroWhatsappBtn.addEventListener("click", () => {
      ZakStorage.openWhatsApp("I visited your website and would like to explore Zak Agro Nutrition products.");
    });
  }

  const contactForm = document.getElementById("whatsappContactForm");
  if (contactForm) {
    contactForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("contactName").value.trim();
      const location = document.getElementById("contactLocation").value.trim();
      const topic = document.getElementById("contactTopic").value;
      const msg = document.getElementById("contactMessage").value.trim();

      if (name && location) {
        ZakStorage.saveVisitor(name, location);
      }

      const formattedBody = [
        `*Inquiry Type:* ${topic}`,
        `*Details:* ${msg}`
      ].join("\n");

      ZakStorage.openWhatsApp(formattedBody);
    });
  }

  const quickDirectBtn = document.getElementById("quickDirectWhatsappBtn");
  if (quickDirectBtn) {
    quickDirectBtn.addEventListener("click", () => {
      ZakStorage.openWhatsApp("I would like to connect with the Zak Agro Nutrition trade desk.");
    });
  }

  const aboutWhatsappBtn = document.getElementById("aboutWhatsappBtn");
  if (aboutWhatsappBtn) {
    aboutWhatsappBtn.addEventListener("click", () => {
      ZakStorage.openWhatsApp("I would like to know more about Zak Agro Nutrition and schedule a discussion.");
    });
  }
});