/**
 * Studio Aura — landing page interactions
 */

(function () {
  "use strict";

  const BUILD_SEQUENCE_ID = "build-sequence";

  /* ------------------------------------------------------------------ */
  /* setupHeader                                                         */
  /* ------------------------------------------------------------------ */

  function setupHeader() {
    const header = document.getElementById("site-header");
    const navToggle = document.querySelector(".nav-toggle");
    const siteNav = document.getElementById("site-nav");

    if (!header) return;

    function updateHeader() {
      const scrolled = window.scrollY > 48;
      header.classList.toggle("site-header--solid", scrolled);
    }

    updateHeader();
    window.addEventListener("scroll", updateHeader, { passive: true });

    function closeNav() {
      if (!navToggle || !siteNav) return;
      navToggle.setAttribute("aria-expanded", "false");
      siteNav.classList.remove("is-open");
      document.body.style.overflow = "";
    }

    function openNav() {
      if (!navToggle || !siteNav) return;
      navToggle.setAttribute("aria-expanded", "true");
      siteNav.classList.add("is-open");
      document.body.style.overflow = "hidden";
    }

    if (navToggle && siteNav) {
      navToggle.addEventListener("click", () => {
        const isOpen = navToggle.getAttribute("aria-expanded") === "true";
        if (isOpen) closeNav();
        else openNav();
      });

      siteNav.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", closeNav);
      });

      window.addEventListener("resize", () => {
        if (window.innerWidth >= 900) closeNav();
      });
    }

    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener("click", (e) => {
        const id = anchor.getAttribute("href");
        if (!id || id === "#") return;

        const target = document.querySelector(id);
        if (!target) return;

        e.preventDefault();
        const offset = header.offsetHeight;
        const top = target.getBoundingClientRect().top + window.scrollY - offset;

        window.scrollTo({ top, behavior: "smooth" });
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /* setupReveal                                                         */
  /* ------------------------------------------------------------------ */

  function setupReveal() {
    const revealEls = document.querySelectorAll(".reveal");

    if (!revealEls.length) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      revealEls.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    if ("IntersectionObserver" in window) {
      const revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { root: null, rootMargin: "0px 0px -8% 0px", threshold: 0.12 }
      );

      revealEls.forEach((el) => revealObserver.observe(el));
    } else {
      revealEls.forEach((el) => el.classList.add("is-visible"));
    }
  }

  /* ------------------------------------------------------------------ */
  /* setupBuildSequence — GSAP + ScrollTrigger                           */
  /* ------------------------------------------------------------------ */

  function setupBuildSequence() {
    if (typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") {
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    const section = document.getElementById("build-sequence");
    if (!section) return;

    const pin = section.querySelector(".build-sequence__pin");
    const video = section.querySelector(".build-sequence__video");
    const steps = gsap.utils.toArray(".build-sequence__step", section);

    if (!pin || !video || steps.length < 3) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      gsap.set(steps, { opacity: 1, y: 0, x: 0, visibility: "visible" });
      video.pause();
      return;
    }

    let buildTimeline = null;
    let isInitialized = false;

    const getScrollDistance = () => {
      const multiplier = window.innerWidth < 768 ? 2.75 : 3.5;
      return Math.round(window.innerHeight * multiplier);
    };

    const hasValidDuration = () => {
      const d = video.duration;
      return Number.isFinite(d) && d > 0;
    };

    const clampTime = (time) => {
      const max = video.duration || 0;
      return Math.max(0, Math.min(time, max));
    };

    const setVideoFromProgress = (progress) => {
      if (!hasValidDuration()) return;

      const p = gsap.utils.clamp(0, 1, progress);
      const target = clampTime(video.duration * (1 - p));

      if (typeof video.fastSeek === "function") {
        try {
          video.fastSeek(target);
          return;
        } catch (_) {
          /* fallback */
        }
      }

      if (Math.abs(video.currentTime - target) > 0.04) {
        video.currentTime = target;
      }
    };

    const snapVideoToBounds = (progress) => {
      if (!hasValidDuration()) return;

      if (progress <= 0.001) {
        video.pause();
        video.currentTime = video.duration;
      } else if (progress >= 0.999) {
        video.pause();
        video.currentTime = 0;
      }
    };

    const killBuildSequence = () => {
      isInitialized = false;
      const existing = ScrollTrigger.getById(BUILD_SEQUENCE_ID);
      if (existing) existing.kill(true);
      if (buildTimeline) {
        buildTimeline.kill();
        buildTimeline = null;
      }
    };

    const syncFromScrollPosition = () => {
      const st = ScrollTrigger.getById(BUILD_SEQUENCE_ID);
      if (!st) return;

      const progress = st.progress;
      setVideoFromProgress(progress);
      if (buildTimeline) buildTimeline.progress(progress);
    };

    const initSequence = () => {
      if (!hasValidDuration() || isInitialized) return;

      killBuildSequence();
      video.pause();

      gsap.set(steps, {
        opacity: 0,
        visibility: "hidden",
        y: 48,
        force3D: true,
      });
      gsap.set(steps[0], { x: -56 });
      gsap.set(steps[1], { x: 56 });
      gsap.set(steps[2], { x: -56 });

      setVideoFromProgress(0);
      video.currentTime = video.duration;

      buildTimeline = gsap.timeline({
        defaults: { ease: "power2.out" },
        scrollTrigger: {
          id: BUILD_SEQUENCE_ID,
          trigger: section,
          start: "center center",
          end: () => `+=${getScrollDistance()}`,
          pin: pin,
          pinSpacing: true,
          scrub: 1,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            setVideoFromProgress(self.progress);
            snapVideoToBounds(self.progress);
          },
          onEnter: (self) => setVideoFromProgress(self.progress),
          onEnterBack: (self) => setVideoFromProgress(self.progress),
          onLeave: () => {
            video.pause();
            video.currentTime = 0;
          },
          onLeaveBack: () => {
            video.pause();
            video.currentTime = video.duration;
          },
        },
      });

      const showStep = (el) => ({
        opacity: 1,
        visibility: "visible",
        y: 0,
        x: 0,
        duration: 0.55,
        ease: "power2.out",
        immediateRender: false,
        onStart: () => gsap.set(el, { visibility: "visible" }),
      });

      const hideStep = (el, exitX) => ({
        opacity: 0,
        y: -28,
        x: exitX,
        duration: 0.45,
        ease: "power2.in",
        onComplete: () => gsap.set(el, { visibility: "hidden" }),
      });

      buildTimeline
        .to(steps[0], showStep(steps[0]), 0.02)
        .to(steps[0], hideStep(steps[0], -40), 0.28)
        .to(steps[1], showStep(steps[1]), 0.36)
        .to(steps[1], hideStep(steps[1], 40), 0.62)
        .to(steps[2], showStep(steps[2]), 0.7)
        .to(steps[2], hideStep(steps[2], -40), 0.96);

      isInitialized = true;
      ScrollTrigger.refresh();
      syncFromScrollPosition();
    };

    const tryInit = () => {
      if (!hasValidDuration()) return false;
      initSequence();
      return isInitialized;
    };

    const onMetadata = () => {
      if (tryInit()) {
        ScrollTrigger.refresh(true);
        syncFromScrollPosition();
      }
    };

    video.addEventListener("loadedmetadata", onMetadata, { once: false });
    video.addEventListener("durationchange", onMetadata);

    if (!tryInit()) {
      video.load();
    }

    let resizeTimer;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        if (!hasValidDuration()) return;
        ScrollTrigger.refresh(true);
        syncFromScrollPosition();
      }, 200);
    });

    return { syncFromScrollPosition, tryInit };
  }

  /* ------------------------------------------------------------------ */
  /* ScrollTrigger refresh (F5 / bfcache)                                */
  /* ------------------------------------------------------------------ */

  function setupScrollRefresh(buildSequenceApi) {
    if (typeof ScrollTrigger === "undefined") return;

    const refreshAll = () => {
      ScrollTrigger.refresh(true);
      buildSequenceApi?.syncFromScrollPosition?.();
    };

    window.addEventListener("load", refreshAll);

    window.addEventListener("pageshow", (event) => {
      refreshAll();
      if (event.persisted) {
        requestAnimationFrame(refreshAll);
      }
    });
  }

  /* ------------------------------------------------------------------ */
  /* Depoimentos + form                                                  */
  /* ------------------------------------------------------------------ */

  function setupDepoimentos() {
    const depoimentosTrack = document.getElementById("depoimentos-track");
    if (!depoimentosTrack) return;

    const prevBtn = document.querySelector('[data-depoimento="prev"]');
    const nextBtn = document.querySelector('[data-depoimento="next"]');

    function scrollDepoimento(direction) {
      const card = depoimentosTrack.querySelector(".depoimento");
      if (!card) return;
      const gap = 16;
      const amount = card.offsetWidth + gap;
      depoimentosTrack.scrollBy({
        left: direction === "next" ? amount : -amount,
        behavior: "smooth",
      });
    }

    prevBtn?.addEventListener("click", () => scrollDepoimento("prev"));
    nextBtn?.addEventListener("click", () => scrollDepoimento("next"));
  }

  function setupForm() {
    const form = document.getElementById("contato-form");
    if (!form) return;

    const validators = {
      nome(value) {
        if (!value.trim()) return "Informe seu nome.";
        if (value.trim().length < 2) return "Nome muito curto.";
        return "";
      },
      email(value) {
        if (!value.trim()) return "Informe seu e-mail.";
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "E-mail inválido.";
        return "";
      },
      telefone(value) {
        if (!value.trim()) return "";
        const digits = value.replace(/\D/g, "");
        if (digits.length < 10) return "Telefone inválido.";
        return "";
      },
      projeto(value) {
        if (!value.trim()) return "Descreva brevemente o projeto.";
        if (value.trim().length < 12) return "Adicione mais detalhes (mín. 12 caracteres).";
        return "";
      },
    };

    function setFieldError(fieldName, message) {
      const wrapper = form.querySelector(`[data-field="${fieldName}"]`);
      const input = form.querySelector(`#${fieldName}`);
      const errorEl = document.getElementById(`${fieldName}-error`);

      if (!wrapper || !errorEl) return;

      wrapper.classList.toggle("field--error", Boolean(message));
      errorEl.textContent = message;

      if (input) {
        input.setAttribute("aria-invalid", message ? "true" : "false");
      }
    }

    function validateForm() {
      let valid = true;
      Object.keys(validators).forEach((name) => {
        const input = form.querySelector(`[name="${name}"]`);
        const value = input ? input.value : "";
        const error = validators[name](value);
        setFieldError(name, error);
        if (error) valid = false;
      });
      return valid;
    }

    form.querySelectorAll(".field__input").forEach((input) => {
      input.addEventListener("blur", () => {
        const name = input.getAttribute("name");
        if (!name || !validators[name]) return;
        setFieldError(name, validators[name](input.value));
      });

      input.addEventListener("input", () => {
        const name = input.getAttribute("name");
        if (!name) return;
        const wrapper = form.querySelector(`[data-field="${name}"]`);
        if (wrapper?.classList.contains("field--error")) {
          setFieldError(name, validators[name](input.value));
        }
      });
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();

      const successEl = document.getElementById("form-success");
      if (successEl) successEl.hidden = true;

      if (!validateForm()) return;

      const submitBtn = form.querySelector('[type="submit"]');
      const submitText = submitBtn?.querySelector(".btn__submit-text");
      const submitLoading = submitBtn?.querySelector(".btn__submit-loading");

      form.classList.add("is-loading");
      if (submitText) submitText.hidden = true;
      if (submitLoading) submitLoading.hidden = false;

      await new Promise((resolve) => setTimeout(resolve, 900));

      form.classList.remove("is-loading");
      if (submitText) submitText.hidden = false;
      if (submitLoading) submitLoading.hidden = true;

      form.reset();
      Object.keys(validators).forEach((name) => setFieldError(name, ""));

      if (successEl) {
        successEl.hidden = false;
        successEl.focus();
      }
    });
  }

  /* ------------------------------------------------------------------ */
  /* Boot                                                                */
  /* ------------------------------------------------------------------ */

  function init() {
    setupHeader();
    setupReveal();
    const buildSequenceApi = setupBuildSequence();
    setupScrollRefresh(buildSequenceApi);
    setupDepoimentos();
    setupForm();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
