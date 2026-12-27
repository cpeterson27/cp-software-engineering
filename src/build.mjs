// Builds the static site from data/*.json and src/content/*.
// Run: node src/build.mjs   (no dependencies)
// Output goes to the repo root so GitHub Pages can serve it as-is.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(ROOT, p), "utf8");
const json = (p) => JSON.parse(read(p));

const site = json("data/site.json");
const { products, kinds } = json("data/products.json");
const { services, process } = json("data/services.json");
const { resources } = json("data/resources.json");
const { work } = json("data/work.json");
const links = site.links.filter((l) => l.show && l.url);
const BUILD_DATE = new Date().toISOString().slice(0, 10);

const esc = (s = "") =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const isExternal = (u) => /^https?:\/\//.test(u);
const href = (u, rel) => (isExternal(u) || u.startsWith("mailto:") ? u : rel + u);
const ext = (u) => (isExternal(u) ? ' target="_blank" rel="noopener"' : "");
const pad = (n) => String(n).padStart(2, "0");

const NAV = [
  ["home", "Home", ""],
  ["products", "Products", "products/"],
  ["services", "Services", "services/"],
  ["resources", "Digital Resources", "resources/"],
  ["about", "About", "about/"],
  ["contact", "Contact", "contact/"],
];

const mark = `<span class="mark" aria-hidden="true">CP</span>`;

function header(active, rel) {
  const items = NAV.map(
    ([id, label, path]) =>
      `<a href="${rel}${path}"${id === active ? ' aria-current="page"' : ""}>${label}</a>`
  ).join("");
  return `<header class="site-header">
  <div class="wrap bar">
    <a class="brand" href="${rel}">${mark}<span>${esc(site.name)}</span></a>
    <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav"><span class="sr-only">Menu</span><span class="burger" aria-hidden="true"></span></button>
    <nav id="site-nav" class="site-nav" aria-label="Main">${items}<a class="btn btn-small" href="${rel}contact/">Start a project</a></nav>
  </div>
</header>`;
}

