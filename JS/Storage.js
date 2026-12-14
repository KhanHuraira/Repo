const ZakStorage = (() => {
  // Default fallback credentials (overridden automatically when Data/credential.json loads)
  let credentials = {
    whatsappNumber: "919876543210",
    primaryContactNumber: "+91 98765 43210",
    secondaryContactNumber: "",
    email: "sales@zakagronutrition.com",
    emailSubject: "Product & Export Inquiry - Zak Agro Nutrition",
    instagramUrl: "https://www.instagram.com/zakagronutrition/"
  };

  const VISITOR_STORAGE_KEY = "zak_agro_visitor_v1";
  const CART_STORAGE_KEY = "zak_agro_cart_v1";
  const cartListeners = [];
  let pendingVisitorCallback = null;
  let visitorCloseTimer = null;

  function setCredentials(data) {
    if (!data || typeof data !== "object") return;
    credentials = {
      ...credentials,
      ...data
    };
  }

  function getCredentials() {
    return credentials;
  }

  function getCleanWhatsAppNumber() {
    const raw = String(credentials.whatsappNumber || "919876543210");
    const digitsOnly = raw.replace(/\D/g, "");
    return digitsOnly || "919876543210";
  }

  function getVisitor() {
    try {
      const raw = localStorage.getItem(VISITOR_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function hasCompleteVisitor() {
    const visitor = getVisitor();
    return Boolean(visitor && visitor.name && visitor.location);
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
    const greetingEl = document.getElementById("visitorGreeting");
    const contactNameEl = document.getElementById("contactName");
    const contactLocationEl = document.getElementById("contactLocation");
    const modalNameInput = document.getElementById("visitorNameInput");
    const modalLocationInput = document.getElementById("visitorLocationInput");

    if (visitor && visitor.name) {
      if (greetingEl) {
        greetingEl.textContent = visitor.location
          ? `${visitor.name} • ${visitor.location}`
          : visitor.name;
      }
      if (contactNameEl && !contactNameEl.value) {
        contactNameEl.value = visitor.name;
      }
      if (contactLocationEl && !contactLocationEl.value) {
        contactLocationEl.value = visitor.location;
      }
      if (modalNameInput) {
        modalNameInput.value = visitor.name;
      }
      if (modalLocationInput) {
        modalLocationInput.value = visitor.location;
      }
    } else {
      if (greetingEl) {
        greetingEl.textContent = "Set Name & Location";
      }
    }
  }

  function openVisitorModal(options = {}) {
    const { onComplete = null, isCartInquiry = false } = options;
    const modal = document.getElementById("visitorModal");
    const submitBtn = document.getElementById("saveVisitorSubmitBtn");
    const skipBtn = document.getElementById("skipVisitorBtn");

    if (!modal) return;

    if (visitorCloseTimer) {
      clearTimeout(visitorCloseTimer);
      visitorCloseTimer = null;
    }

    pendingVisitorCallback = typeof onComplete === "function" ? onComplete : null;
    updateVisitorUI(getVisitor());

    if (submitBtn) {
      submitBtn.textContent = isCartInquiry ? "Save & Send on WhatsApp" : "Save Details";
    }
    if (skipBtn) {
      skipBtn.textContent = isCartInquiry ? "Skip & Send Without Details" : "Cancel";
    }

    modal.classList.remove("is-closing", "is-opening");
    modal.hidden = false;
    void modal.offsetWidth;
    modal.classList.add("is-opening");
  }

  function closeVisitorModal(runCallback = false) {
    const modal = document.getElementById("visitorModal");
    if (!modal || modal.hidden || modal.classList.contains("is-closing")) return;

    const callback = pendingVisitorCallback;
    pendingVisitorCallback = null;

    modal.classList.remove("is-opening");
    void modal.offsetWidth;
    modal.classList.add("is-closing");

    visitorCloseTimer = setTimeout(() => {
      modal.hidden = true;
      modal.classList.remove("is-closing");
      visitorCloseTimer = null;

      if (runCallback && typeof callback === "function") {
        callback();
      }
    }, 310);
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

  function resolveItemSize(product) {
    if (product.selectedSize && String(product.selectedSize).trim()) {
      return String(product.selectedSize).trim();
    }
    if (Array.isArray(product.size) && product.size.length > 0) {
      return String(product.size[0]).trim();
    }
    if (product.packSize && String(product.packSize).trim()) {
      return String(product.packSize).trim();
    }
    return "Standard Pack";
  }

  function addToCart(product, quantity = 1) {
    if (!product || !product.id) return;
    const qtyToAdd = Math.max(1, parseInt(quantity, 10) || 1);
    const chosenSize = resolveItemSize(product);
    const cartKey = `${product.id}::${chosenSize}`;
    const cart = getCart();
    const existingIndex = cart.findIndex((item) => (item.cartKey || item.id) === cartKey);

    if (existingIndex > -1) {
      cart[existingIndex].quantity += qtyToAdd;
    } else {
      cart.push({
        cartKey,
        id: product.id,
        name: product.name,
        category: product.category,
        packSize: chosenSize,
        image: product.image || "Assets/Logo.png",
        quantity: qtyToAdd
      });
    }

    saveCart(cart);
  }

  function updateCartQuantity(itemKey, delta) {
    const cart = getCart();
    const index = cart.findIndex((item) => (item.cartKey || item.id) === itemKey);
    if (index === -1) return;

    const nextQty = cart[index].quantity + delta;
    if (nextQty <= 0) {
      cart.splice(index, 1);
    } else {
      cart[index].quantity = nextQty;
    }

    saveCart(cart);
  }

  function removeFromCart(itemKey) {
    const updated = getCart().filter((item) => (item.cartKey || item.id) !== itemKey);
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
    return `https://wa.me/${getCleanWhatsAppNumber()}?text=${encodedText}`;
  }

  function openWhatsApp(customBody) {
    const url = buildWhatsAppUrl(customBody);
    window.open(url, "_blank", "noopener,noreferrer");
  }

  function dispatchCartWhatsAppMessage() {
    const cart = getCart();
    if (cart.length === 0) return;

    const itemLines = cart.map(
      (item, index) =>
        `${index + 1}. *${item.name}* (${item.category} — *${item.packSize}*) × *Qty: ${item.quantity}*`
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

  function sendCartWhatsApp() {
    if (getCart().length === 0) return;

    if (!hasCompleteVisitor()) {
      openVisitorModal({
        isCartInquiry: true,
        onComplete: dispatchCartWhatsAppMessage
      });
      return;
    }

    dispatchCartWhatsAppMessage();
  }

  function initVisitorModal() {
    const modal = document.getElementById("visitorModal");
    const form = document.getElementById("visitorForm");
    const skipBtn = document.getElementById("skipVisitorBtn");
    const closeBtn = document.getElementById("closeVisitorModalBtn");
    const nameInput = document.getElementById("visitorNameInput");
    const locationInput = document.getElementById("visitorLocationInput");

    if (modal) {
      modal.hidden = true;
    }

    const existing = getVisitor();
    updateVisitorUI(existing);
    updateCartBadge(false);

    if (closeBtn) {
      closeBtn.addEventListener("click", () => closeVisitorModal(false));
    }

    if (modal) {
      modal.addEventListener("click", (e) => {
        if (e.target === modal) closeVisitorModal(false);
      });
    }

    if (skipBtn) {
      skipBtn.addEventListener("click", () => {
        closeVisitorModal(true);
      });
    }

    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        if (!nameInput.value.trim() || !locationInput.value.trim()) return;
        saveVisitor(nameInput.value, locationInput.value);
        closeVisitorModal(true);
      });
    }

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modal && !modal.hidden) {
        closeVisitorModal(false);
      }
    });
  }

  return {
    setCredentials,
    getCredentials,
    getVisitor,
    saveVisitor,
    openVisitorModal,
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