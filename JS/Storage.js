const ZakStorage = (() => {
  // Replace with your active WhatsApp Business number (country code + number, no '+' or spaces)
  const WHATSAPP_NUMBER = "919876543210";
  const VISITOR_STORAGE_KEY = "zak_agro_visitor_v1";
  const CART_STORAGE_KEY = "zak_agro_cart_v1";
  const cartListeners = [];

  function getVisitor() {
    try {
      const raw = localStorage.getItem(VISITOR_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function saveVisitor(name, location) {
    const cleanData = {
      name: name.trim(),
      location: location.trim(),
      savedAt: new Date().toISOString()
    };
    localStorage.setItem(VISITOR_STORAGE_KEY, JSON.stringify(cleanData));
    updateVisitorUI(cleanData);
    return cleanData;
  }

  function updateVisitorUI(visitor) {
    const contactNameEl = document.getElementById("contactName");
    const contactLocationEl = document.getElementById("contactLocation");

    if (visitor && visitor.name) {
      if (contactNameEl && !contactNameEl.value) {
        contactNameEl.value = visitor.name;
      }
      if (contactLocationEl && !contactLocationEl.value) {
        contactLocationEl.value = visitor.location;
      }
    }
  }

  /* ==================== CART LOCALSTORAGE MANAGEMENT ==================== */
  function getCart() {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveCart(items) {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    updateCartBadge(true);
    cartListeners.forEach((listener) => listener(items));
  }

  function addToCart(product, quantity = 1) {
    if (!product || !product.id) return;
    const qtyToAdd = Math.max(1, parseInt(quantity, 10) || 1);
    const cart = getCart();
    const existingIndex = cart.findIndex((item) => item.id === product.id);

    if (existingIndex > -1) {
      cart[existingIndex].quantity += qtyToAdd;
    } else {
      cart.push({
        id: product.id,
        name: product.name,
        category: product.category,
        packSize: product.packSize,
        image: product.image || "Assets/Logo.png",
        quantity: qtyToAdd
      });
    }

    saveCart(cart);
  }

  function updateCartQuantity(productId, delta) {
    const cart = getCart();
    const index = cart.findIndex((item) => item.id === productId);
    if (index === -1) return;

    const nextQty = cart[index].quantity + delta;
    if (nextQty <= 0) {
      cart.splice(index, 1);
    } else {
      cart[index].quantity = nextQty;
    }

    saveCart(cart);
  }

  function removeFromCart(productId) {
    const updated = getCart().filter((item) => item.id !== productId);
    saveCart(updated);
  }

  function getCartCount() {
    return getCart().reduce((total, item) => total + (item.quantity || 0), 0);
  }

  function onCartChange(listener) {
    if (typeof listener === "function") {
      cartListeners.push(listener);
    }
  }

  function updateCartBadge(animate = false) {
    const badge = document.getElementById("cartCountBadge");
    const triggerBtn = document.getElementById("openCartBtn");
    const count = getCartCount();

    if (badge) {
      badge.textContent = String(count);
      badge.hidden = count === 0;
    }

    if (animate && triggerBtn) {
      triggerBtn.classList.remove("cart-bump");
      void triggerBtn.offsetWidth;
      triggerBtn.classList.add("cart-bump");
    }
  }

  /* ==================== WHATSAPP REDIRECT HELPERS ==================== */
  function buildWhatsAppUrl(customBody) {
    const visitor = getVisitor();
    const lines = ["Hello *Zak Agro Nutrition*,"];

    if (visitor && visitor.name) {
      lines.push(`*Name:* ${visitor.name}`);
    }
    if (visitor && visitor.location) {
      lines.push(`*Location:* ${visitor.location}`);
    }

    lines.push("");
    lines.push(customBody);

    const encodedText = encodeURIComponent(lines.join("\n"));
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodedText}`;
  }

  function openWhatsApp(customBody) {
    const url = buildWhatsAppUrl(customBody);
    window.open(url, "_blank", "noopener,noreferrer");
  }

  function sendCartWhatsApp() {
    const cart = getCart();
    if (cart.length === 0) return;

    const itemLines = cart.map(
      (item, index) =>
        `${index + 1}. *${item.name}* (${item.category} — ${item.packSize}) × *Qty: ${item.quantity}*`
    );

    const message = [
      "I would like to request pricing, COA, and availability for the following products in my inquiry cart:",
      "",
      ...itemLines,
      "",
      `*Total Items:* ${getCartCount()}`
    ].join("\n");

    openWhatsApp(message);
  }

  function initVisitorModal() {
    const modal = document.getElementById("visitorModal");
    const form = document.getElementById("visitorForm");
    const skipBtn = document.getElementById("skipVisitorBtn");
    const nameInput = document.getElementById("visitorNameInput");
    const locationInput = document.getElementById("visitorLocationInput");

    const existing = getVisitor();
    updateVisitorUI(existing);
    updateCartBadge(false);

    if (!existing && modal) {
      modal.hidden = false;
    }

    if (skipBtn && modal) {
      skipBtn.addEventListener("click", () => {
        modal.hidden = true;
      });
    }

    if (form && modal) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        if (!nameInput.value.trim() || !locationInput.value.trim()) return;
        saveVisitor(nameInput.value, locationInput.value);
        modal.hidden = true;
      });
    }
  }

  return {
    getVisitor,
    saveVisitor,
    getCart,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    getCartCount,
    onCartChange,
    openWhatsApp,
    sendCartWhatsApp,
    initVisitorModal
  };
})();