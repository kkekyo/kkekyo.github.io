/* Збирання сайту для GitHub Pages (npm run build → папка _site).
   1) Українські HTML-сторінки — оригінал. Інші мови (Core.LANGS; зараз лише uk) створювались би з них за словниками i18n/*.json.
      Для прибраних мов (/ru/, /en/) на старих адресах лишаються заглушки-переадресації на українські сторінки.
   2) У кожну сторінку вписуються дані з content/site.json: шапка й підвал, контакти, лікарі, послуги й ціни,
      змінені в адмінці тексти, SEO-заголовки.
   3) Генеруються SEO-теги (canonical, hreflang, Open Graph, schema.org), sitemap.xml, robots.txt і пошуковий індекс.
   Адреса сайту береться з SITE_URL (GitHub Action передає її сам). */
import { parseHTML } from "linkedom";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "_site");
const Core = require(path.join(ROOT, "assets/js/cms-core.js"));
const SITE_URL = String(process.env.SITE_URL || "https://example.com").replace(/\/+$/, "");
const STRICT = process.argv.includes("--strict");

const SKIP = new Set(["_site", "node_modules", ".git", ".github", "tools", "i18n", "templates", "package.json", "package-lock.json", ".gitignore", ".nojekyll"]);
const NOINDEX = new Set(["404.html", "admin.html"]);
const ONLY_UK = new Set(["404.html", "admin.html"]);
const PAGE_PARENT = { "service-konsultaciyi.html": "services.html", "service-nevrologiya.html": "services.html", "service-neyrokhirurhiya.html": "services.html", "service-diahnostyka.html": "services.html", "service-laboratoriya.html": "services.html" };

function readJSON(f, fallback) { if (!fs.existsSync(f)) return fallback; try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch (e) { throw new Error(path.relative(ROOT, f) + " пошкоджено: " + e.message); } }
const content = Core.normalize(readJSON(path.join(ROOT, "content/site.json"), null));
const DICT = { ru: readJSON(path.join(ROOT, "i18n/ru.json"), {}), en: readJSON(path.join(ROOT, "i18n/en.json"), {}) };
const missing = { ru: new Set(), en: new Set() };
const pageUrl = (lang, page) => SITE_URL + "/" + (lang === "uk" ? "" : lang + "/") + (page === "index.html" ? "" : page);

function copyTree(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const ent of fs.readdirSync(src, { withFileTypes: true })) {
    if (src === ROOT && (SKIP.has(ent.name) || /\.md$/i.test(ent.name))) continue;
    if (ent.name.startsWith(".")) continue;
    const a = path.join(src, ent.name), b = path.join(dst, ent.name);
    if (ent.isDirectory()) copyTree(a, b);
    else if (ent.isFile() && !(src === ROOT && /\.html$/i.test(ent.name))) fs.copyFileSync(a, b);
  }
}

