document.addEventListener("DOMContentLoaded", () => {
  ZakStorage.initVisitorModal();
  ZakNavigation.init();
  ZakProducts.init();

  // Hero WhatsApp CTA
  const heroWhatsappBtn = document.getElementById("heroWhatsappBtn");
  if (heroWhatsappBtn) {
    heroWhatsappBtn.addEventListener("click", () => {
      ZakStorage.openWhatsApp("I visited your website and would like to explore Zak Agro Nutrition products.");
    });
  }

  // Contact Tab Form -> WhatsApp Redirect
  const contactForm = document.getElementById("whatsappContactForm");
  if (contactForm) {
    contactForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("contactName").value.trim();
      const location = document.getElementById("contactLocation").value.trim();
      const topic = document.getElementById("contactTopic").value;
      const msg = document.getElementById("contactMessage").value.trim();

      // Update stored visitor profile if edited in Contact tab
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

  // Contact Tab Quick Direct Button
  const quickDirectBtn = document.getElementById("quickDirectWhatsappBtn");
  if (quickDirectBtn) {
    quickDirectBtn.addEventListener("click", () => {
      ZakStorage.openWhatsApp("I would like to connect with the Zak Agro Nutrition trade desk.");
    });
  }

  // About Tab WhatsApp CTA
  const aboutWhatsappBtn = document.getElementById("aboutWhatsappBtn");
  if (aboutWhatsappBtn) {
    aboutWhatsappBtn.addEventListener("click", () => {
      ZakStorage.openWhatsApp("I would like to know more about Zak Agro Nutrition and schedule a discussion.");
    });
  }
});