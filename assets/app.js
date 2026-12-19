/* VAYUMED catalogue, detail pages, lead gate and Google Sheets integration. */
const GOOGLE_SHEETS_WEB_APP_URL = "https://script.google.com/macros/s/AKfycbwYkuCpoluAxv53A7bcXGwmf76L-tcFykSYt8Tn3hI1AQdvajAaSnqqXttXNpGl6IgHjQ/exec"; // Add your deployed Apps Script Web App URL before launch.
const PHONE = "+919989271777";
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const verified = () => sessionStorage.getItem("vayumedLeadVerified") === "true";
const gate = $("#leadGate");
let previousFocus;
let afterGate = null;
function showGate(next) {
  previousFocus = document.activeElement;
  for (const el of $$("header, main, footer, .topbar, .skip")) el.inert = true;
  afterGate = next || null;
  gate?.classList.remove("hidden");
  document.body.style.overflow = "hidden";
  $("#leadName")?.focus({ preventScroll: true });
}
function hideGate() {
  gate?.classList.add("hidden");
  document.body.style.overflow = "";
  for (const el of $$("header, main, footer, .topbar, .skip")) el.inert = false;
  previousFocus?.focus({ preventScroll: true });
}
function toast(message) {
  const t = $("#toast");
  if (!t) return;
  t.textContent = message;
  t.classList.remove("hidden");
  setTimeout(() => t.classList.add("hidden"), 4200);
}
function safeText(value) {
  return String(value).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
}
function card(p) {
  return `<article class="tile-card"><a href="${p.slug || p.id}.html" class="product-card-link protected-link" aria-label="View ${safeText(p.title)} details"><div class="tile-image"><img src="assets/equipment/${p.id}.jpg" alt="${safeText(p.title)} medical equipment" loading="lazy"></div><div class="tile-body"><span class="tile-category">${safeText(p.category.toUpperCase())}</span><h3>${safeText(p.title)}</h3><p>${safeText(p.variants.slice(0, 3).join(" · "))}</p><span class="tile-link">View details →</span></div></a></article>`;
}
function renderTiles() {
  const home = $("#homeTiles"),
    grid = $("#equipmentTiles");
  if (home) home.innerHTML = products.slice(0, 8).map(card).join("");
  if (!grid) return;
  const search = $("#categorySearch");
  function updateResults() {
    const terms = search.value.toLowerCase().trim().split(/\s+/);
    const matches = products.filter((p) => {
      const text = [p.title, p.category, p.keywords, ...p.variants].join(" ").toLowerCase();
      return terms.every((term) => text.includes(term));
    });
    $("#resultCount").textContent = matches.length + (matches.length === 1 ? " category" : " categories");
    grid.innerHTML = matches.map(card).join("") ||
      '<p class="no-results">No equipment found. Try a different name or <button class="text-link">clear search</button>.</p>';
  }
  search.addEventListener("input", updateResults);
  grid.addEventListener("click", (event) => {
    if (!event.target.closest(".no-results button")) return;
    search.value = "";
    updateResults();
    search.focus();
  });
  updateResults();
}
function renderDetail() {
  const root = $("#productDetail");
  if (!root) return;
  const id = root.dataset.id || new URLSearchParams(location.search).get("id");
  const p = products.find((item) => item.id === id);
  if (!p) return;
  if (!root.dataset.id) {
    location.replace((p.slug || p.id) + ".html");
    return;
  }
  $(".variant-list", root).innerHTML = p.variants
    .map((v) => `<div class="variant">${safeText(v)}</div>`).join("");
  $("#rentalEnquiry")?.addEventListener("click", () => enquire(p, "Rental"));
  $("#salesEnquiry")?.addEventListener("click", () => enquire(p, "Purchase"));
}
function enquire(p, type) {
  if (!verified()) {
    showGate(() => enquire(p, type));
    return;
  }
  const text = `Hello VAYUMED, I would like to enquire about ${p.title} (${type}). Please share availability and details.`;
  location.href = `https://wa.me/${PHONE.replace("+", "")}?text=${encodeURIComponent(text)}`;
}
function applyGate() {
  const unlocked = verified();
  if (unlocked && !document.querySelector(".tile-card")) renderTiles();
  $$(".protected-content").forEach((el) =>
    el.classList.toggle("locked", !unlocked),
  );
  $("#homeGateHint")?.classList.toggle(
    "visible",
    !unlocked && !!$("#homeTiles"),
  );
  $("#equipmentGateHint")?.classList.toggle(
    "visible",
    !unlocked && !!$("#equipmentTiles"),
  );
  $("#detailGateHint")?.classList.toggle(
    "visible",
    !unlocked && !!$("#productDetail"),
  );
  $$(".category-links").forEach((el) => el.hidden = unlocked);
  const search = $("#categorySearch");
  if (search) search.closest(".catalogue-bar").hidden = !unlocked;
}
function wireGate() {
  document.addEventListener("click", (event) => {
    const link = event.target.closest(".protected-link");
    if (link && !verified()) {
      event.preventDefault();
      showGate(() => location.assign(link.href));
    } else if (event.target.closest(".open-gate")) {
      showGate();
    }
  });
  $("#closeGate")?.addEventListener("click", hideGate);
  gate?.addEventListener("click", (e) => {
    if (e.target === gate) hideGate();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !gate?.classList.contains("hidden")) hideGate();
  });
  $("#leadForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.currentTarget,
      fd = new FormData(form),
      name = String(fd.get("name") || "").trim(),
      mobile = String(fd.get("mobile") || "").replace(/\D/g, ""),
      email = String(fd.get("email") || "").trim(),
      interest = String(fd.get("interest") || "");
    const err = $("#leadError");
    err.textContent = "";
    if (name.length < 2) {
      err.textContent = "Please enter your full name.";
      return;
    }
    if (!/^[6-9]\d{9}$/.test(mobile)) {
      err.textContent = "Please enter a valid 10-digit Indian mobile number.";
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      err.textContent = "Please enter a valid email address.";
      return;
    }
    const lead = {
      timestamp: new Date().toISOString(),
      name,
      mobile,
      email,
      interest,
      source: "VAYUMED website",
      page: location.pathname + location.search,
    };
    const submit = form.querySelector("button");
    submit.disabled = true;
    submit.textContent = "Please wait...";
    if (GOOGLE_SHEETS_WEB_APP_URL) {
      try {
        await fetch(GOOGLE_SHEETS_WEB_APP_URL, {
          signal: AbortSignal.timeout(10000),
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(lead),
        });
      } catch (ex) {
        console.error("Lead submission error", ex);
      }
    }
    submit.disabled = false;
    submit.textContent = "Unlock catalogue";
    const stillOpen = !gate.classList.contains("hidden");
    sessionStorage.setItem("vayumedLeadVerified", "true");
    sessionStorage.setItem("vayumedLeadName", name);
    if (stillOpen) hideGate();
    form.reset();
    applyGate();
    toast(`Thank you, ${name}. Equipment catalogue unlocked.`);
    if (stillOpen && afterGate) {
      const callback = afterGate;
      afterGate = null;
      setTimeout(callback, 100);
    }
  });
}
function wireContact() {
  const panel = document.createElement("dialog");
  panel.className = "contact-panel";
  panel.setAttribute("aria-labelledby", "contactTitle");
  panel.innerHTML = `
    <form method="dialog"><button class="modal-close" aria-label="Close">&times;</button></form>
    <p class="eyebrow">VAYUMED</p>
    <h2 id="contactTitle">Call our team</h2>
    <a class="contact-number" href="tel:${PHONE}">+91 9989 271 777</a>
    <p class="muted" role="status">Calling requires a phone app. You can also copy the number or contact us on WhatsApp.</p>
    <a class="btn btn-primary" href="tel:${PHONE}">Open calling app</a>
    <button class="btn btn-outline-dark">Copy number</button>
    <a class="text-link" href="https://wa.me/${PHONE.slice(1)}">Chat on WhatsApp</a>`;
  document.body.append(panel);

  const status = $('[role="status"]', panel);
  const hint = status.textContent;
  $(".btn-outline-dark", panel).addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(PHONE);
      status.textContent = "Phone number copied.";
    } catch {
      const range = document.createRange();
      range.selectNodeContents($(".contact-number", panel));
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = "Number selected. Use your device's Copy command.";
    }
  });
  document.addEventListener("click", (event) => {
    const trigger = event.target.closest('.contact-options, a[href^="tel:"]');
    if (!trigger || panel.contains(trigger) || event.defaultPrevented) return;
    const mobile = navigator.userAgentData?.mobile ?? /Android|iPhone/i.test(navigator.userAgent);
    if (trigger.matches("a") && (mobile || event.ctrlKey || event.metaKey)) return;
    event.preventDefault();
    status.textContent = hint;
    panel.showModal();
  });
}
// Use the original local illustration if a photo cannot be loaded.
document.addEventListener("error", (event) => {
  const img = event.target;
  if (img instanceof HTMLImageElement && img.matches(".tile-image img, .detail-photo") && img.src.endsWith(".jpg")) {
    img.src = img.src.replace(/\.jpg$/, ".svg");
  }
}, true);

