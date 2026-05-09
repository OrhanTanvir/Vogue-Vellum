const state = {
  category: "All",
  products: []
};

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0
});

document.addEventListener("DOMContentLoaded", () => {
  bindFilters();
  bindForms();
  loadProducts();
  loadMetrics();
});

function bindFilters() {
  document.querySelectorAll("[data-category]").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelectorAll("[data-category]").forEach((item) => item.classList.remove("active"));
      button.classList.add("active");
      state.category = button.dataset.category;
      renderProducts();
    });
  });
}

function bindForms() {
  connectForm("lead-form", "/api/leads", "lead-status", "You are on the next edit.");
  connectForm("partner-form", "/api/partners", "partner-status", "Application received. We will review your fit.");
  connectForm("brand-form", "/api/brand-inquiries", "brand-status", "Campaign request received.");
}

async function loadProducts() {
  const response = await fetch("/api/products");
  state.products = await response.json();
  renderProducts();
}

async function loadMetrics() {
  const response = await fetch("/api/metrics");
  const metrics = await response.json();
  document.querySelector("#metric-products").textContent = metrics.products;
  document.querySelector("#metric-commission").textContent = `${metrics.averageCommission}%`;
  document.querySelector("#metric-leads").textContent = metrics.leads;
  document.querySelector("#metric-clicks").textContent = metrics.clicks;
}

function renderProducts() {
  const grid = document.querySelector("#product-grid");
  const products = state.category === "All"
    ? state.products
    : state.products.filter((product) => product.category === state.category);

  if (!products.length) {
    grid.innerHTML = `<p class="panel-copy">No products in this edit yet.</p>`;
    return;
  }

  grid.innerHTML = products.map((product) => `
    <article class="product-card">
      <img src="${escapeAttribute(product.image_url)}" alt="${escapeAttribute(product.name)}">
      <div class="product-body">
        <div class="product-kicker">
          <span>${escapeHtml(product.brand)}</span>
          <span>${escapeHtml(product.category)}</span>
        </div>
        <h3>${escapeHtml(product.name)}</h3>
        <div class="product-meta">
          <strong>${money.format(Number(product.price || 0))}</strong>
          <span>${Number(product.commission_rate || 0)}% commission</span>
        </div>
        <div class="tag-row">
          ${(product.tags || []).map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join("")}
        </div>
        <button class="button dark product-link" type="button" data-product-id="${escapeAttribute(product.id)}">Track affiliate click</button>
      </div>
    </article>
  `).join("");

  grid.querySelectorAll("[data-product-id]").forEach((button) => {
    button.addEventListener("click", async () => {
      const product = state.products.find((item) => item.id === button.dataset.productId);
      await fetch("/api/clicks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ product_id: product.id, campaign: "product-card" })
      });
      button.textContent = "Click tracked";
      loadMetrics();
      setTimeout(() => {
        button.textContent = "Track affiliate click";
      }, 1400);
    });
  });
}

function connectForm(formId, endpoint, statusId, successMessage) {
  const form = document.querySelector(`#${formId}`);
  const status = document.querySelector(`#${statusId}`);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    status.textContent = "Sending...";

    const payload = Object.fromEntries(new FormData(form).entries());
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: "Please try again." }));
      status.textContent = error.error || "Please try again.";
      return;
    }

    form.reset();
    status.textContent = successMessage;
    loadMetrics();
  });
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeAttribute(value) {
  return escapeHtml(value).replaceAll("`", "&#096;");
}

/* ============================================================
   VOGUE & VELLUM — app.js
   Handles: product grid, filters, animated counters,
            scroll reveal, form submissions, topbar scroll
   ============================================================ */