function footer(rel) {
  const social = links
    .map((l) => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a></li>`)
    .join("");
  const pages = NAV.map(([, label, path]) => `<li><a href="${rel}${path}">${label}</a></li>`).join("");
  return `<footer class="site-footer">
  <div class="wrap footer-grid">
    <div>
      <a class="brand" href="${rel}">${mark}<span>${esc(site.name)}</span></a>
      <p class="muted small">Independent technology studio in ${esc(site.location)}.</p>
      <p class="small"><a href="mailto:${site.email}">${site.email}</a></p>
    </div>
    <div><h2 class="foot-h">Company</h2><ul class="plain">${pages}</ul></div>
    <div><h2 class="foot-h">Products</h2><ul class="plain">
      <li><a href="${rel}stockhaven/">Stockhaven</a></li>
      <li><a href="${rel}resources/">Digital resources</a></li>
      <li><a href="${rel}stockhaven/privacy.html">Stockhaven privacy policy</a></li>
    </ul></div>
    <div><h2 class="foot-h">Elsewhere</h2><ul class="plain">${social}</ul></div>
  </div>
  <div class="wrap footer-base small muted"><span>© ${new Date().getFullYear()} ${esc(site.name)}</span><span>Built and hosted with care. No tracking cookies.</span></div>
</footer>`;
}

function layout({ active, path, title, description, body, jsonld = [], og = "assets/og/og-default.png", depth = 1, headExtra = "", relOverride }) {
  const rel = relOverride ?? (depth === 0 ? "" : "../".repeat(depth));
  const url = site.baseUrl + path;
  const fullTitle = title === site.name ? `${site.name} | ${site.tagline}` : `${title} | ${site.name}`;
  const ld = jsonld.length
    ? `<script type="application/ld+json">${JSON.stringify(jsonld.length === 1 ? jsonld[0] : { "@context": "https://schema.org", "@graph": jsonld.map(({ ["@context"]: _, ...r }) => r) })}</script>`
    : "";
  return `<!DOCTYPE html>
<html lang="en" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="p:domain_verify" content="7d60d6d0a69185e6022ba113277d2277">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${site.baseUrl}${og}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0e1714">
<link rel="icon" href="${rel}assets/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@500;600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500&display=swap">
<link rel="stylesheet" href="${rel}assets/css/main.css">
${headExtra}${ld}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
${header(active, rel)}
<main id="main">
${body(rel)}
</main>
${footer(rel)}
<script src="${rel}assets/js/main.js" defer></script>
</body>
</html>
`;
}

// ---------- shared pieces ----------
const statusTag = (s) =>
  s === "available" ? `<span class="tag tag-live">Available</span>` : `<span class="tag tag-dev">In development</span>`;

function productCard(p, rel) {
  const logo = p.logo
    ? `<img class="p-logo" src="${rel}${p.logo}" alt="" width="44" height="44">`
    : `<span class="p-logo p-logo-text" aria-hidden="true">${esc(p.name[0])}</span>`;
  return `<article class="card product reveal">
  <div class="card-top">${logo}${statusTag(p.status)}</div>
  <h3>${esc(p.name)}</h3>
  <p class="kind mono">${esc(kinds[p.kind] || p.kind)}</p>
  <p class="muted">${esc(p.summary)}</p>
  <a class="arrow" href="${href(p.url, rel)}"${ext(p.url)}>${esc(p.cta)}</a>
</article>`;
}

function resourceCard(r, rel) {
  return `<article class="card resource reveal">
  <div class="card-top"><span class="mono kind">${esc(r.format)}</span><span class="price">$${esc(r.price)}</span></div>
  <h3>${esc(r.name)}</h3>
  <p class="kind">${esc(r.subtitle)}</p>
  <p class="muted">${esc(r.summary)}</p>
  <ul class="ticks">${r.includes.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>
  <p class="small muted">${esc(r.note)}</p>
  <a class="btn" href="${esc(r.url)}" target="_blank" rel="noopener">Get it on ${esc(r.store)}</a>
</article>`;
}

const ctaBand = (rel, heading = "Have a project in mind?", text = "Send a short brief and get a written proposal with a fixed price. No sales call required.") => `
<section class="band-dark">
  <div class="wrap cta">
    <div><h2>${heading}</h2><p>${text}</p></div>
    <div class="btn-row"><a class="btn btn-light" href="${rel}contact/">Start a project</a><a class="btn btn-ghost-light" href="${site.bookCall.url}" target="_blank" rel="noopener">${site.bookCall.label}</a></div>
  </div>
</section>`;

const orgLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: site.name,
  url: site.baseUrl,
  logo: site.baseUrl + "assets/favicon.svg",
  email: site.email,
  founder: { "@type": "Person", name: site.founder },
  address: { "@type": "PostalAddress", addressLocality: "Sacramento", addressRegion: "CA", addressCountry: "US" },
  sameAs: links.map((l) => l.url),
};

// ---------- pages ----------
const pages = [];
const page = (file, opts) => pages.push([file, layout(opts)]);

// Home
page("index.html", {
  active: "home", path: "", depth: 0, title: site.name,
  description: site.description,
  jsonld: [orgLd, { "@context": "https://schema.org", "@type": "WebSite", name: site.name, url: site.baseUrl }],
  body: (rel) => {
    const featured = products.find((p) => p.featured);
    return `
<section class="hero">
  <div class="wrap hero-grid">
    <div>
      <p class="eyebrow mono">Independent technology studio · ${esc(site.location)}</p>
      <h1>We build software products, and the systems that run businesses.</h1>
      <p class="lead">CP Software Engineering makes self-serve software for small businesses and takes on a select number of engineering projects: web applications, Shopify, and AI automation done properly.</p>
      <div class="btn-row"><a class="btn" href="${rel}contact/">Start a project</a><a class="btn btn-ghost" href="${rel}products/">Explore our products</a></div>
    </div>
    <figure class="hero-shot reveal">
      <div class="frame"><img src="${rel}assets/stockhaven-reorder.png" alt="Stockhaven reorder suggestions screen" width="990" height="615"></div>
      <figcaption class="mono small">Stockhaven · our Shopify app in development</figcaption>
    </figure>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <div class="split-head"><h2>Two ways we work</h2><p class="muted">Our own products pay for the craft. Client work keeps it sharp.</p></div>
    <div class="two-col">
      <a class="panel reveal" href="${rel}products/">
        <span class="mono idx">01</span>
        <h3>Software products</h3>
        <p class="muted">Focused tools you can sign up for and use the same day, from Shopify apps to digital resources. Self-serve, fairly priced, no sales calls.</p>
        <span class="arrow">View products</span>
      </a>
      <a class="panel reveal" href="${rel}services/">
        <span class="mono idx">02</span>
        <h3>Engineering services</h3>
        <p class="muted">Custom web applications, websites, Shopify development, databases and AI automation, scoped in writing with a fixed price.</p>
        <span class="arrow">View services</span>
      </a>
    </div>
  </div>
</section>

${featured ? `<section class="section band-soft">
  <div class="wrap feature-grid">
    <div class="reveal">
      <p class="eyebrow mono">Featured product</p>
      <h2>${esc(featured.name)}</h2>
      <p class="lead-sm">${esc(featured.summary)}</p>
      <ul class="ticks"><li>Reorder suggestions from real sales</li><li>Receive partial shipments without double counting</li><li>Barcode labels for any printer</li></ul>
      <div class="btn-row">${statusTag(featured.status)}<a class="arrow" href="${rel}${featured.url}">${esc(featured.cta)}</a></div>
    </div>
    <div class="frame reveal"><img src="${rel}assets/stockhaven-receive.png" alt="Stockhaven receiving a partial shipment" width="1000" height="470" loading="lazy"></div>
  </div>
</section>` : ""}

<section class="section">
  <div class="wrap">
    <div class="split-head"><h2>Services</h2><a class="arrow" href="${rel}services/">All services</a></div>
    <ol class="svc-list">${services.slice(0, 6).map((s, i) => `<li class="reveal"><span class="mono idx">${pad(i + 1)}</span><div><h3>${esc(s.name)}</h3><p class="muted">${esc(s.summary)}</p></div></li>`).join("")}</ol>
  </div>
</section>

${ctaBand(rel)}`;
  },
});

// Products
page("products/index.html", {
  active: "products", path: "products/", title: "Products",
  description: "Software products from CP Software Engineering: Shopify apps, web apps, Chrome extensions and digital downloads. See what is available now and what is in development.",
  body: (rel) => {
    const avail = products.filter((p) => p.status === "available");
    const dev = products.filter((p) => p.status !== "available");
    const grid = (list) => `<div class="grid">${list.map((p) => productCard(p, rel)).join("")}</div>`;
    return `
<section class="page-hero"><div class="wrap">
  <p class="eyebrow mono">Products</p>
  <h1>Self-serve software for small businesses.</h1>
  <p class="lead">Every product does one job well. Sign up, try it, and only pay if it helps.</p>
</div></section>
<section class="section"><div class="wrap">
  <h2 class="h-sm">Available now</h2>${grid(avail)}
</div></section>
<section class="section pt-0"><div class="wrap">
  <h2 class="h-sm">In development</h2>${grid(dev)}
</div></section>
<section class="section band-soft"><div class="wrap">
  <div class="split-head"><h2>What we build</h2><p class="muted">New products appear here as they ship. Nothing is listed as available until you can actually use it.</p></div>
  <ul class="chips">${Object.values(kinds).map((k) => `<li>${esc(k)}</li>`).join("")}</ul>
</div></section>`;
  },
});

// Services
page("services/index.html", {
  active: "services", path: "services/", title: "Services",
  description: "Full-stack engineering, websites, custom web applications, databases, AI automation, Shopify, APIs, branding and UI/UX design. Written proposals with fixed prices.",
  jsonld: [{
    "@context": "https://schema.org", "@type": "ItemList", name: "Services",
    itemListElement: services.map((s, i) => ({ "@type": "ListItem", position: i + 1, item: { "@type": "Service", name: s.name, description: s.summary, provider: { "@type": "Organization", name: site.name } } })),
  }],
  body: (rel) => `
<section class="page-hero"><div class="wrap">
  <p class="eyebrow mono">Services</p>
  <h1>Engineering for businesses that need it done right.</h1>
  <p class="lead">We take on a limited number of client projects so each one gets senior-level attention, from the first plan to launch day.</p>
  <div class="btn-row"><a class="btn" href="${rel}contact/">Start a project</a><a class="btn btn-ghost" href="${site.bookCall.url}" target="_blank" rel="noopener">${site.bookCall.label}</a></div>
</div></section>
<section class="section"><div class="wrap">
  <div class="svc-grid">${services.map((s, i) => `<article class="card svc reveal" id="${s.id}">
    <span class="mono idx">${pad(i + 1)}</span>
    <h3>${esc(s.name)}</h3>
    <p class="muted">${esc(s.summary)}</p>
    <ul class="ticks small">${s.points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>
  </article>`).join("")}</div>
</div></section>
<section class="section band-soft"><div class="wrap">
  <div class="split-head"><h2>How a project works</h2><p class="muted">Clear scope, a fixed price and steady progress. Most communication happens in writing, so nothing gets lost.</p></div>
  <ol class="steps">${process.map((p, i) => `<li class="reveal"><span class="mono idx">${pad(i + 1)}</span><h3>${esc(p.name)}</h3><p class="muted">${esc(p.text)}</p></li>`).join("")}</ol>
</div></section>
${ctaBand(rel)}`,
});

// Digital resources
page("resources/index.html", {
  active: "resources", path: "resources/", title: "Digital Resources",
  description: "Guides and digital products from CP Software Engineering, available for instant download.",
  jsonld: resources.map((r) => ({
    "@context": "https://schema.org", "@type": "Product", name: r.name, description: r.summary,
    brand: { "@type": "Organization", name: site.name },
    offers: { "@type": "Offer", price: r.price, priceCurrency: r.currency, availability: "https://schema.org/InStock", url: r.url },
  })),
  body: (rel) => `
<section class="page-hero"><div class="wrap">
  <p class="eyebrow mono">Digital resources</p>
  <h1>Guides and tools you can use today.</h1>
  <p class="lead">Practical, downloadable resources. Each one is sold and delivered securely through its store.</p>
</div></section>
<section class="section"><div class="wrap">
  <div class="grid grid-wide">${resources.map((r) => resourceCard(r, rel)).join("")}</div>
  <p class="muted small mt">More resources are on the way. New ones will be added here when they are ready.</p>
</div></section>`,
});

// About
page("about/index.html", {
  active: "about", path: "about/", title: "About",
  description: `${site.name} is an independent technology studio founded by software engineer ${site.founder} in ${site.location}.`,
  jsonld: [orgLd],
  body: (rel) => `
<section class="page-hero"><div class="wrap">
  <p class="eyebrow mono">About</p>
  <h1>An independent studio, built on engineering.</h1>
  <p class="lead">${esc(site.name)} was founded by ${esc(site.founder)}, a full-stack software engineer in ${esc(site.location)}. The studio builds its own software products and partners with a small number of businesses on custom work.</p>
</div></section>
<section class="section pt-0"><div class="wrap about-grid">
  <div class="reveal">
    <h2>How we think</h2>
    <p>Most businesses don't need more software. They need the right software: tools that remove repetitive work, keep data correct and stay out of the way.</p>
    <p>That is the standard for everything we make. Our products are self-serve and priced fairly. Our client projects are scoped in writing, built in stages you can see, and handed over with the code and accounts in your name.</p>
  </div>
  <div class="card reveal">
    <h3>Experience includes</h3>
    <ul class="ticks">
      <li>Customer portals, dashboards, authentication and REST APIs</li>
      <li>E-commerce systems, including work for a retailer with 75,000+ products</li>
      <li>AI workflows with OpenAI, Google Vertex AI and the Meta Graph API</li>
      <li>Shopify apps, Stripe payments and shipping integrations</li>
      <li>Chrome extensions and Python automation</li>
    </ul>
    <p class="mono small muted">React · TypeScript · Node.js · Python · PostgreSQL · MySQL · MongoDB</p>
  </div>
</div></section>
<section class="section band-soft"><div class="wrap">
  <div class="split-head"><h2>Selected work</h2><a class="arrow" href="https://cpeterson27.github.io/portfolio/" target="_blank" rel="noopener">Full portfolio</a></div>
  <div class="grid">${work.map((w) => `<article class="card reveal">
    <p class="kind mono">${esc(w.type)}</p>
    <h3>${esc(w.name)}</h3>
    <p class="muted">${esc(w.summary)}</p>
    ${w.url ? `<a class="arrow" href="${href(w.url, rel)}"${ext(w.url)}>${esc(w.linkLabel)}</a>` : ""}
  </article>`).join("")}</div>
</div></section>
${ctaBand(rel, "Let's build something useful.")}`,
});

// Contact
page("contact/index.html", {
  active: "contact", path: "contact/", title: "Contact",
  description: "Tell CP Software Engineering about your project. Send a short written brief and receive a proposal with a fixed price. No sales call required.",
  body: (rel) => `
<section class="page-hero"><div class="wrap">
  <p class="eyebrow mono">Contact</p>
  <h1>Tell us about your project.</h1>
  <p class="lead">A few details are enough to start. You'll get a reply within two business days with questions or a written proposal.</p>
</div></section>
<section class="section pt-0"><div class="wrap contact-grid">
  <form class="card inquiry" id="inquiry" action="mailto:${site.email}" method="post" enctype="text/plain" novalidate>
    <div class="field-row">
      <label>Your name<input name="name" autocomplete="name" required maxlength="100"></label>
      <label>Email<input name="email" type="email" autocomplete="email" required maxlength="200"></label>
    </div>
    <label><span>Company or website <span class="opt">(optional)</span></span><input name="company" autocomplete="organization" maxlength="200"></label>
    <div class="field-row">
      <label>What do you need?<select name="service" required>
        <option value="">Choose one</option>
        ${services.map((s) => `<option>${esc(s.name)}</option>`).join("")}
        <option>Something else</option>
      </select></label>
      <label>Budget<select name="budget">
        <option value="">Not sure yet</option>
        <option>Under $2,500</option><option>$2,500 to $5,000</option><option>$5,000 to $10,000</option><option>$10,000 to $25,000</option><option>$25,000+</option>
      </select></label>
    </div>
    <label>Timeline<select name="timeline">
      <option value="">Flexible</option><option>As soon as possible</option><option>Within 1 month</option><option>1 to 3 months</option><option>3+ months</option>
    </select></label>
    <label>Project details<textarea name="message" rows="6" required maxlength="4000" placeholder="What are you trying to build or fix? Who is it for? Anything you already have, like a website, store or designs?"></textarea></label>
    <p class="form-error" role="alert" hidden></p>
    <button class="btn" type="submit">Send inquiry</button>
    <p class="small muted">Sending opens your email app with your message ready to go. Nothing is stored on this website.</p>
    <div class="form-fallback" hidden>
      <p class="small">If your email app didn't open, copy your message and send it to <a href="mailto:${site.email}">${site.email}</a>.</p>
      <button class="btn btn-ghost btn-small" type="button" data-copy>Copy message</button>
    </div>
  </form>
  <aside class="contact-side">
    <div class="card">
      <h3>Prefer to talk first?</h3>
      <p class="muted">Book a free 15-minute video call to talk through your idea.</p>
      <a class="btn btn-ghost" href="${site.bookCall.url}" target="_blank" rel="noopener">${site.bookCall.label}</a>
    </div>
    <div class="card">
      <h3>Email</h3>
      <p><a href="mailto:${site.email}">${site.email}</a></p>
      <p class="muted small">For product questions and support, too.</p>
    </div>
  </aside>
</div></section>`,
});

// Stockhaven product page (kept at /stockhaven/)
const shFeatures = [
  ["Reorder suggestions", "See what's running low based on recent sales, and turn the list into a purchase order in one click."],
  ["Purchase orders in minutes", "Search or scan products, set quantities and unit costs, and mark the order as sent."],
  ["Receive partial shipments", "Receive what arrived today and the rest when it comes. Stockhaven tracks what's still owed."],
  ["Never counts a box twice", "Double clicks, dropped connections, or a sale happening while you receive won't add stock twice."],
  ["Barcode labels included", "UPC, EAN or Code 128 labels for Dymo, Zebra and Rollo printers, or Avery 5160 sheets."],
  ["Scan to receive", "Scan each item as you unpack the box. Stockhaven ticks it off the purchase order as you go."],
  ["Supplier details", "Keep contacts, delivery times, minimum orders and notes for each supplier. Delivery times feed into reorder suggestions."],
  ["Print or email orders", "Print a clean purchase order or save it as a PDF, then email it to your supplier in one click."],
  ["Import from a spreadsheet", "Bring in supplier lists and product-to-supplier lists from a spreadsheet, with a check before anything is saved."],
  ["Minimum stock levels", "Set a minimum for any product and reorder suggestions will bring it back up to that level."],
  ["Every location", "Reorder suggestions per store location, and move stock between locations in a few clicks."],
  ["Costs that stay current", "Optionally save unit costs to Shopify when you receive, and see each product's cost history."],
  ["Returns to suppliers", "Send damaged or wrong items back and Stockhaven takes them out of stock correctly."],
  ["Spreadsheet downloads", "Download your suppliers, purchase orders and more as spreadsheets whenever you need them."],
];
const shFaq = [
  ["I used Stocky. Is this a replacement?", "Yes, for reorder suggestions, purchase orders, receiving and labels: the parts most small shops used every week. It's intentionally simpler."],
  ["What if my internet drops while I'm receiving?", "Stockhaven saves each receive before sending it and uses Shopify's own safeguards, so it finishes the job once, and only once, when you're back online."],
  ["Does it work with a barcode scanner?", "Yes. Any USB or Bluetooth scanner that types into the search box works for adding products and for scan-to-receive."],
  ["What data does Stockhaven store?", `Your purchase orders, suppliers and product names, SKUs and barcodes. To suggest reorders it reads which products sold and how many, but never shoppers' names, emails or addresses. See our <a href="privacy.html">privacy policy</a>.`],
  ["When can I install it?", "Stockhaven is in development and not yet in the Shopify App Store. This page will link to the App Store listing as soon as it's live."],
  ["How do I get help?", `Email <a href="mailto:${site.email}">${site.email}</a>. We reply within one business day.`],
];
page("stockhaven/index.html", {
  active: "products", path: "stockhaven/", title: "Stockhaven: purchase orders, receiving and barcode labels for Shopify",
  description: "Stockhaven is a simple Stocky alternative for Shopify: reorder suggestions, purchase orders, receiving and barcode labels. Counts that stay right.",
  og: "assets/og/og-stockhaven.png",
  headExtra: "",
  jsonld: [{
    "@context": "https://schema.org", "@type": "SoftwareApplication", name: "Stockhaven",
    applicationCategory: "BusinessApplication", operatingSystem: "Shopify",
    description: "Purchase orders, receiving, reorder suggestions and barcode labels for Shopify stores.",
    publisher: { "@type": "Organization", name: site.name, url: site.baseUrl },
  }],
  body: (rel) => `
<section class="page-hero"><div class="wrap hero-grid">
  <div>
    <p class="eyebrow mono"><img src="${rel}assets/stockhaven-mark.svg" alt="" width="18" height="18" class="inline-logo"> Stockhaven · Shopify app · In development</p>
    <h1>Restock without the recount.</h1>
    <p class="lead">Know what to reorder, create purchase orders, receive boxes straight into Shopify, and print barcode labels. Built for small shops that just want their counts to be right.</p>
    <div class="btn-row"><a class="btn" href="#pricing">See planned pricing</a><a class="btn btn-ghost" href="#faq">Moving from Stocky?</a></div>
  </div>
  <figure class="hero-shot reveal"><div class="frame"><img src="${rel}assets/stockhaven-receive.png" alt="Stockhaven receive screen showing a partial shipment" width="1000" height="470"></div></figure>
</div></section>
<section class="section" id="features"><div class="wrap">
  <div class="split-head"><h2>Everything you need to restock. Nothing you don't.</h2><p class="muted">See what to reorder, order it, receive it, label it.</p></div>
  <div class="feat-grid">${shFeatures.map(([h, t], i) => `<div class="feat reveal"><span class="mono idx">${pad(i + 1)}</span><h3>${h}</h3><p class="muted">${t}</p></div>`).join("")}</div>
</div></section>
<section class="section band-soft"><div class="wrap two-col">
  <figure class="frame reveal"><img src="${rel}assets/stockhaven-reorder.png" alt="Stockhaven reorder suggestions showing what will run out and how many to order" loading="lazy" width="990" height="615"></figure>
  <figure class="frame reveal"><img src="${rel}assets/stockhaven-labels.png" alt="Sheet of Stockhaven barcode labels" loading="lazy" width="900" height="500"></figure>
</div></section>
<section class="section" id="pricing"><div class="wrap">
  <div class="split-head"><h2>Simple pricing</h2><p class="muted">Planned pricing, billed through Shopify. Cancel any time from your Shopify admin.</p></div>
  <div class="price-grid">
    <div class="card"><h3>Free</h3><p class="amount">$0<small> / month</small></p><ul class="ticks"><li>5 purchase orders a month</li><li>Reorder suggestions</li><li>Receiving into Shopify</li><li>Barcode labels</li></ul></div>
    <div class="card card-accent"><h3>Pro</h3><p class="amount">$19<small> / month</small></p><ul class="ticks"><li>Unlimited purchase orders</li><li>Reorder suggestions</li><li>Receiving into Shopify</li><li>Barcode labels</li><li>14-day free trial</li></ul></div>
  </div>
</div></section>
<section class="section band-soft" id="faq"><div class="wrap narrow">
  <h2>Questions</h2>
  ${shFaq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("")}
</div></section>`,
});

page("stockhaven/privacy.html", {
  active: "products", path: "stockhaven/privacy.html", title: "Stockhaven privacy policy",
  description: "How the Stockhaven Shopify app collects, uses and deletes information.",
  body: () => `
<section class="page-hero"><div class="wrap narrow"><p class="eyebrow mono">Stockhaven</p><h1>Privacy policy</h1></div></section>
<section class="section pt-0"><div class="wrap narrow prose">
${read("src/content/stockhaven-privacy.html")}
</div></section>`,
});

page("404.html", {
  active: "", path: "404.html", title: "Page not found", depth: 0,
  description: "This page could not be found.",
  headExtra: `<meta name="robots" content="noindex">\n`,
  relOverride: "/cp-software-engineering/",
  body: (rel) => `
<section class="page-hero"><div class="wrap narrow">
  <p class="eyebrow mono">404</p><h1>This page doesn't exist.</h1>
  <p class="lead">It may have moved. Try the home page or our products.</p>
  <div class="btn-row"><a class="btn" href="${rel}">Home</a><a class="btn btn-ghost" href="${rel}products/">Products</a></div>
</div></section>`,
});

// ---------- write ----------
for (const [file, html] of pages) {
  const out = join(ROOT, file);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, html);
}

const sitemapPaths = ["", "products/", "services/", "resources/", "about/", "contact/", "stockhaven/", "stockhaven/privacy.html"];
writeFileSync(join(ROOT, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapPaths.map((p) => `  <url><loc>${site.baseUrl}${p}</loc><lastmod>${BUILD_DATE}</lastmod></url>`).join("\n")}\n</urlset>\n`);
writeFileSync(join(ROOT, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${site.baseUrl}sitemap.xml\n`);

console.log(`Built ${pages.length} pages + sitemap.xml + robots.txt`);