const photoCredits = [
  ["https://commons.wikimedia.org/wiki/File:O2-Konzentrator.jpg", "O2-Konzentrator.jpg", "Karsten Riedel", "https://creativecommons.org/licenses/by-sa/3.0/", "CC BY-SA 3.0"],
  ["https://commons.wikimedia.org/wiki/File:Oxygen_cylinders.jpg", "Oxygen cylinders.jpg", "Cjp24", "https://creativecommons.org/licenses/by-sa/4.0", "CC BY-SA 4.0"],
  ["https://commons.wikimedia.org/wiki/File:Medline_F-1_manual_wheelchair_1.JPG", "Medline F-1 manual wheelchair 1.JPG", "Stephen B Calvert Clariosophic", "https://creativecommons.org/licenses/by-sa/4.0", "CC BY-SA 4.0"],
  ["https://commons.wikimedia.org/wiki/File:Hospital_Bed_2011.JPG", "Hospital Bed 2011.JPG", "Blogotron", "https://creativecommons.org/publicdomain/zero/1.0/deed.en", "CC0"],
  ["https://commons.wikimedia.org/wiki/File:LaerdalPortableSuction.jpg", "LaerdalPortableSuction.jpg", "PeterEasthope", "https://creativecommons.org/licenses/by-sa/4.0", "CC BY-SA 4.0"],
  ["https://commons.wikimedia.org/wiki/File:BiPap_Vision_ventillator.JPG", "BiPap Vision ventillator.JPG", "BrokenSphere", "https://creativecommons.org/licenses/by-sa/3.0/", "CC BY-SA 3.0"],
  ["https://commons.wikimedia.org/wiki/File:CPAP_machine.jpg", "CPAP machine.jpg", "Mnalis", "https://creativecommons.org/publicdomain/zero/1.0/deed.en", "CC0"],
  ["https://commons.wikimedia.org/wiki/File:IPK.JPG", "IPK.JPG", "Enter", "https://creativecommons.org/licenses/by-sa/4.0/", "CC BY-SA 4.0"],
  ["https://commons.wikimedia.org/wiki/File:Syringe_infusion_pump.jpg", "Syringe infusion pump.jpg", "Shyamal", "https://creativecommons.org/licenses/by-sa/4.0", "CC BY-SA 4.0"],
  ["https://commons.wikimedia.org/wiki/File:PatientMonitor-1.jpg", "PatientMonitor-1.jpg", "副局長", "https://creativecommons.org/licenses/by-sa/4.0", "CC BY-SA 4.0"],
  ["https://commons.wikimedia.org/wiki/File:Monitoreo_ambulaorio_de_presion_arterial.jpg", "Monitoreo ambulaorio de presion arterial.jpg", "Ganímedes", "https://creativecommons.org/licenses/by-sa/4.0", "CC BY-SA 4.0"],
];