/* ─── PRODUCT DATA ─────────────────────────────────────────── */
const PRODUCTS = [
  { name: "Silk Slip Dress", brand: "Maison Éclat", category: "Fashion", price: 248, commission: 14, emoji: "👗" },
  { name: "Cloud 9 Foundation", brand: "Lumière", category: "Beauty", price: 52, commission: 18, emoji: "✨" },
  { name: "Tortoise Oversized Frame", brand: "Aurel", category: "Accessories", price: 195, commission: 22, emoji: "🕶️" },
  { name: "Linen Blazer", brand: "Studio Sable", category: "Fashion", price: 320, commission: 12, emoji: "🧥" },
  { name: "Ceramide Serum", brand: "Velvet Lab", category: "Beauty", price: 89, commission: 20, emoji: "💧" },
  { name: "Mini Leather Tote", brand: "Carto", category: "Accessories", price: 445, commission: 16, emoji: "👜" },
  { name: "Collagen Ritual", brand: "Bloom Well", category: "Wellness", price: 68, commission: 24, emoji: "🌿" },
  { name: "Wide-Leg Trousers", brand: "Atelier Muse", category: "Fashion", price: 210, commission: 13, emoji: "👖" },
  { name: "Satin Blush Duo", brand: "Lumière", category: "Beauty", price: 44, commission: 19, emoji: "🌸" },
  { name: "Gold Ear Cuff Set", brand: "Léon Bijoux", category: "Accessories", price: 85, commission: 25, emoji: "💛" },
  { name: "Adaptogen Blend", brand: "Bloom Well", category: "Wellness", price: 54, commission: 22, emoji: "🍃" },
  { name: "Cashmere Knit", brand: "Maison Éclat", category: "Fashion", price: 380, commission: 15, emoji: "🧶" },
];

/* ─── METRICS ──────────────────────────────────────────────── */
const METRICS = {
  "metric-products":   { target: 1240, suffix: "" },
  "metric-commission": { target: 18,   suffix: "%" },
  "metric-leads":      { target: 8750, suffix: "" },
  "metric-clicks":     { target: 94200, suffix: "" },
};

/* ─── RENDER PRODUCTS ──────────────────────────────────────── */
function renderProducts(filter = "All") {
  const grid = document.getElementById("product-grid");
  if (!grid) return;

  const filtered = filter === "All"
    ? PRODUCTS
    : PRODUCTS.filter(p => p.category === filter);

  grid.innerHTML = "";

  filtered.forEach((p, i) => {
    const card = document.createElement("article");
    card.className = "product-card";
    card.style.animationDelay = `${i * 60}ms`;
    card.innerHTML = `
      <div class="card-image">
        <div class="card-image-bg">${p.emoji}</div>
        <span class="card-badge">${p.commission}% commission</span>
      </div>
      <div class="card-body">
        <p class="card-category">${p.category}</p>
        <h3 class="card-name">${p.name}</h3>
        <p class="card-brand">${p.brand}</p>
        <div class="card-footer">
          <span class="card-price">$${p.price}</span>
          <span class="card-commission">Earn $${(p.price * p.commission / 100).toFixed(0)}</span>
        </div>
      </div>
    `;
    grid.appendChild(card);
  });
}

/* ─── FILTER CHIPS ─────────────────────────────────────────── */
function initFilters() {
  const chips = document.querySelectorAll(".chip");
  chips.forEach(chip => {
    chip.addEventListener("click", () => {
      chips.forEach(c => c.classList.remove("active"));
      chip.classList.add("active");
      renderProducts(chip.dataset.category);
    });
  });
}

/* ─── ANIMATED COUNTER ─────────────────────────────────────── */
function animateCounter(el, target, suffix, duration = 1600) {
  const start = performance.now();
  const isLarge = target > 999;

  function frame(now) {
    const elapsed = now - start;
    const progress = Math.min(elapsed / duration, 1);
    // Ease out cubic
    const eased = 1 - Math.pow(1 - progress, 3);
    const value = Math.round(eased * target);
    el.textContent = isLarge
      ? value.toLocaleString() + suffix
      : value + suffix;
    if (progress < 1) requestAnimationFrame(frame);
    else el.textContent = target.toLocaleString() + suffix;
  }
  requestAnimationFrame(frame);
}

