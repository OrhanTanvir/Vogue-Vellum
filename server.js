const http = require("http");
const fs = require("fs");
const path = require("path");
const { URL } = require("url");

loadEnv();

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = path.join(__dirname, "public");
const SUPABASE_URL = trimSlash(process.env.SUPABASE_URL || "");
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

const fallback = {
  products: [
    {
      id: "sample-slip-dress",
      name: "Silk-Blend Slip Dress",
      brand: "Maison Aurelia",
      category: "Fashion",
      price: 148,
      commission_rate: 12.5,
      affiliate_url: "https://example.com/affiliate/slip-dress",
      image_url: "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=900&q=80",
      tags: ["evening", "minimal", "silk"],
      featured: true
    },
    {
      id: "sample-serum",
      name: "Glass Skin Serum",
      brand: "Luma Theory",
      category: "Beauty",
      price: 64,
      commission_rate: 18,
      affiliate_url: "https://example.com/affiliate/glass-skin-serum",
      image_url: "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=900&q=80",
      tags: ["serum", "glow", "skincare"],
      featured: true
    },
    {
      id: "sample-hoops",
      name: "Sculpted Gold Hoops",
      brand: "Atelier Nori",
      category: "Accessories",
      price: 86,
      commission_rate: 15,
      affiliate_url: "https://example.com/affiliate/gold-hoops",
      image_url: "https://images.unsplash.com/photo-1535632787350-4e68ef0ac584?auto=format&fit=crop&w=900&q=80",
      tags: ["jewelry", "gold", "editorial"],
      featured: false
    },
    {
      id: "sample-cardigan",
      name: "Cashmere Rib Cardigan",
      brand: "Northline Studio",
      category: "Fashion",
      price: 220,
      commission_rate: 10,
      affiliate_url: "https://example.com/affiliate/cashmere-cardigan",
      image_url: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=80",
      tags: ["cashmere", "layering", "capsule"],
      featured: true
    },
    {
      id: "sample-lip-tint",
      name: "Rose Clay Lip Tint",
      brand: "Velvet Lab",
      category: "Beauty",
      price: 28,
      commission_rate: 20,
      affiliate_url: "https://example.com/affiliate/lip-tint",
      image_url: "https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=900&q=80",
      tags: ["makeup", "lip", "clean"],
      featured: false
    }
  ],
  partner_applications: [],
  leads: [],
  click_events: [],
  brand_inquiries: []
};

const routes = {
  "GET /api/health": async () => ({
    status: "ok",
    storage: hasSupabase() ? "supabase" : "demo-memory"
  }),
  "GET /api/products": async ({ url }) => {
    const category = url.searchParams.get("category");
    const products = await listRecords("products", {
      order: "featured.desc,created_at.desc"
    });
    return category && category !== "All"
      ? products.filter((product) => product.category === category)
      : products;
  },
  "GET /api/metrics": async () => {
    const [products, leads, partners, clicks, inquiries] = await Promise.all([
      listRecords("products"),
      listRecords("leads"),
      listRecords("partner_applications"),
      listRecords("click_events"),
      listRecords("brand_inquiries")
    ]);

    const averageCommission = products.length
      ? products.reduce((sum, product) => sum + Number(product.commission_rate || 0), 0) / products.length
      : 0;

    return {
      products: products.length,
      leads: leads.length,
      partners: partners.length,
      clicks: clicks.length,
      inquiries: inquiries.length,
      averageCommission: Number(averageCommission.toFixed(1))
    };
  },
  "POST /api/leads": async ({ body }) => {
    requireFields(body, ["email", "style_interest"]);
    return createRecord("leads", {
      email: body.email,
      style_interest: body.style_interest,
      source: body.source || "website"
    });
  },
  "POST /api/partners": async ({ body }) => {
    requireFields(body, ["full_name", "email", "platform", "niche"]);
    return createRecord("partner_applications", {
      full_name: body.full_name,
      email: body.email,
      platform: body.platform,
      niche: body.niche,
      audience_size: Number(body.audience_size || 0),
      message: body.message || ""
    });
  },
  "POST /api/brand-inquiries": async ({ body }) => {
    requireFields(body, ["company_name", "contact_name", "email", "category", "goals"]);
    return createRecord("brand_inquiries", {
      company_name: body.company_name,
      contact_name: body.contact_name,
      email: body.email,
      category: body.category,
      budget: body.budget || "",
      goals: body.goals
    });
  },
  "POST /api/clicks": async ({ body, req }) => {
    requireFields(body, ["product_id"]);
    const event = await createRecord("click_events", {
      product_id: body.product_id,
      campaign: body.campaign || "website",
      referrer: req.headers.referer || ""
    });
    return event;
  }
};

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const key = `${req.method} ${url.pathname}`;

    if (routes[key]) {
      const body = await readJson(req);
      const data = await routes[key]({ req, url, body });
      sendJson(res, 200, data);
      return;
    }

    serveStatic(url.pathname, res);
  } catch (error) {
    const status = error.statusCode || 500;
    sendJson(res, status, { error: error.message || "Something went wrong" });
  }
});