function renderCredits() {
  const footer = $("footer");
  const credits = document.createElement("details");
  credits.className = "container photo-credits";
  credits.innerHTML = `<summary>Equipment photo credits</summary>
    <p>Example equipment shown for reference. Models and availability may vary. Photos from Wikimedia Commons are displayed at different sizes and may be cropped to fit the cards.</p>
    <ul>${photoCredits.map(([source, title, author, license, label]) =>
      `<li><a href="${source}">${safeText(title)}</a> by ${safeText(author)} &middot; <a href="${license}">${label}</a></li>`
    ).join("")}</ul>`;
  footer.append(credits);
}

function init() {
  renderCredits();
  wireContact();
  renderDetail();
  wireGate();
  $("#year") && ($("#year").textContent = new Date().getFullYear());
  const menu = $("#menuToggle"),
    nav = $("#mainNav");
  function closeMenu() {
    nav.classList.remove("open");
    menu.setAttribute("aria-expanded", "false");
  }
  nav.addEventListener("click", closeMenu);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("open")) {
      closeMenu();
      menu.focus();
    }
  });
  if ($("#equipmentTiles") && new URLSearchParams(location.search).get("type") === "rental") {
    $(".page-hero h1").textContent = "Medical equipment rental";
    $(".page-hero p:not(.eyebrow)").textContent = "Choose equipment to ask about rental periods, pricing and delivery.";
    nav.querySelector("[aria-current]")?.removeAttribute("aria-current");
    nav.querySelector('[href*="type=rental"]').setAttribute("aria-current", "page");
  }
  menu?.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    menu.setAttribute("aria-expanded", String(open));
  });
  applyGate();
}
document.addEventListener("DOMContentLoaded", init);
