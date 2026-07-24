(() => {
  "use strict";

  const body = document.body;
  const header = document.querySelector(".site-header");
  const menuToggle = document.querySelector(".menu-toggle");
  const primaryNav = document.querySelector(".primary-nav");
  const navLinks = [...document.querySelectorAll('.primary-nav a[href^="#"]')];
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Add the compact header treatment after the hero begins to scroll away.
  const updateHeader = () => header.classList.toggle("scrolled", window.scrollY > 32);
  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });

  // Expand the centered hero image into a full-viewport scene as the page scrolls.
  // Native page scrolling is preserved so anchors, touch gestures, and keyboard navigation keep working.
  const expandingHero = document.querySelector(".hero-expand");
  if (expandingHero && !prefersReducedMotion) {
    let heroFrameRequested = false;

    const clamp = (value, minimum, maximum) => Math.min(Math.max(value, minimum), maximum);
    const smoothstep = (value) => value * value * (3 - (2 * value));

    const updateHeroExpansion = () => {
      const viewportHeight = window.innerHeight;
      const scrollRange = Math.max(expandingHero.offsetHeight - viewportHeight, 1);
      const progress = clamp(-expandingHero.getBoundingClientRect().top / scrollRange, 0, 1);
      const easedProgress = smoothstep(progress);
      const viewportWidth = window.innerWidth;
      const startScale = viewportWidth <= 700 ? 0.9 : viewportWidth <= 1024 ? 0.8 : 0.72;
      const startRadius = viewportWidth <= 700 ? 18 : viewportWidth <= 1024 ? 24 : 30;

      expandingHero.style.setProperty("--hero-scale", (startScale + ((1 - startScale) * easedProgress)).toFixed(4));
      expandingHero.style.setProperty("--hero-radius", `${(startRadius * (1 - easedProgress)).toFixed(2)}px`);
      expandingHero.style.setProperty("--hero-content-opacity", (1 - (easedProgress * 0.72)).toFixed(3));
      expandingHero.style.setProperty("--hero-content-shift", `${(-18 * easedProgress).toFixed(2)}px`);
      expandingHero.style.setProperty("--hero-ambient-opacity", (0.72 * (1 - (easedProgress * 0.86))).toFixed(3));
      expandingHero.style.setProperty("--hero-cue-opacity", clamp(1 - (progress * 1.65), 0, 1).toFixed(3));
      expandingHero.classList.toggle("hero-cue-hidden", progress > 0.66);
      heroFrameRequested = false;
    };

    const requestHeroFrame = () => {
      if (heroFrameRequested) return;
      heroFrameRequested = true;
      window.requestAnimationFrame(updateHeroExpansion);
    };

    updateHeroExpansion();
    window.addEventListener("scroll", requestHeroFrame, { passive: true });
    window.addEventListener("resize", requestHeroFrame);
  }

  // Signature dishes use a lightweight accordion: hover/focus on larger screens and tap on touch devices.
  const signatureCards = [...document.querySelectorAll("[data-signature-card]")];
  if (signatureCards.length) {
    const activateSignatureCard = (activeCard) => {
      signatureCards.forEach((card) => {
        const active = card === activeCard;
        card.classList.toggle("is-active", active);
        card.setAttribute("aria-expanded", String(active));
      });
    };

    signatureCards.forEach((card, index) => {
      card.addEventListener("pointerenter", () => activateSignatureCard(card));
      card.addEventListener("focus", () => activateSignatureCard(card));
      card.addEventListener("click", () => activateSignatureCard(card));
      card.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          activateSignatureCard(card);
          return;
        }

        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight" && event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
        event.preventDefault();
        const direction = event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 1;
        const nextCard = signatureCards[(index + direction + signatureCards.length) % signatureCards.length];
        nextCard.focus();
      });
    });
  }

  // Mobile navigation closes on link selection, Escape, or a switch to desktop width.
  const setNavigation = (open) => {
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    primaryNav.classList.toggle("open", open);
    body.classList.toggle("nav-open", open);
  };

  menuToggle.addEventListener("click", () => {
    setNavigation(menuToggle.getAttribute("aria-expanded") !== "true");
  });

  navLinks.forEach((link) => link.addEventListener("click", () => setNavigation(false)));

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && primaryNav.classList.contains("open")) {
      setNavigation(false);
      menuToggle.focus();
    }
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 900 && primaryNav.classList.contains("open")) setNavigation(false);
  });

  // Highlight the navigation item for the section most prominent in the viewport.
  const trackedSections = navLinks
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);

  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navLinks.forEach((link) => {
        const isActive = link.getAttribute("href") === `#${entry.target.id}`;
        link.classList.toggle("active", isActive);
        if (isActive) link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
      });
    });
  }, { rootMargin: "-35% 0px -55%", threshold: 0 });

  trackedSections.forEach((section) => sectionObserver.observe(section));

  // Reveal content once as it enters the viewport.
  const revealElements = document.querySelectorAll(".reveal");
  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    revealElements.forEach((element) => element.classList.add("revealed"));
  } else {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("revealed");
        observer.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -8%", threshold: 0.12 });
    revealElements.forEach((element) => revealObserver.observe(element));
  }

  // Testimonial slider: gentle auto-advance with manual controls and pause states.
  const testimonialShell = document.querySelector(".testimonial-shell");
  const testimonials = [...document.querySelectorAll(".testimonial")];
  const testimonialDots = [...document.querySelectorAll(".testimonial-dots button")];
  const previousTestimonial = document.querySelector(".testimonial-prev");
  const nextTestimonial = document.querySelector(".testimonial-next");
  let testimonialIndex = 0;
  let testimonialTimer;

  const showTestimonial = (index) => {
    testimonialIndex = (index + testimonials.length) % testimonials.length;
    testimonials.forEach((testimonial, itemIndex) => {
      const active = itemIndex === testimonialIndex;
      testimonial.classList.toggle("active", active);
      testimonial.setAttribute("aria-hidden", String(!active));
    });
    testimonialDots.forEach((dot, itemIndex) => {
      const active = itemIndex === testimonialIndex;
      dot.classList.toggle("active", active);
      dot.setAttribute("aria-pressed", String(active));
    });
  };

  const stopTestimonialTimer = () => window.clearInterval(testimonialTimer);
  const startTestimonialTimer = () => {
    stopTestimonialTimer();
    if (!prefersReducedMotion) testimonialTimer = window.setInterval(() => showTestimonial(testimonialIndex + 1), 8000);
  };

  previousTestimonial.addEventListener("click", () => {
    showTestimonial(testimonialIndex - 1);
    startTestimonialTimer();
  });
  nextTestimonial.addEventListener("click", () => {
    showTestimonial(testimonialIndex + 1);
    startTestimonialTimer();
  });
  testimonialDots.forEach((dot, index) => dot.addEventListener("click", () => {
    showTestimonial(index);
    startTestimonialTimer();
  }));
  testimonialShell.addEventListener("mouseenter", stopTestimonialTimer);
  testimonialShell.addEventListener("mouseleave", startTestimonialTimer);
  testimonialShell.addEventListener("focusin", stopTestimonialTimer);
  testimonialShell.addEventListener("focusout", startTestimonialTimer);
  startTestimonialTimer();

  // Gallery lightbox supports mouse, touch, keyboard navigation, and focus return.
  const galleryItems = [...document.querySelectorAll(".gallery-item")];
  const lightbox = document.querySelector(".lightbox");
  const lightboxImage = lightbox.querySelector("figure img");
  const lightboxCaption = lightbox.querySelector("figcaption");
  const lightboxClose = lightbox.querySelector(".lightbox-close");
  const lightboxPrevious = lightbox.querySelector(".lightbox-prev");
  const lightboxNext = lightbox.querySelector(".lightbox-next");
  let galleryIndex = 0;
  let lightboxTrigger = null;

  const renderLightbox = () => {
    const item = galleryItems[galleryIndex];
    const thumbnail = item.querySelector("img");
    lightboxImage.src = item.dataset.full;
    lightboxImage.alt = thumbnail.alt;
    lightboxCaption.textContent = item.dataset.caption || thumbnail.alt;
  };

  const openLightbox = (index, trigger) => {
    galleryIndex = index;
    lightboxTrigger = trigger;
    renderLightbox();
    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");
    body.classList.add("lightbox-open");
    window.setTimeout(() => lightboxClose.focus(), 20);
  };

  const closeLightbox = () => {
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
    body.classList.remove("lightbox-open");
    if (lightboxTrigger) lightboxTrigger.focus();
  };

  const moveLightbox = (direction) => {
    galleryIndex = (galleryIndex + direction + galleryItems.length) % galleryItems.length;
    renderLightbox();
  };

  galleryItems.forEach((item, index) => item.addEventListener("click", () => openLightbox(index, item)));
  lightboxClose.addEventListener("click", closeLightbox);
  lightboxPrevious.addEventListener("click", () => moveLightbox(-1));
  lightboxNext.addEventListener("click", () => moveLightbox(1));
  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) closeLightbox();
  });

  document.addEventListener("keydown", (event) => {
    if (!lightbox.classList.contains("open")) return;
    if (event.key === "Escape") closeLightbox();
    if (event.key === "ArrowLeft") moveLightbox(-1);
    if (event.key === "ArrowRight") moveLightbox(1);
    if (event.key === "Tab") {
      const controls = [lightboxClose, lightboxPrevious, lightboxNext];
      const currentIndex = controls.indexOf(document.activeElement);
      event.preventDefault();
      const step = event.shiftKey ? -1 : 1;
      controls[(currentIndex + step + controls.length) % controls.length].focus();
    }
  });

  // Reservation form validation stays local; no backend request is made.
  const reservationForm = document.querySelector("#reservation-form");
  const reservationSubmit = reservationForm.querySelector('.form-submit[type="submit"]');
  const dateInput = reservationForm.querySelector("#date");
  const successMessage = reservationForm.querySelector(".form-success");
  const requiredFields = [...reservationForm.querySelectorAll("[required]")];

  const today = new Date();
  const localDate = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().split("T")[0];
  dateInput.min = localDate;

  const fieldMessage = (field) => {
    if (field.validity.valueMissing) return "Please complete this field.";
    if (field.validity.typeMismatch) return "Please enter a valid email address.";
    if (field === dateInput && field.value < localDate) return "Please choose today or a future date.";
    if (field.id === "phone" && field.value.replace(/\D/g, "").length < 8) return "Please enter a valid phone number.";
    return "";
  };

  const validateField = (field) => {
    const message = fieldMessage(field);
    const error = field.closest(".field").querySelector(".field-error");
    field.setAttribute("aria-invalid", String(Boolean(message)));
    error.textContent = message;
    return !message;
  };

  requiredFields.forEach((field) => {
    field.addEventListener("blur", () => validateField(field));
    field.addEventListener("input", () => {
      if (field.getAttribute("aria-invalid") === "true") validateField(field);
      successMessage.classList.remove("visible");
    });
    field.addEventListener("change", () => {
      if (field.getAttribute("aria-invalid") === "true") validateField(field);
      successMessage.classList.remove("visible");
    });
  });

  const handleReservation = () => {
    const valid = requiredFields.map(validateField).every(Boolean);
    if (!valid) {
      const firstInvalid = reservationForm.querySelector('[aria-invalid="true"]');
      firstInvalid?.focus();
      return;
    }

    successMessage.classList.add("visible");
    successMessage.focus();
    reservationForm.reset();
    dateInput.min = localDate;
    requiredFields.forEach((field) => {
      field.removeAttribute("aria-invalid");
      field.closest(".field").querySelector(".field-error").textContent = "";
    });
  };

  reservationForm.addEventListener("submit", (event) => {
    event.preventDefault();
    handleReservation();
  });

  reservationSubmit.addEventListener("click", (event) => {
    event.preventDefault();
    handleReservation();
  });
  reservationForm.dataset.validationReady = "true";

  // Hide a missing local asset cleanly instead of showing the browser's broken icon.
  document.querySelectorAll("img").forEach((image) => image.addEventListener("error", () => {
    image.hidden = true;
    image.parentElement?.classList.add("image-unavailable");
  }));
})();
