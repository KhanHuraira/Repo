const ZakStorage = (() => {
  const VISITOR_KEY = "zak_agro_visitor";
  const CART_KEY = "zak_agro_cart";

  let credentials = {
    brandName: "Zak Agro Nutrition",
    primaryContactNumber: "+91 7021606224",
    secondaryContactNumber: "+91 9076361864",
    whatsappNumber: "917021606224",
    email: "zakagronutrition@gmail.com"
  };

  let cartListeners = [];
  let pendingCartSend = false;

  /* ==================== CREDENTIALS ==================== */
  function setCredentials(creds) {
    if (creds && typeof creds === "object") {
      credentials = { ...credentials, ...creds };
    }
  }

  function getCleanWhatsAppNumber() {
    const raw = credentials.whatsappNumber || "917021606224";
    const digits = String(raw).replace(/\D/g, "");
    return digits || "917021606224";
  }

  /* ==================== VISITOR DETAILS ==================== */
  function getVisitor() {
    try {
      const saved = localStorage.getItem(VISITOR_KEY);
      if (!saved) return null;
      const parsed = JSON.parse(saved);
      if (parsed && (parsed.name || parsed.location)) {
        return {
          name: String(parsed.name || "").trim(),
          location: String(parsed.location || "").trim()
        };
      }
      return null;
    } catch {
      return null;
    }
  }

  function saveVisitor(name, location) {
    const visitor = {
      name: String(name || "").trim(),
      location: String(location || "").trim()
    };
    try {
      localStorage.setItem(VISITOR_KEY, JSON.stringify(visitor));
    } catch {
      // Ignore storage quota errors
    }
    updateVisitorGreeting();
    return visitor;
  }

  function updateVisitorGreeting() {
    const greetingEl = document.getElementById("visitorGreeting");
    if (!greetingEl) return;

    const visitor = getVisitor();
    if (visitor && visitor.name && visitor.location) {
      greetingEl.textContent = `${visitor.name} • ${visitor.location}`;
    } else if (visitor && visitor.name) {
      greetingEl.textContent = visitor.name;
    } else if (visitor && visitor.location) {
      greetingEl.textContent = visitor.location;
    } else {
      greetingEl.textContent = "Set Name & Location";
    }
  }

  function openVisitorModal({ isCartInquiry = false } = {}) {
    const modal = document.getElementById("visitorModal");
    const nameInput = document.getElementById("visitorNameInput");
    const locationInput = document.getElementById("visitorLocationInput");
    const submitBtn = document.getElementById("saveVisitorSubmitBtn");
    if (!modal) return;

    pendingCartSend = Boolean(isCartInquiry);

    const visitor = getVisitor();
    if (nameInput) nameInput.value = visitor ? visitor.name : "";
    if (locationInput) locationInput.value = visitor ? visitor.location : "";
    if (submitBtn) {
      submitBtn.textContent = pendingCartSend ? "Save & Send Inquiry" : "Save Details";
    }

    modal.hidden = false;
  }

  function closeVisitorModal() {
    const modal = document.getElementById("visitorModal");
    if (!modal) return;
    modal.hidden = true;
    pendingCartSend = false;
  }

  function initVisitorModal() {
    updateVisitorGreeting();

    const modal = document.getElementById("visitorModal");
    const form = document.getElementById("visitorForm");
    const closeBtn = document.getElementById("closeVisitorModalBtn");
    const skipBtn = document.getElementById("skipVisitorBtn");

    if (closeBtn) {
      closeBtn.addEventListener("click", closeVisitorModal);
    }

    if (skipBtn) {
      skipBtn.addEventListener("click", () => {
        const shouldSend = pendingCartSend;
        closeVisitorModal();
        if (shouldSend) {
          dispatchCartWhatsApp();
        }
      });
    }

    if (modal) {
      modal.addEventListener("click", (e) => {
        if (e.target === modal) closeVisitorModal();
      });
    }

    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const name = document.getElementById("visitorNameInput").value.trim();
        const location = document.getElementById("visitorLocationInput").value.trim();
        if (name || location) {
          saveVisitor(name, location);
        }
        const shouldSend = pendingCartSend;
        closeVisitorModal();
        if (shouldSend) {
          dispatchCartWhatsApp();
        }
      });
    }

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modal && !modal.hidden) {
        closeVisitorModal();
      }
    });
  }

  /* ==================== CART MANAGEMENT ==================== */
  function getCart() {
    try {
      const saved = localStorage.getItem(CART_KEY);
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveCart(items) {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
    updateCartBadge();
    cartListeners.forEach((fn) => fn(items));
  }

  function getCartCount() {
    return getCart().reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  }

  function updateCartBadge() {
    const badge = document.getElementById("cartCountBadge");
    if (!badge) return;
    const count = getCartCount();
    badge.textContent = String(count);
    badge.hidden = count === 0;
  }

  function addToCart(product, quantity = 1) {
    if (!product || !product.id) return;
    const qty = Math.max(1, Number(quantity) || 1);
    const packSize = product.selectedSize || product.packSize || "Standard Pack";
    const cartKey = `${product.id}__${packSize}`;

    const items = getCart();
    const existing = items.find((item) => item.cartKey === cartKey);

    if (existing) {
      existing.quantity = (Number(existing.quantity) || 0) + qty;
    } else {
      items.push({
        cartKey,
        id: product.id,
        name: product.name,
        category: product.category || "",
        packSize,
        image: product.image || "",
        quantity: qty
      });
    }

    saveCart(items);
  }

  function updateCartQuantity(cartKey, delta) {
    const items = getCart();
    const index = items.findIndex((item) => (item.cartKey || item.id) === cartKey);
    if (index === -1) return;

    const nextQty = (Number(items[index].quantity) || 0) + Number(delta || 0);
    if (nextQty <= 0) {
      items.splice(index, 1);
    } else {
      items[index].quantity = nextQty;
    }

    saveCart(items);
  }

  function removeFromCart(cartKey) {
    const items = getCart().filter((item) => (item.cartKey || item.id) !== cartKey);
    saveCart(items);
  }

  function clearCart() {
    saveCart([]);
  }

  function onCartChange(listener) {
    if (typeof listener === "function") {
      cartListeners.push(listener);
    }
    updateCartBadge();
  }

  /* ==================== WHATSAPP MESSAGE BUILDER ==================== */
  function buildIntroLine(visitor) {
    if (!visitor) return "";
    if (visitor.name && visitor.location) {
      return `I'm ${visitor.name} from ${visitor.location}.`;
    }
    if (visitor.name) {
      return `I'm ${visitor.name}.`;
    }
    if (visitor.location) {
      return `I'm reaching out from ${visitor.location}.`;
    }
    return "";
  }

  function buildWhatsAppUrl(bodyText) {
    const brandName = credentials.brandName || "Zak Agro Nutrition";
    const visitor = getVisitor();
    const introLine = buildIntroLine(visitor);

    const sections = [`Hello *${brandName}*,`];
    if (introLine) {
      sections.push(introLine);
    }
    if (bodyText && String(bodyText).trim()) {
      sections.push(String(bodyText).trim());
    }

    const fullMessage = sections.join("\n\n");
    const phone = getCleanWhatsAppNumber();
    return `https://wa.me/${phone}?text=${encodeURIComponent(fullMessage)}`;
  }

  function openWhatsApp(bodyText) {
    const url = buildWhatsAppUrl(bodyText);
    window.open(url, "_blank", "noopener,noreferrer");
  }

  function dispatchCartWhatsApp() {
    const items = getCart();
    if (items.length === 0) return;

    const totalItems = getCartCount();
    const itemLines = items.map((item, idx) => {
      const catText = item.category ? `${item.category} — ` : "";
      return `${idx + 1}. *${item.name}* (${catText}*${item.packSize}*) × *Qty: ${item.quantity}*`;
    });

    const bodyText = [
      "I would like to request pricing and availability for the following products:",
      "",
      ...itemLines,
      "",
      `*Total Items:* ${totalItems}`
    ].join("\n");

    openWhatsApp(bodyText);
  }

  function sendCartWhatsApp() {
    const items = getCart();
    if (items.length === 0) return;

    const visitor = getVisitor();
    if (!visitor || (!visitor.name && !visitor.location)) {
      openVisitorModal({ isCartInquiry: true });
      return;
    }

    dispatchCartWhatsApp();
  }

  return {
    setCredentials,
    getVisitor,
    saveVisitor,
    openVisitorModal,
    initVisitorModal,
    getCart,
    getCartCount,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    onCartChange,
    buildWhatsAppUrl,
    openWhatsApp,
    sendCartWhatsApp
  };
})();