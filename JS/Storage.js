const ZakStorage = (() => {
  // Replace with your active WhatsApp Business number (country code + number, no '+' or spaces)
  const WHATSAPP_NUMBER = "919876543210";
  const STORAGE_KEY = "zak_agro_visitor_v1";

  function getVisitor() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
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
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cleanData));
    updateVisitorUI(cleanData);
    return cleanData;
  }

  function updateVisitorUI(visitor) {
    const greetingEl = document.getElementById("visitorGreeting");
    const contactNameEl = document.getElementById("contactName");
    const contactLocationEl = document.getElementById("contactLocation");
    const isMobile = window.innerWidth <= 640;

    if (visitor && visitor.name) {
      if (greetingEl) {
        const firstName = visitor.name.split(" ")[0];
        greetingEl.textContent = isMobile ? firstName : `${visitor.name} • ${visitor.location}`;
      }
      if (contactNameEl && !contactNameEl.value) {
        contactNameEl.value = visitor.name;
      }
      if (contactLocationEl && !contactLocationEl.value) {
        contactLocationEl.value = visitor.location;
      }
    } else if (greetingEl) {
      greetingEl.textContent = isMobile ? "Set Location" : "Set Name & Location";
    }
  }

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

  function initVisitorModal() {
    const modal = document.getElementById("visitorModal");
    const form = document.getElementById("visitorForm");
    const skipBtn = document.getElementById("skipVisitorBtn");
    const editBtn = document.getElementById("editVisitorBtn");
    const nameInput = document.getElementById("visitorNameInput");
    const locationInput = document.getElementById("visitorLocationInput");

    const existing = getVisitor();
    updateVisitorUI(existing);

    // Keep chip label responsive on viewport resize
    window.addEventListener("resize", () => updateVisitorUI(getVisitor()));

    // Ask on first visit
    if (!existing && modal) {
      modal.hidden = false;
    }

    if (editBtn && modal) {
      editBtn.addEventListener("click", () => {
        const current = getVisitor();
        if (current) {
          nameInput.value = current.name || "";
          locationInput.value = current.location || "";
        }
        modal.hidden = false;
      });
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
    openWhatsApp,
    initVisitorModal
  };
})();