server.listen(PORT, () => {
  console.log(`Vogue & Vellum is running at http://localhost:${PORT}`);
  console.log(`Storage: ${hasSupabase() ? "Supabase" : "demo memory. Add Supabase env vars to persist data."}`);
});

async function listRecords(table, params = {}) {
  if (!hasSupabase()) return [...fallback[table]];
  const search = new URLSearchParams({ select: "*", ...params });
  return supabaseFetch(`${table}?${search.toString()}`);
}

async function createRecord(table, record) {
  if (!hasSupabase()) {
    const saved = {
      id: `${table}-${Date.now()}`,
      ...record,
      created_at: new Date().toISOString()
    };
    fallback[table].push(saved);
    return saved;
  }

  const [saved] = await supabaseFetch(table, {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify(record)
  });
  return saved;
}

async function supabaseFetch(endpoint, options = {}) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${endpoint}`, {
    ...options,
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });

  if (!response.ok) {
    const message = await response.text();
    throw httpError(response.status, message || "Supabase request failed");
  }

  if (response.status === 204) return null;
  return response.json();
}

function serveStatic(pathname, res) {
  const cleanPath = pathname === "/" ? "/index.html" : pathname;
  const filePath = path.normalize(path.join(PUBLIC_DIR, cleanPath));

  if (!filePath.startsWith(PUBLIC_DIR)) {
    sendJson(res, 403, { error: "Forbidden" });
    return;
  }

  fs.readFile(filePath, (error, data) => {
    if (error) {
      sendJson(res, 404, { error: "Not found" });
      return;
    }
    res.writeHead(200, { "Content-Type": contentType(filePath) });
    res.end(data);
  });
}

function readJson(req) {
  if (!["POST", "PUT", "PATCH"].includes(req.method)) return Promise.resolve({});
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) {
        reject(httpError(413, "Request body is too large"));
      }
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(httpError(400, "Invalid JSON"));
      }
    });
  });
}

function requireFields(body, fields) {
  const missing = fields.filter((field) => !body[field]);
  if (missing.length) throw httpError(400, `Missing fields: ${missing.join(", ")}`);
}

function sendJson(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(data));
}

function contentType(filePath) {
  const extension = path.extname(filePath);
  return {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".svg": "image/svg+xml"
  }[extension] || "application/octet-stream";
}

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function hasSupabase() {
  return Boolean(SUPABASE_URL && SUPABASE_KEY);
}

function trimSlash(value) {
  return value.replace(/\/$/, "");
}

function loadEnv() {
  const envPath = path.join(__dirname, ".env");
  if (!fs.existsSync(envPath)) return;

  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
    const [key, ...valueParts] = trimmed.split("=");
    if (!process.env[key]) process.env[key] = valueParts.join("=").trim();
  }
}