/* ---------- Переклад сторінки за словником ---------- */
const HAS_CYR = /[А-Яа-яІіЇїЄєҐґ]/;
function translateDoc(document, lang) {
  const dict = DICT[lang];
  const tx = s => { const k = Core.norm(s); if (!k || !HAS_CYR.test(k)) return null; if (Object.prototype.hasOwnProperty.call(dict, k)) return dict[k]; missing[lang].add(k); return null; };
  const walk = node => {
    node.childNodes.forEach(n => {
      if (n.nodeType === 3) { const v = tx(n.nodeValue); if (v != null) { const m = /^(\s*)[\s\S]*?(\s*)$/.exec(n.nodeValue); n.nodeValue = m[1] + v + m[2]; } }
      else if (n.nodeType === 1 && !/^(SCRIPT|STYLE|svg)$/i.test(n.tagName) && !n.hasAttribute("data-render")) walk(n);
    });
  };
  walk(document.body);
  document.querySelectorAll("[aria-label],[title],[alt],[placeholder]").forEach(e => ["aria-label", "title", "alt", "placeholder"].forEach(a => { if (e.hasAttribute(a)) { const v = tx(e.getAttribute(a)); if (v != null) e.setAttribute(a, v); } }));
  const title = document.querySelector("title"); if (title) { const v = tx(title.textContent); if (v != null) title.textContent = v; }
  const desc = document.querySelector('meta[name="description"]'); if (desc) { const v = tx(desc.getAttribute("content")); if (v != null) desc.setAttribute("content", v); }
  // шляхи до файлів — на рівень вище
  document.querySelectorAll("[src],[href]").forEach(e => ["src", "href"].forEach(a => { const v = e.getAttribute(a); if (v && /^assets\//.test(v)) e.setAttribute(a, "../" + v); }));
}

/* ---------- SEO в <head> ---------- */
const realPhone = p => { const d = String(p || "").replace(/[^\d+]/g, ""); return /[1-9]/.test(d.replace(/^\+?380/, "")) ? d : ""; };
const real = s => (s && !/^\[/.test(String(s).trim()) ? String(s) : "");
/* Заголовок і опис згенерованих сторінок (новина, лікар, послуга) */
const isPh = v => /^\s*\[/.test(String(v || ""));
/* Місто клініки — для локального пошуку («невролог у Полтаві»): заголовки згенерованих сторінок і розмітка schema.org.
   Координати — з картки «Медичний центр SavaMedical» у Google Maps. */
const CITY = { name: { uk: "Полтава", en: "Poltava" }, in: { uk: "у Полтаві", en: "in Poltava" }, region: { uk: "Полтавська область", en: "Poltava Oblast" }, lat: 49.6015041, lng: 34.4937262 };
/* Інші написання назви — щоб клініку знаходили й за запитами «савамедикал», «сава медікал» тощо (у т. ч. російською) */
/* Назва сайту в Google (над заголовком у результатах) — як у картці Google Maps */
const SITE_NAME = "Медичний центр SavaMedical";
const ALT_NAMES = ["SavaMedical", "Сава Медікал", "Сава Медикал", "Савамедікал", "Савамедикал", "Медичний центр SavaMedical"];
/* Графік з адмінки («Пн – Чт | 08:00 – 20:00») → schema.org openingHoursSpecification */
const DAY_EN = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const dayIdx = w => { w = String(w).toLowerCase().replace(/[’'ʼ`]/g, "").trim(); const keys = [["пн", "пон", "mon"], ["вт", "вів", "tue"], ["ср", "сер", "wed"], ["чт", "чет", "thu"], ["пт", "пят", "fri"], ["сб", "суб", "sat"], ["нд", "нед", "sun"]]; return keys.findIndex(k => k.some(x => w.startsWith(x))); };
function openingHours(rows) {
  const out = [];
  (rows || []).forEach(([days, time]) => {
    const tm = /(\d{1,2}):(\d{2})\s*[–—-]\s*(\d{1,2}):(\d{2})/.exec(time || ""); if (!tm) return;
    const parts = String(days).split(/\s*[–—-]\s*/), a = dayIdx(parts[0]), b = parts[1] ? dayIdx(parts[1]) : a; if (a < 0 || b < 0) return;
    const list = []; for (let i = a; ; i = (i + 1) % 7) { list.push(DAY_EN[i]); if (i === b || list.length > 7) break; }
    const pad = x => x.padStart(2, "0");
    out.push({ "@type": "OpeningHoursSpecification", dayOfWeek: list, opens: pad(tm[1]) + ":" + tm[2], closes: pad(tm[3]) + ":" + tm[4] });
  });
  return out;
}
const cityIn = lang => CITY.in[lang] || CITY.in.uk, cityName = lang => CITY.name[lang] || CITY.name.uk;
function genMeta(gen, lang) {
  const it = gen.item, en = lang === "en";
  if (gen.kind === "news") {
    const title = Core.tr(it, "title", lang);
    return { title: clip(title, 64) + " | Sava Medical", desc: clip(Core.tr(it, "excerpt", lang) || Core.plainText(Core.tr(it, "body", lang)), 160), image: it.cover, noindex: isPh(title) };
  }
  if (gen.kind === "doctor") {
    const name = Core.tr(it, "name", lang), role = Core.tr(it, "role", lang), bio = Core.tr(it, "bio", lang);
    const exp = it.since ? Core.t(lang, "since")(it.since) : it.exp != null ? Core.t(lang, "expLabel")(it.exp) : "";
    return { title: name + (role ? " — " + role + " " + cityIn(lang) : "") + " | Sava Medical", desc: clip([role, exp].filter(Boolean).join(", ") + ". " + (isPh(bio) ? (en ? "Book an appointment at Sava Medical clinic in Poltava." : "Запис на прийом у клініці Sava Medical у Полтаві.") : bio), 160), image: it.photo, noindex: isPh(name) };
  }
  if (gen.kind === "category") {
    const name = Core.tr(it, "name", lang), list = content.services.filter(s => s.cat === it.id).map(s => Core.tr(s, "name", lang));
    return { title: name + " " + cityIn(lang) + (en ? " — services and prices" : " — послуги та ціни") + " | Sava Medical", desc: clip(name + " " + cityIn(lang) + ": " + list.join(", ") + ". " + (en ? "Book an appointment at Sava Medical clinic." : "Запис у клініці Sava Medical."), 160), image: "", noindex: false };
  }
  const name = Core.tr(it, "name", lang), price = Core.priceText(Core.priceOf(it, content), lang);
  return { title: name + " " + cityIn(lang) + (price ? (en ? " — price " : " — ціна ") + price : "") + " | Sava Medical", desc: clip([Core.tr(it, "note", lang), Core.plainText(Core.tr(it, "desc", lang)) || Core.plainText(Core.tr(it, "prep", lang))].filter(Boolean).join(". "), 160), image: it.img, noindex: isPh(name) };
}
function seoHead(document, lang, page, data, h1, gen) {
  const head = document.head;
  const key = Core.pageKey(lang, page), over = content.seo[key] || {};
  const gm = gen ? genMeta(gen, lang) : null;
  if (gm) { const te = document.querySelector("title"), de = document.querySelector('meta[name="description"]'); if (te) te.textContent = gm.title; if (de) de.setAttribute("content", gm.desc); }
  const titleEl = document.querySelector("title"), descEl = document.querySelector('meta[name="description"]');
  if (over.title && titleEl) titleEl.textContent = over.title;
  if (over.description && descEl) descEl.setAttribute("content", over.description);
  const title = titleEl ? titleEl.textContent : "Sava Medical", desc = descEl ? descEl.getAttribute("content") : "";
  const add = (tag, attrs) => { const e = document.createElement(tag); Object.keys(attrs).forEach(k => e.setAttribute(k, attrs[k])); head.appendChild(e); return e; };
  if (NOINDEX.has(page) || (gm && gm.noindex)) { add("meta", { name: "robots", content: "noindex, follow" }); if (NOINDEX.has(page)) return; }
  // Швидші переходи між сторінками (Chrome/Edge): сторінку підвантажує заздалегідь, коли курсор наводиться на посилання
  const sr = document.createElement("script"); sr.setAttribute("type", "speculationrules");
  sr.textContent = JSON.stringify({ prefetch: [{ where: { and: [{ href_matches: "/*" }, { not: { href_matches: "*admin.html*" } }, { not: { href_matches: "*edit=1*" } }] }, eagerness: "moderate" }] });
  head.appendChild(sr);
  const url = pageUrl(lang, page), img = SITE_URL + "/" + (gm && gm.image ? gm.image : "assets/img/og.jpg");
  add("link", { rel: "canonical", href: url });
  if (Core.LANGS.length > 1) {
    Core.LANGS.forEach(l => add("link", { rel: "alternate", hreflang: l, href: pageUrl(l, page) }));
    add("link", { rel: "alternate", hreflang: "x-default", href: pageUrl("uk", page) });
  }
  const og = { "og:type": gen && gen.kind === "news" ? "article" : "website", "og:site_name": SITE_NAME, "og:title": title, "og:description": desc, "og:url": url, "og:image": img, "og:image:width": gm && gm.image ? (gen.kind === "news" ? "1600" : gen.kind === "doctor" ? "900" : "1200") : "1200", "og:image:height": gm && gm.image ? (gen.kind === "news" ? "1000" : gen.kind === "doctor" ? "720" : "750") : "630", "og:image:alt": gm ? clip(h1 || title, 100) : "Sava Medical", "og:locale": Core.LOCALE[lang] };
  Object.keys(og).forEach(k => add("meta", { property: k, content: og[k] }));
  Core.LANGS.filter(l => l !== lang).forEach(l => add("meta", { property: "og:locale:alternate", content: Core.LOCALE[l] }));
  add("meta", { name: "twitter:card", content: "summary_large_image" });
  add("meta", { name: "application-name", content: SITE_NAME });

  const C = data.clinic, phone = realPhone(C.phone);
  const clinic = { "@type": "MedicalClinic", "@id": SITE_URL + "/#clinic", name: "Sava Medical", alternateName: ALT_NAMES, url: pageUrl(lang, "index.html"), logo: SITE_URL + "/assets/img/logo-512.png", image: img, description: C.tagline };
  if (phone) clinic.telephone = phone;
  if (real(C.address)) {
    // Вулиця без назви міста: місто йде окремим полем addressLocality
    const street = C.address.replace(new RegExp("(^|,)\\s*(м\\.\\s*)?(" + CITY.name.uk + "|" + CITY.name.en + ")\\s*(,|$)", "i"), "$1").replace(/^[\s,]+|[\s,]+$/g, "");
    clinic.address = { "@type": "PostalAddress", streetAddress: street || C.address, addressLocality: cityName(lang), addressRegion: CITY.region[lang] || CITY.region.uk, addressCountry: "UA" };
  }
  clinic.geo = { "@type": "GeoCoordinates", latitude: CITY.lat, longitude: CITY.lng };
  clinic.areaServed = { "@type": "City", name: cityName(lang) };
  const same = [C.instagram, C.telegram, C.facebook].map(Core.safeLink).filter(u => u && !/\[|%5B/i.test(u)); if (same.length) clinic.sameAs = same;
  if (Core.safeLink(C.maps)) clinic.hasMap = C.maps;
  clinic.medicalSpecialty = ["Neurologic", "PrimaryCare"];
  const oh = openingHours(C.hours); if (oh.length) clinic.openingHoursSpecification = oh;
  const pr = data.services.flatMap(s => [s.price].concat(data.doctors.filter(d => d.services.includes(s.id)).map(d => Core.docPrice(s, d)))).filter(v => v != null); if (pr.length) clinic.priceRange = Math.min(...pr) + "–" + Math.max(...pr) + " UAH";
  clinic.currenciesAccepted = "UAH";
  // ціна, що різниться між лікарями, — AggregateOffer (від/до)
  const offerOf = (s, extra) => { const p = Core.priceOf(s, data); if (p.price == null) return null; return Object.assign(p.vary ? { "@type": "AggregateOffer", lowPrice: p.price, highPrice: p.max } : { "@type": "Offer", price: p.price }, { priceCurrency: "UAH" }, extra); };
  const priced = data.services.map(s => offerOf(s, { itemOffered: { "@type": "MedicalProcedure", name: Core.tr(s, "name", lang) } })).filter(Boolean);
  if (page === "prices.html" && priced.length) clinic.hasOfferCatalog = { "@type": "OfferCatalog", name: title, itemListElement: priced };
  const graph = [clinic, { "@type": "WebPage", "@id": url + "#page", url, name: title, description: desc, inLanguage: lang, isPartOf: { "@id": SITE_URL + "/#site" }, about: { "@id": SITE_URL + "/#clinic" } },
    // Назва сайту в результатах Google (замість домену над заголовком) береться з цього вузла на головній
    { "@type": "WebSite", "@id": SITE_URL + "/#site", url: SITE_URL + "/", name: SITE_NAME, alternateName: ["Sava Medical", "SavaMedical", "Сава Медікал"], inLanguage: lang, publisher: { "@id": SITE_URL + "/#clinic" } }];
  if (page !== "index.html") {
    const items = [{ name: Core.t(lang, "home"), item: pageUrl(lang, "index.html") }];
    if (PAGE_PARENT[page]) items.push({ name: Core.t(lang, "services"), item: pageUrl(lang, PAGE_PARENT[page]) });
    if (gen) {
      items.push({ name: Core.t(lang, { news: "news", doctor: "doctors", service: "services", category: "services" }[gen.kind]), item: pageUrl(lang, gen.parent) });
      const c = gen.kind === "service" && data.categories.find(x => x.id === gen.item.cat);
      if (c && data.links.category[c.id]) items.push({ name: Core.tr(c, "name", lang), item: pageUrl(lang, data.links.category[c.id]) });
    }
    items.push({ name: h1 || title, item: url });
    graph.push({ "@type": "BreadcrumbList", itemListElement: items.map((x, i) => ({ "@type": "ListItem", position: i + 1, name: x.name, item: x.item })) });
  }
  if (gen && gen.kind === "news") {
    const n = gen.item;
    // «Корисно знати» — довідкові статті (Article на MedicalWebPage), решта — новини клініки (NewsArticle)
    const tip = n.cat === "porady";
    if (tip) graph[1]["@type"] = ["WebPage", "MedicalWebPage"];
    if (tip && n.date) graph[1].lastReviewed = n.date;
    graph.push({ "@type": tip ? "Article" : "NewsArticle", "@id": url + "#article", headline: clip(Core.tr(n, "title", lang), 110), description: desc, inLanguage: lang, mainEntityOfPage: url, image: n.cover ? [SITE_URL + "/" + n.cover] : [img],
      datePublished: n.date || undefined, dateModified: n.date || undefined, author: { "@id": SITE_URL + "/#clinic" }, publisher: { "@id": SITE_URL + "/#clinic" }, isAccessibleForFree: true,
      articleSection: Core.tr((content.newsCats || []).find(c => c.id === n.cat) || {}, "name", lang) || undefined });
  }
  if (gen && gen.kind === "doctor") {
    const d = gen.item;
    graph.push({ "@type": "Physician", "@id": url + "#physician", name: Core.tr(d, "name", lang), url, jobTitle: Core.tr(d, "role", lang) || undefined, description: isPh(Core.tr(d, "bio", lang)) ? undefined : Core.tr(d, "bio", lang) || undefined,
      image: d.photo ? SITE_URL + "/" + d.photo : undefined, medicalSpecialty: Core.tr(d, "spec", lang) || undefined, worksFor: { "@id": SITE_URL + "/#clinic" }, telephone: phone || undefined });
  }
  if (gen && gen.kind === "service") {
    const sv = gen.item, o = { "@type": "MedicalProcedure", "@id": url + "#service", name: Core.tr(sv, "name", lang), url, description: desc || undefined, image: sv.img ? SITE_URL + "/" + sv.img : undefined, provider: { "@id": SITE_URL + "/#clinic" } };
    const of = offerOf(sv, { url }); if (of) o.offers = of;
    if (!Core.isEmptyRich(Core.tr(sv, "prep", lang))) o.preparation = clip(Core.plainText(Core.tr(sv, "prep", lang)), 500);
    graph.push(o);
  }
  if (page === "doctors.html") {
    const docs = data.doctors.filter(d => real(Core.tr(d, "name", lang)));
    docs.forEach(d => graph.push({ "@type": "Physician", name: Core.tr(d, "name", lang), jobTitle: Core.tr(d, "role", lang) || undefined, worksFor: { "@id": SITE_URL + "/#clinic" }, image: d.photo ? SITE_URL + "/" + d.photo : undefined, url: data.links.doctor[d.id] ? pageUrl(lang, data.links.doctor[d.id]) : url + "#" + d.id }));
  }
  const ld = document.createElement("script"); ld.setAttribute("type", "application/ld+json");
  ld.textContent = JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");
  head.appendChild(ld);
}

/* ---------- Пошуковий індекс ---------- */
const txtOf = node => { const out = []; const w = n => n.childNodes.forEach(c => { if (c.nodeType === 3) out.push(c.nodeValue); else if (c.nodeType === 1 && !/^(SCRIPT|STYLE|svg)$/i.test(c.tagName)) w(c); }); w(node); return Core.norm(out.join(" ")); };
const clip = (s, n) => { s = Core.norm(s); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s; };
function indexPage(document, lang, page, idx) {
  const main = document.getElementById("main"); if (!main || NOINDEX.has(page)) return;
  const h1 = main.querySelector("h1"), title = h1 ? Core.norm(h1.textContent) : page;
  const desc = document.querySelector('meta[name="description"]');
  idx.push({ k: "page", t: title, x: clip(desc ? desc.getAttribute("content") : "", 200), u: page });
  let n = 0;
  main.querySelectorAll("h2, h3").forEach(h => {
    if (h.closest("[data-render]") || h.closest(".banner")) return;
    if (!h.id) h.id = "r" + (++n);
    let txt = "", s = h.nextElementSibling;
    while (s && !/^H[1-3]$/.test(s.tagName) && txt.length < 400) { if (!s.hasAttribute("data-render")) txt += " " + txtOf(s); s = s.nextElementSibling; }
    if (!txt.trim() && h.parentElement) txt = Array.from(h.parentElement.children).filter(x => x !== h).map(txtOf).join(" ");
    idx.push({ k: "section", t: Core.norm(h.textContent), p: title, x: clip(txt, 200), u: page + "#" + h.id });
  });
}
function indexData(lang, data, idx) {
  const catPage = {}; data.categories.forEach(c => { catPage[c.id] = data.links.category[c.id] || "prices.html"; });
  data.categories.forEach(c => { if (data.links.category[c.id] && !c.page) idx.push({ k: "page", t: Core.tr(c, "name", lang), x: clip(Core.t(lang, "catLead").replace("{0}", Core.tr(c, "name", lang)), 200), u: data.links.category[c.id] }); });
  data.services.forEach(s => idx.push({ k: "service", t: Core.tr(s, "name", lang), x: clip([Core.tr(s, "note", lang), Core.priceText(Core.priceOf(s, data), lang)].filter(Boolean).join(" · "), 200), u: data.links.service[s.id] || catPage[s.cat] + "#" + s.id }));
  data.doctors.forEach(d => idx.push({ k: "doctor", t: Core.tr(d, "name", lang), x: clip([Core.tr(d, "role", lang), Core.tr(d, "spec", lang), Core.tr(d, "bio", lang)].filter(Boolean).join(" · "), 200), u: data.links.doctor[d.id] || "doctors.html#" + d.id }));
  Core.newsSorted(data.news).forEach(n => idx.push({ k: "news", t: Core.tr(n, "title", lang), x: clip([Core.fmtDate(n.date, lang), Core.tr(n, "excerpt", lang) || Core.plainText(Core.tr(n, "body", lang))].filter(Boolean).join(" · "), 200), u: data.links.news[n.id] }));
}

/* ---------- Сторінка ---------- */
const jsonForScript = o => JSON.stringify(o).replace(/</g, "\\u003c").replace(/[\u2028\u2029]/g, c => "\\u" + c.charCodeAt(0).toString(16));
function buildPage(page, lang, idx, gen) {
  const { document } = parseHTML(fs.readFileSync(gen ? path.join(ROOT, "templates", gen.kind + ".html") : path.join(ROOT, page), "utf8"));
  const root = lang === "uk" ? "" : "../";
  if (lang !== "uk") translateDoc(document, lang);
  document.documentElement.setAttribute("lang", lang);
  if (root) document.documentElement.setAttribute("data-root", root); else document.documentElement.removeAttribute("data-root");
  const ctx = gen ? { lang, page, root, item: gen.item, kind: gen.kind, navPage: gen.parent } : { lang, page, root };
  const data = Core.renderPage(document, ctx, content);
  const main = document.getElementById("main");
  const key = Core.pageKey(lang, page);
  if (main) { Core.scan(main); Core.applyTexts(main, content.texts[key] || []); }
  const h1 = main && main.querySelector("h1");
  seoHead(document, lang, page, data, h1 ? Core.norm(h1.textContent) : "", gen);
  if (page === "404.html" && process.env.BASE_PATH !== undefined) {
    const base = document.createElement("base"); base.setAttribute("href", process.env.BASE_PATH.replace(/\/+$/, "") + "/");
    document.head.insertBefore(base, document.head.firstChild);
  }
  if (!gen) indexPage(document, lang, page, idx);
  const core = document.querySelector('script[src$="assets/js/cms-core.js"]');
  if (core) {
    const s = document.createElement("script"); s.setAttribute("id", "cms-data"); s.setAttribute("type", "application/json");
    s.textContent = jsonForScript({ lang, page, rev: content.rev, texts: content.texts[key] || [] });
    core.parentNode.insertBefore(s, core);
  }
  // адаптивні картинки: якщо поруч лежать зменшені копії (<назва>-w480.webp, -w800.webp), додаємо srcset/sizes —
  // телефон бере файл у 3–8 разів легший замість повнорозмірного
  document.querySelectorAll("img[src]").forEach(img => {
    if (img.hasAttribute("srcset")) return;
    const set = imgSrcset(img.getAttribute("src"));
    if (!set) return;
    img.setAttribute("srcset", set);
    img.setAttribute("sizes", imgSizes(img));
  });
  // мітка версії для CSS/JS (?v=хеш вмісту): після оновлення сайту браузер не візьме старий стиль з кешу
  document.querySelectorAll('link[rel="stylesheet"][href], script[src]').forEach(el => {
    const attr = el.tagName === "LINK" ? "href" : "src", v = el.getAttribute(attr), h = assetHash(v);
    if (h) el.setAttribute(attr, v + "?v=" + h);
  });
  let out = document.toString();
  if (!/^<!doctype/i.test(out)) out = "<!doctype html>\n" + out;
  const dir = path.join(OUT, lang === "uk" ? "" : lang);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, page), out);
  return data;
}

/* ---------- Адаптивні картинки ---------- */
const SRCSETS = new Map();
function webpWidth(buf) {
  if (buf.length < 30 || buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WEBP") return 0;
  const kind = buf.toString("ascii", 12, 16);
  if (kind === "VP8 ") return buf.readUInt16LE(26) & 0x3fff;
  if (kind === "VP8L") return 1 + (((buf[22] & 0x3f) << 8) | buf[21]);
  if (kind === "VX8X" || kind === "VP8X") return 1 + buf.readUIntLE(24, 3);
  return 0;
}
function imgSrcset(url) {
  const m = /^((?:\.\.\/)*)(assets\/img\/(?:categories|doctors|news|services)\/([a-z0-9-]+))\.webp$/.exec(url || "");
  if (!m || /-w\d+$/.test(m[3])) return "";
  if (!SRCSETS.has(m[2])) {
    const dir = path.join(ROOT, path.dirname(m[2])), base = path.basename(m[2]);
    let out = "";
    try {
      const full = path.join(ROOT, m[2] + ".webp"), w = webpWidth(fs.readFileSync(full));
      const vars = fs.readdirSync(dir).map(f => { const x = new RegExp("^" + base + "-w(\\d+)\\.webp$").exec(f); return x ? +x[1] : 0; }).filter(v => v && (!w || v < w)).sort((a, b) => a - b);
      if (vars.length && w) out = vars.map(v => m[2] + "-w" + v + ".webp " + v + "w").concat(m[2] + ".webp " + w + "w").join(", ");
    } catch (e) { out = ""; }
    SRCSETS.set(m[2], out);
  }
  const set = SRCSETS.get(m[2]);
  return set ? set.split(", ").map(x => m[1] + x).join(", ") : "";
}
function imgSizes(img) {
  const p = img.parentNode, cls = c => p && p.classList && p.classList.contains(c), inside = sel => !!(img.closest && img.closest(sel));
  if (cls("svc-img")) return "(max-width:640px) 48vw, 380px";
  if (cls("mini-ph")) return "64px";
  if (inside(".pf-card")) return "(max-width:640px) 92vw, 420px";
  if (cls("portrait")) return "(max-width:640px) 62vw, 300px";
  if (cls("ncard-img") || cls("scard-img")) return "(max-width:640px) 62vw, 400px"; // 62vw: на екранах 3x беремо ~2x, різниці не видно, а файл утричі легший
  if (cls("art-cover")) return "(max-width:900px) 100vw, 860px";
  return "(max-width:900px) 100vw, 760px";
}

/* ---------- Мітки версій для CSS/JS ---------- */
const HASHES = new Map();
function assetHash(url) {
  const m = /^((?:\.\.\/)*)(assets\/(?:css|js|vendor)\/[^?#]+\.(?:css|js))$/.exec(url || "");
  if (!m) return "";
  if (!HASHES.has(m[2])) {
    const f = path.join(ROOT, m[2]);
    HASHES.set(m[2], fs.existsSync(f) ? crypto.createHash("sha1").update(fs.readFileSync(f)).digest("hex").slice(0, 10) : "");
  }
  return HASHES.get(m[2]);
}

/* ---------- Запуск ---------- */
fs.rmSync(OUT, { recursive: true, force: true });
copyTree(ROOT, OUT);
const pages = fs.readdirSync(ROOT).filter(n => /\.html$/i.test(n)).sort();
const GEN = Core.genPages(content);
const clash = GEN.find(g => pages.includes(g.file)); if (clash) throw new Error("Назва згенерованої сторінки збігається з наявною: " + clash.file);
let count = 0;
for (const lang of Core.LANGS) {
  const idx = []; let data = null;
  for (const page of pages) { if (lang !== "uk" && ONLY_UK.has(page)) continue; data = buildPage(page, lang, idx) || data; count++; }
  for (const g of GEN) { buildPage(g.file, lang, null, g); count++; }
  indexData(lang, data, idx);
  fs.writeFileSync(path.join(OUT, lang === "uk" ? "" : lang, "search.json"), JSON.stringify(idx));
}
/* Старі адреси мовних версій (/ru/ прибрано 2026-12-11, /en/ — 2026-12-13): GitHub Pages не вміє серверних переадресацій,
   тому на місці кожної старої сторінки лежить заглушка з миттєвою переадресацією на українську (Google трактує її як редирект). */
const OLD_LANGS = ["ru", "en"].filter(l => !Core.LANGS.includes(l));
const stub = target => '<!doctype html>\n<html lang="uk"><head><meta charset="utf-8"><meta name="robots" content="noindex, follow"><title>Sava Medical</title>' +
  '<link rel="canonical" href="' + target + '"><meta http-equiv="refresh" content="0; url=' + target + '"><script>location.replace(' + JSON.stringify(target) + ' + location.hash)</script></head>' +
  '<body><p>Сторінка переїхала: <a href="' + target + '">' + target + "</a></p></body></html>\n";
for (const l of OLD_LANGS) {
  fs.mkdirSync(path.join(OUT, l), { recursive: true });
  for (const p of pages) if (!ONLY_UK.has(p)) fs.writeFileSync(path.join(OUT, l, p), stub(pageUrl("uk", p)));
  for (const g of GEN) fs.writeFileSync(path.join(OUT, l, g.file), stub(pageUrl("uk", g.file)));
  fs.writeFileSync(path.join(OUT, l, "search.json"), "[]");
}
// sitemap.xml і robots.txt
const today = (content.updated || new Date().toISOString()).slice(0, 10);
const smPages = pages.filter(p => !NOINDEX.has(p));
const sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'];
for (const p of smPages) for (const l of Core.LANGS) {
  sm.push("  <url><loc>" + pageUrl(l, p) + "</loc><lastmod>" + today + "</lastmod></url>");   // hreflang — у HTML кожної сторінки
}
for (const g of GEN) { if (genMeta(g, "uk").noindex) continue; for (const l of Core.LANGS) sm.push("  <url><loc>" + pageUrl(l, g.file) + "</loc><lastmod>" + (g.kind === "news" && g.item.date ? g.item.date : today) + "</lastmod></url>"); }
sm.push("</urlset>");
fs.writeFileSync(path.join(OUT, "sitemap.xml"), sm.join("\n") + "\n");
fs.writeFileSync(path.join(OUT, "robots.txt"), "User-agent: *\nAllow: /\nDisallow: /admin.html\n\nSitemap: " + SITE_URL + "/sitemap.xml\n");
fs.writeFileSync(path.join(OUT, ".nojekyll"), "");

const miss = Core.LANGS.filter(l => l !== "uk").map(l => [l, [...missing[l]]]).filter(x => x[1].length);
miss.forEach(([l, list]) => { console.warn(`Немає перекладу (${l}): ${list.length}`); list.slice(0, 40).forEach(s => console.warn("  · " + s)); });
console.log(`Готово: ${count} сторінок (${Core.LANGS.join(", ")}), лікарів: ${content.doctors.length}, послуг: ${content.services.length}, новин: ${Core.newsSorted(content.news).length}, сторінок новин/лікарів/послуг: ${GEN.length}, змінених текстів: ${Object.values(content.texts).reduce((a, b) => a + b.length, 0)}, версія контенту: ${content.rev}. Адреса: ${SITE_URL}`);
if (process.env.DUMP_MISSING) fs.writeFileSync(process.env.DUMP_MISSING, JSON.stringify([...missing.ru], null, 1));
if (STRICT && miss.length) process.exit(1);
