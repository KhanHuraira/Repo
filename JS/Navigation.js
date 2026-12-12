const ZakNavigation = (() => {
  const VALID_TABS = ["home", "products", "contact", "about"];
  let currentIndex = 0;
  let sliderEl = null;

  function ensureSlider() {
    const nav = document.querySelector(".bottom-pill-nav");
    if (!nav) return null;

    if (!sliderEl) {
      sliderEl = document.createElement("span");
      sliderEl.className = "nav-active-slider";
      sliderEl.setAttribute("aria-hidden", "true");
      nav.prepend(sliderEl);
    }
    return sliderEl;
  }

  function updateSliderPosition(immediate = false) {
    const slider = ensureSlider();
    const activeBtn = document.querySelector(".nav-pill-btn.active");
    if (!slider || !activeBtn) return;

    if (immediate) {
      slider.style.transition = "none";
    }

    slider.style.width = `${activeBtn.offsetWidth}px`;
    slider.style.transform = `translateX(${activeBtn.offsetLeft}px)`;

    if (immediate) {
      slider.getBoundingClientRect();
      slider.style.transition = "";
    }
  }

  function switchTab(tabName) {
    const target = VALID_TABS.includes(tabName) ? tabName : "home";
    const nextIndex = VALID_TABS.indexOf(target);
    const targetPanel = document.getElementById(`tab-${target}`);

    if (!targetPanel) return;
    if (nextIndex === currentIndex && targetPanel.classList.contains("active")) {
      return;
    }

    const directionClass = nextIndex < currentIndex ? "slide-prev" : "slide-next";
    currentIndex = nextIndex;

    // Reset scroll cleanly before horizontal slide so the panel doesn't wobble diagonally
    if (window.scrollY > 0) {
      window.scrollTo({ top: 0, behavior: "instant" });
    }

    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.remove("active", "slide-prev", "slide-next");
      if (panel === targetPanel) {
        void panel.offsetWidth;
        panel.classList.add("active", directionClass);
      }
    });

    document.querySelectorAll(".nav-pill-btn").forEach((btn) => {
      const isSelected = btn.dataset.tab === target;
      btn.classList.toggle("active", isSelected);
      btn.setAttribute("aria-current", isSelected ? "page" : "false");
    });

    requestAnimationFrame(() => updateSliderPosition(false));
  }

  function init() {
    ensureSlider();

    document.querySelectorAll(".nav-pill-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    document.querySelectorAll("[data-nav-target]").forEach((trigger) => {
      trigger.addEventListener("click", () => switchTab(trigger.dataset.navTarget));
    });

    requestAnimationFrame(() => updateSliderPosition(true));
    window.addEventListener("resize", () => updateSliderPosition(true));
  }

  return {
    init,
    switchTab
  };
})();