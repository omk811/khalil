"use strict";
(() => {
  const reading = document.getElementById("reading");
  const status = document.getElementById("copy-status");
  const copyButton = document.getElementById("copy-memo");
  const applyReading = (large) => {
    document.body.classList.toggle("large-text", large);
    reading.setAttribute("aria-pressed", String(large));
    reading.textContent = large ? "حجم الخط المعتاد" : "تكبير الخط";
  };
  try {
    applyReading(localStorage.getItem("khalil-reading-large") === "true");
  } catch {
    /* Reading controls also work without storage. */
  }
  document.getElementById("tools").hidden = false;
  document.getElementById("memo-tools").hidden = false;
  reading.addEventListener("click", () => {
    const large = !document.body.classList.contains("large-text");
    applyReading(large);
    try {
      localStorage.setItem("khalil-reading-large", String(large));
    } catch {
      /* Optional preference only. */
    }
  });
  document
    .getElementById("print")
    .addEventListener("click", () => window.print());

  copyButton.addEventListener("click", async () => {
    const memo = document.querySelector(".memo");
    copyButton.disabled = true;
    try {
      if (!navigator.clipboard?.writeText)
        throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(memo.innerText.trim());
      status.textContent = "نُسخ نص المذكرة.";
    } catch {
      const range = document.createRange();
      range.selectNodeContents(memo);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent =
        "تعذّر النسخ التلقائي. حُدّد النص؛ استخدم أمر النسخ في جهازك.";
    } finally {
      copyButton.disabled = false;
    }
  });

  const links = [...document.querySelectorAll(".section-nav a")];
  const sections = links.map((link) =>
    document.querySelector(link.getAttribute("href")),
  );
  let scheduled = false;
  const updateCurrent = () => {
    scheduled = false;
    // The mobile navigation wraps naturally when fonts grow; use its live height.
    const header = document.querySelector(".site-header");
    const sidebar = document.querySelector(".sidebar");
    const mobile = window.matchMedia("(max-width: 900px)").matches;
    sidebar.style.top = `${header.offsetHeight}px`;
    const offset =
      header.offsetHeight + (mobile ? sidebar.offsetHeight : 0) + 32;
    document.documentElement.style.scrollPaddingTop = `${offset}px`;
    let active = sections[0];
    for (const section of sections) {
      if (section.getBoundingClientRect().top <= offset) active = section;
    }
    if (
      window.scrollY + window.innerHeight >=
      document.documentElement.scrollHeight - 8
    )
      active = sections.at(-1);
    links.forEach((link) => {
      if (link.hash === `#${active.id}`)
        link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  };
  const scheduleUpdate = () => {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(updateCurrent);
    }
  };
  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", scheduleUpdate);
  window.addEventListener("pageshow", scheduleUpdate);
  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(scheduleUpdate);
    observer.observe(document.querySelector(".site-header"));
    observer.observe(document.querySelector(".sidebar"));
  }
  updateCurrent();

  // Include supplementary resource links in print even if the disclosure is closed.
  const details = document.querySelector(".resource-details");
  let wasOpen = details.open;
  window.addEventListener("beforeprint", () => {
    wasOpen = details.open;
    details.open = true;
  });
  window.addEventListener("afterprint", () => {
    details.open = wasOpen;
  });
})();
