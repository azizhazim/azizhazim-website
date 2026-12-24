(() => {
  "use strict";
  const root = document.documentElement;
  root.classList.add("js-ready");
  const themeButton = document.querySelector(".theme-toggle");
  const menuButton = document.querySelector(".mobile-menu");
  const navigation = document.querySelector(".nav-links");
  const themeColor = document.querySelector('meta[name="theme-color"]');

  function updateThemeButton() {
    const isLight = root.dataset.theme === "light";
    const label = `Switch to ${isLight ? "dark" : "light"} mode`;
    themeButton.setAttribute("aria-label", label);
    themeButton.title = label;
    themeColor.content = isLight ? "#f7f6f1" : "#151514";
  }
  updateThemeButton();
  themeButton.addEventListener("click", () => {
    root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light";
    try {
      localStorage.setItem("aziz.theme", root.dataset.theme);
    } catch (_) {}
    updateThemeButton();
  });

  function setMenu(open) {
    navigation.classList.toggle("is-open", open);
    menuButton.setAttribute("aria-expanded", String(open));
    if (open) navigation.querySelector("a").focus({ preventScroll: true });
  }
  menuButton.addEventListener("click", () =>
    setMenu(menuButton.getAttribute("aria-expanded") !== "true"),
  );
  document.querySelector(".site-nav").addEventListener("click", (event) => {
    if (event.target.closest("a")) setMenu(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menuButton.getAttribute("aria-expanded") === "true") {
      setMenu(false);
      menuButton.focus();
    }
  });
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".site-nav")) setMenu(false);
  });
  window.matchMedia("(max-width: 690px)").addEventListener("change", () => setMenu(false));

  // Keep keyboard focus on the same control when the featured project changes.
  const showcase = document.querySelector(".showcase");
  const stack = showcase.querySelector(".stack");
  const layers = Array.from(stack.querySelectorAll(".window"));
  const count = showcase.querySelector(".deck-caption .label");
  const link = showcase.querySelector(".deck-caption a");
  const positions = ["front", "rear"];
  let active = 0;
  function cycle(delta) {
    active = (active + delta + layers.length) % layers.length;
    layers.forEach((item, i) => {
      const position = positions[(i - active + layers.length) % layers.length] ?? "reserve";
      item.classList.remove("front", "rear", "reserve");
      item.classList.add(position);
    });
    const project = layers[active].dataset;
    count.textContent = active + 1 + " / " + layers.length;
    link.href = project.url;
    link.querySelector("span").textContent = project.project;
  }
  showcase.querySelectorAll("button").forEach((button) => {
    button.hidden = false;
    button.addEventListener("click", () => cycle(button.classList.contains("next") ? 1 : -1));
  });
  let touch;
  stack.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "touch" || !event.isPrimary) return;
    touch = event;
  });
  stack.addEventListener("pointercancel", () => {
    touch = null;
  });
  stack.addEventListener("pointerup", (event) => {
    if (!touch || touch.pointerId !== event.pointerId) return;
    const dx = event.clientX - touch.clientX;
    const dy = event.clientY - touch.clientY;
    touch = null;
    if (Math.abs(dx) > Math.max(36, Math.abs(dy) * 1.5)) cycle(dx < 0 ? 1 : -1);
  });

  // Open the correct disclosure for policy links, including initial page loads.
  function openPolicy(hash) {
    const target = document.getElementById(hash.slice(1));
    if (target instanceof HTMLDetailsElement) target.open = true;
  }
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", () => openPolicy(anchor.hash));
  });
  window.addEventListener("hashchange", () => openPolicy(location.hash));
  openPolicy(location.hash);

  // Display current local time with the correct daylight saving abbreviation.
  const clock = document.querySelector(".local-time");
  const texasTime = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  });
  function updateClock() {
    const now = new Date();
    clock.dateTime = now.toISOString();
    clock.textContent = texasTime.format(now);
  }
  updateClock();
  setInterval(updateClock, 15000);
  window.addEventListener("pageshow", updateClock);

  const copyButton = document.querySelector("button.copy");
  const copyStatus = document.querySelector(".copy-status");
  const address = document.querySelector(".mail a");
  let clearCopy;
  copyButton.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(address.textContent);
      copyButton.classList.add("done");
      copyStatus.textContent = "Email copied";
    } catch {
      const range = document.createRange();
      range.selectNodeContents(address);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      copyStatus.textContent = "Email selected. Use Copy to save it.";
    }
    clearTimeout(clearCopy);
    clearCopy = setTimeout(() => {
      copyButton.classList.remove("done");
      copyStatus.textContent = "";
    }, 2500);
  });

  // Layered depth: the hero figure and the product screens drift a few pixels with the pointer.
  const finePointer = matchMedia(
    "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
  );
  document.querySelectorAll(".hero-main, .screens, .store-gallery").forEach((area) => {
    let queued = false;
    area.addEventListener("pointermove", (event) => {
      if (queued || !finePointer.matches) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        const rect = area.getBoundingClientRect();
        area.style.setProperty("--px", ((event.clientX - rect.left) / rect.width - 0.5).toFixed(3));
        area.style.setProperty("--py", ((event.clientY - rect.top) / rect.height - 0.5).toFixed(3));
      });
    });
    area.addEventListener("pointerleave", () => {
      area.style.removeProperty("--px");
      area.style.removeProperty("--py");
    });
  });

  // Product screens and sections arrive once, the first time each one is seen.
  const features = document.querySelectorAll(".feature, .reveal");
  if ("IntersectionObserver" in window) {
    const seen = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-seen");
          seen.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -18% 0px" },
    );
    features.forEach((feature) => seen.observe(feature));
  } else features.forEach((feature) => feature.classList.add("is-seen"));

  const sections = ["work", "pricing", "about", "faq", "contact"].map((id) =>
    document.getElementById(id),
  );
  const tabs = Array.from(navigation.querySelectorAll("a"));
  let lastActive;
  function currentSection() {
    const y = Math.min(240, innerHeight * 0.34);
    const current = sections.filter((section) => section.getBoundingClientRect().top < y).pop();
    const active = current?.id;
    if (active === lastActive) return;
    lastActive = active;
    tabs.forEach((link) => {
      if (link.hash === "#" + active) {
        link.setAttribute("aria-current", "location");
      } else link.removeAttribute("aria-current");
    });
  }
  currentSection();
  let scheduled = false;
  window.addEventListener(
    "scroll",
    () => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => {
        currentSection();
        scheduled = false;
      });
    },
    { passive: true },
  );
  window.addEventListener("resize", currentSection);
  document.addEventListener("focusin", (event) => {
    if (!event.target.closest(".site-nav")) setMenu(false);
  });

  const form = document.querySelector('form[name="studio-preview"]');
  const status = document.querySelector("#form-status");
  const submit = form.querySelector('button[type="submit"]');
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submit.disabled || !form.reportValidity()) return;
    if (!/(^|\.)azizhazim\.com$/.test(location.hostname)) {
      status.textContent = "Preview only. Your message hasn’t been sent.";
      return;
    }
    submit.disabled = true;
    submit.querySelector("span").textContent = "Sending…";
    form.setAttribute("aria-busy", "true");
    status.dataset.state = "pending";
    status.textContent = "Sending your message…";
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch("/", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams(new FormData(form)).toString(),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error("Submission failed");
      status.dataset.state = "success";
      status.textContent = "Thanks! Your preview request has been sent. I’ll be in touch by email.";
      form.reset();
    } catch (_) {
      status.dataset.state = "error";
      status.textContent =
        "Your message couldn’t be confirmed. Please try again, or email studio@azizhazim.com. Your text is still here.";
    } finally {
      window.clearTimeout(timeout);
      form.removeAttribute("aria-busy");
      submit.disabled = false;
      submit.querySelector("span").textContent = "Request my free preview";
    }
  });
})();