/* ─── INTERSECTION OBSERVER ────────────────────────────────── */
function initReveal() {
  // Scroll reveal for sections
  const revealEls = document.querySelectorAll(
    ".metrics-section, .catalog-section, .split-section, .brand-section, " +
    ".metric, .product-card, .panel, .section-heading"
  );
  revealEls.forEach(el => el.classList.add("reveal"));

  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: "0px 0px -40px 0px" });

  revealEls.forEach(el => revealObserver.observe(el));

  // Counter trigger
  const metricSection = document.querySelector(".metrics-section");
  if (!metricSection) return;

  let countersStarted = false;
  const counterObserver = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting && !countersStarted) {
      countersStarted = true;
      Object.entries(METRICS).forEach(([id, cfg]) => {
        const el = document.getElementById(id);
        if (el) animateCounter(el, cfg.target, cfg.suffix);
      });
    }
  }, { threshold: 0.4 });

  counterObserver.observe(metricSection);
}

/* ─── TOPBAR SCROLL SHADOW ─────────────────────────────────── */
function initTopbar() {
  const bar = document.querySelector(".topbar");
  if (!bar) return;
  window.addEventListener("scroll", () => {
    bar.style.boxShadow = window.scrollY > 10
      ? "0 4px 32px rgba(28,26,24,.12)"
      : "";
  }, { passive: true });
}

/* ─── FORM HANDLING ────────────────────────────────────────── */
function initForms() {
  setupForm("partner-form", "partner-status", "Application received! We'll be in touch shortly.");
  setupForm("lead-form",    "lead-status",    "You're on the list! Watch your inbox.");
  setupForm("brand-form",   "brand-status",   "Campaign brief request sent! Expect a reply within 24 hours.");
}

function setupForm(formId, statusId, successMsg) {
  const form = document.getElementById(formId);
  const status = document.getElementById(statusId);
  if (!form || !status) return;

  form.addEventListener("submit", e => {
    e.preventDefault();
    const btn = form.querySelector("button[type=submit]");

    // Loading state
    btn.disabled = true;
    const originalText = btn.textContent;
    btn.textContent = "Sending…";
    btn.style.opacity = ".7";

    // Simulate async submit
    setTimeout(() => {
      btn.disabled = false;
      btn.textContent = originalText;
      btn.style.opacity = "";

      status.textContent = successMsg;
      status.className = "form-status success";
      form.reset();

      // Clear status after 4s
      setTimeout(() => {
        status.textContent = "";
        status.className = "form-status";
      }, 4000);
    }, 900);
  });
}

/* ─── BUTTON RIPPLE ────────────────────────────────────────── */
function initRipple() {
  document.querySelectorAll(".button").forEach(btn => {
    btn.addEventListener("click", function(e) {
      const ripple = document.createElement("span");
      const rect = this.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height) * 2;
      ripple.style.cssText = `
        position:absolute;
        left:${e.clientX - rect.left - size/2}px;
        top:${e.clientY - rect.top  - size/2}px;
        width:${size}px; height:${size}px;
        border-radius:50%;
        background:rgba(255,255,255,.18);
        transform:scale(0);
        animation:ripple-burst .55s ease-out forwards;
        pointer-events:none;
      `;
      this.appendChild(ripple);
      ripple.addEventListener("animationend", () => ripple.remove());
    });
  });

  // Inject keyframe if not present
  if (!document.getElementById("ripple-style")) {
    const style = document.createElement("style");
    style.id = "ripple-style";
    style.textContent = `
      @keyframes ripple-burst {
        to { transform: scale(1); opacity: 0; }
      }
    `;
    document.head.appendChild(style);
  }
}

/* ─── INIT ─────────────────────────────────────────────────── */
document.addEventListener("DOMContentLoaded", () => {
  renderProducts();
  initFilters();
  initReveal();
  initTopbar();
  initForms();
  // Slight delay so buttons exist in DOM after render
  requestAnimationFrame(initRipple);
});