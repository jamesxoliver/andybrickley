/* ==========================================================================
   UNIVERSAL LIFE-TIMELINE ENGINE (timeline.js)
   Zero subject-specific code. Drop this into any vertical life-timeline
   edition to power:
     - Lazy chart rendering as chapters scroll into view
     - Multi-panel Liquid Glass tabbed cards
     - Scroll-synced floating chapter dock
     - Smooth GPU chapter reveals
   ========================================================================== */
(function () {
  "use strict";

  const chartRegistry = new Map(); // id -> { fn, rendered }
  let chartObserver = null;

  function isElementVisible(el) {
    if (!el) return false;
    if (el.closest("[hidden]")) return false;
    return el.offsetWidth > 0 || el.getClientRects().length > 0;
  }

  function renderChartById(id, force) {
    const entry = chartRegistry.get(id);
    if (!entry) return;
    const el = document.getElementById(id);
    if (!el || !isElementVisible(el)) return;
    if (entry.rendered && !force) {
      if (window.echarts) {
        const inst = window.echarts.getInstanceByDom(el);
        if (inst) inst.resize();
      }
      return;
    }
    entry.rendered = true;
    entry.fn();
    if (window.echarts) {
      const inst = window.echarts.getInstanceByDom(el);
      if (inst) requestAnimationFrame(() => inst.resize());
    }
  }

  function renderVisibleIn(root) {
    if (!root) return;
    root.querySelectorAll(".echart-box[id]").forEach((el) => {
      renderChartById(el.id, false);
    });
  }

  function ensureChartObserver() {
    if (chartObserver) return chartObserver;
    if (!("IntersectionObserver" in window)) return null;
    chartObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            renderChartById(e.target.id, false);
          }
        });
      },
      { rootMargin: "280px 0px", threshold: 0.01 }
    );
    return chartObserver;
  }

  function registerChart(id, fn) {
    chartRegistry.set(id, { fn, rendered: false });
    const el = document.getElementById(id);
    if (!el) return;
    const obs = ensureChartObserver();
    if (obs) {
      obs.observe(el);
    } else if (isElementVisible(el)) {
      renderChartById(id, false);
    }
  }

  function positionSlider(container, instant) {
    if (!container) return;
    const active = container.querySelector(".tl-tab.active, .seg-tab.active");
    if (!active) return;
    let slider = container.querySelector(":scope > .tab-slider");
    if (!slider) {
      slider = document.createElement("span");
      slider.className = "tab-slider";
      slider.setAttribute("aria-hidden", "true");
      container.insertBefore(slider, container.firstChild);
    }
    const left = active.offsetLeft;
    const width = active.offsetWidth;
    if (width <= 0) return;
    if (instant) {
      slider.style.transition = "none";
      slider.style.transform = `translate3d(${left}px, 0, 0)`;
      slider.style.width = `${width}px`;
      void slider.offsetWidth;
      slider.style.transition = "";
    } else {
      slider.style.transform = `translate3d(${left}px, 0, 0)`;
      slider.style.width = `${width}px`;
    }
  }

  function syncAllSliders() {
    document.querySelectorAll(".tl-tabs, .seg-tabs").forEach((c) => positionSlider(c, true));
  }

  function initTabbedCards() {
    document.querySelectorAll(".tl-tabs[data-tab-group]").forEach((bar) => {
      const group = bar.dataset.tabGroup;
      const card = bar.closest(".tl-card") || document;
      bar.addEventListener("click", (e) => {
        const btn = e.target.closest(".tl-tab[data-target]");
        if (!btn) return;
        const target = btn.dataset.target;
        bar.querySelectorAll(".tl-tab").forEach((b) => {
          const isAct = b === btn;
          b.classList.toggle("active", isAct);
          b.setAttribute("aria-selected", isAct ? "true" : "false");
        });
        positionSlider(bar, false);

        card.querySelectorAll(`.tl-panel[data-group="${group}"]`).forEach((panel) => {
          const show = panel.dataset.panel === target;
          panel.hidden = !show;
          if (show) {
            requestAnimationFrame(() => {
              renderVisibleIn(panel);
              panel.querySelectorAll(".seg-tabs").forEach((s) => positionSlider(s, true));
            });
          }
        });
      });
    });

    // Keep any .seg-tabs slider & aria-selected synced on click
    document.addEventListener("click", (e) => {
      const seg = e.target.closest(".seg-tab");
      if (seg && seg.parentElement) {
        seg.parentElement.querySelectorAll(".seg-tab").forEach((b) => {
          b.setAttribute("aria-selected", b === seg ? "true" : "false");
        });
        requestAnimationFrame(() => positionSlider(seg.parentElement, false));
      }
    });
  }

  function initChapterDock() {
    const dock = document.getElementById("tl-dock");
    const hero = document.querySelector(".tl-hero");
    if (!dock) return;

    const track = dock.querySelector(".tl-dock-track");
    const links = Array.from(dock.querySelectorAll(".tl-dock-link[href^='#']"));
    const chapters = links
      .map((a) => document.querySelector(a.getAttribute("href")))
      .filter(Boolean);

    let slider = track ? track.querySelector(":scope > .tl-dock-slider") : null;
    if (track && !slider) {
      slider = document.createElement("span");
      slider.className = "tl-dock-slider";
      slider.setAttribute("aria-hidden", "true");
      track.insertBefore(slider, track.firstChild);
    }

    const moveDockSlider = (activeLink, instant) => {
      if (!slider || !activeLink) return;
      const left = activeLink.offsetLeft;
      const width = activeLink.offsetWidth;
      if (width <= 0) return;
      if (instant) {
        slider.style.transition = "none";
        slider.style.transform = `translate3d(${left}px, 0, 0)`;
        slider.style.width = `${width}px`;
        void slider.offsetWidth;
        slider.style.transition = "";
      } else {
        slider.style.transform = `translate3d(${left}px, 0, 0)`;
        slider.style.width = `${width}px`;
      }
    };

    const setActive = (id, instant) => {
      let activeLink = null;
      links.forEach((a) => {
        const isAct = a.getAttribute("href") === `#${id}`;
        a.classList.toggle("is-active", isAct);
        if (isAct) activeLink = a;
      });
      chapters.forEach((ch) => {
        ch.classList.toggle("is-reading", ch.id === id);
      });
      if (activeLink) {
        moveDockSlider(activeLink, instant);
        if (track && track.scrollWidth > track.clientWidth) {
          const targetScroll = activeLink.offsetLeft - (track.clientWidth - activeLink.offsetWidth) / 2;
          track.scrollTo({ left: Math.max(0, targetScroll), behavior: "smooth" });
        }
      }
    };

    if (links[0]) {
      requestAnimationFrame(() => moveDockSlider(dock.querySelector(".tl-dock-link.is-active") || links[0], true));
    }
    window.addEventListener("resize", () => {
      requestAnimationFrame(() => moveDockSlider(dock.querySelector(".tl-dock-link.is-active") || links[0], true));
    });

    if ("IntersectionObserver" in window && hero) {
      const heroObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            dock.classList.toggle("is-visible", !e.isIntersecting);
            if (!e.isIntersecting) {
              requestAnimationFrame(() => moveDockSlider(dock.querySelector(".tl-dock-link.is-active") || links[0], true));
            }
          });
        },
        { threshold: 0.08 }
      );
      heroObs.observe(hero);
    } else {
      dock.classList.add("is-visible");
    }

    if ("IntersectionObserver" in window && chapters.length) {
      const chObs = new IntersectionObserver(
        (entries) => {
          const visible = entries
            .filter((e) => e.isIntersecting)
            .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
          if (visible.length) {
            setActive(visible[0].target.id, false);
          }
        },
        { rootMargin: "-18% 0px -58% 0px", threshold: 0.01 }
      );
      chapters.forEach((ch) => chObs.observe(ch));
    }
  }

  function initReveals() {
    const targets = document.querySelectorAll(".tl-chapter, .tl-beat, .tl-signoff");
    if (!("IntersectionObserver" in window)) return;
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-visible");
            obs.unobserve(e.target);
          }
        });
      },
      { threshold: 0.04, rootMargin: "0px 0px -24px 0px" }
    );
    targets.forEach((el, idx) => {
      if (idx === 0) return; // First chapter visible immediately
      el.classList.add("tl-reveal");
      obs.observe(el);
    });
  }

  function initSpineFill() {
    const track = document.querySelector(".tl-journey-track");
    if (!track) return;
    let fill = track.querySelector(":scope > .tl-spine-fill");
    if (!fill) {
      fill = document.createElement("span");
      fill.className = "tl-spine-fill";
      fill.setAttribute("aria-hidden", "true");
      track.insertBefore(fill, track.firstChild);
    }
    let ticking = false;
    const update = () => {
      ticking = false;
      const rect = track.getBoundingClientRect();
      const maxH = Math.max(0, track.offsetHeight - 68);
      const anchorY = window.innerHeight * 0.42;
      const scrolled = anchorY - rect.top - 28;
      const clamped = Math.max(0, Math.min(maxH, scrolled));
      fill.style.height = `${clamped}px`;
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    update();
  }

  function initLightbox() {
    let box = document.getElementById("tl-lightbox");
    if (!box) {
      box = document.createElement("div");
      box.id = "tl-lightbox";
      box.className = "tl-lightbox";
      box.hidden = true;
      box.setAttribute("role", "dialog");
      box.setAttribute("aria-modal", "true");
      box.innerHTML =
        '<div class="tl-lightbox-card">' +
        '<button type="button" class="tl-lightbox-close" aria-label="Close photo">×</button>' +
        '<img src="" alt="" />' +
        '<div class="tl-lightbox-cap"></div>' +
        "</div>";
      document.body.appendChild(box);
    }
    const imgEl = box.querySelector("img");
    const capEl = box.querySelector(".tl-lightbox-cap");
    const closeBtn = box.querySelector(".tl-lightbox-close");

    const close = () => {
      box.classList.remove("is-open");
      setTimeout(() => {
        box.hidden = true;
      }, 220);
    };

    document.addEventListener("click", (e) => {
      const btn = e.target.closest(".tl-artifact");
      if (!btn) return;
      const srcImg = btn.querySelector("img");
      if (!srcImg) return;
      imgEl.src = srcImg.dataset.full || srcImg.src;
      imgEl.alt = srcImg.alt || "";
      const cap = btn.querySelector(".tl-artifact-cap");
      capEl.textContent = cap ? cap.textContent : srcImg.alt || "";
      box.hidden = false;
      requestAnimationFrame(() => box.classList.add("is-open"));
    });

    closeBtn.addEventListener("click", close);
    box.addEventListener("click", (e) => {
      if (e.target === box) close();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !box.hidden) close();
    });
  }

  function init() {
    initTabbedCards();
    initChapterDock();
    initReveals();
    initSpineFill();
    initLightbox();
    syncAllSliders();

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(syncAllSliders);
    }
    window.addEventListener("resize", () => {
      requestAnimationFrame(() => {
        syncAllSliders();
        if (window.echarts) {
          document.querySelectorAll(".echart-box[id]").forEach((el) => {
            if (!isElementVisible(el)) return;
            const inst = window.echarts.getInstanceByDom(el);
            if (inst) inst.resize();
          });
        }
      });
    });
  }

  window.TimelineEngine = {
    registerChart,
    renderChartById,
    renderVisibleIn,
    positionSlider,
    syncAllSliders,
    init,
  };
})();
