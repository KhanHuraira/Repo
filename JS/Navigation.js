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
      // Force reflow so subsequent transitions animate smoothly
      slider.getBoundingClientRect();
      slider.style.transition = "";
    }
  }

  function switchTab(tabName) {
    const target = VALID_TABS.includes(tabName) ? tabName : "home";
    const nextIndex = VALID_TABS.indexOf(target);
    if (nextIndex === currentIndex && document.getElementById(`tab-${target}`)?.classList.contains("active")) {
      return;
    }

    const directionClass = nextIndex < currentIndex ? "slide-prev" : "slide-next";
    currentIndex = nextIndex;

    document.querySelectorAll(".tab-panel").forEach((panel) => {
      const isTarget = panel.id === `tab-${target}`;
      panel.classList.remove("active", "slide-prev", "slide-next");
      if (isTarget) {
        // Trigger clean keyframe restart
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
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function init() {
    ensureSlider();

    document.querySelectorAll(".nav-pill-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    document.querySelectorAll("[data-nav-target]").forEach((trigger) => {
      trigger.addEventListener("click", () => switchTab(trigger.dataset.navTarget));
    });

    // Position initial pill without jump on load & keep aligned on resize
    requestAnimationFrame(() => updateSliderPosition(true));
    window.addEventListener("resize", () => updateSliderPosition(true));
  }

  return {
    init,
    switchTab
  };
})();