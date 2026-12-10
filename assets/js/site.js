"use strict";
/* Sava Medical — поведінка сторінок: меню, пошук, «вгору», підвантаження контенту, запуск редактора.
   Розмітка шапки, підвалу, лікарів і цін створюється під час збирання (tools/build.mjs) тим самим кодом,
   що й тут (assets/js/cms-core.js). Без збирання (локальний перегляд) сторінка домальовується в браузері. */

/* ===== НАЛАШТУВАННЯ ===== */
const DATA = {
  content: "content/site.json",   // усі зміни з адмінки
  /* Репозиторій GitHub, куди адмінка зберігає зміни. Для адреси імʼя.github.io/репозиторій визначається сам.
     Для власного домену впишіть owner (логін GitHub) і repo (назва репозиторію) або заповніть їх на сторінці входу в адмінку. */
  github: { owner: "", repo: "", branch: "main", path: "content/site.json" }
};

const HTML = document.documentElement;
const LANG = SavaCore.LANGS.indexOf((HTML.getAttribute("lang") || "uk").slice(0, 2)) >= 0 ? HTML.getAttribute("lang").slice(0, 2) : "uk";
const ROOT = HTML.getAttribute("data-root") || "";
const currentPage = () => { const p = decodeURIComponent(location.pathname.split("/").pop() || ""); return /^[a-z0-9-]+\.html$/.test(p) ? p : "index.html"; };
const PAGE = currentPage();
const PAGE_KEY = SavaCore.pageKey(LANG, PAGE);
const T = k => SavaCore.t(LANG, k);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const CMS_DATA = (() => { const n = document.getElementById("cms-data"); if (!n) return null; try { return JSON.parse(n.textContent); } catch (e) { return null; } })();
const BAKED = !!CMS_DATA;
let CONTENT = null;                      // повний контент (завантажується лише без збирання та в редакторі)
let pageTexts = BAKED && Array.isArray(CMS_DATA.texts) ? CMS_DATA.texts : [];

/* Перемалювати шапку, підвал і блоки з даними (для локального перегляду й попереднього перегляду в редакторі) */
function rerender(content) {
  CONTENT = SavaCore.normalize(content);
  SavaCore.renderPage(document, { lang: LANG, page: PAGE, root: ROOT }, CONTENT);
  const main = document.getElementById("main");
  SavaCore.scan(main);
  pageTexts = CONTENT.texts[PAGE_KEY] || [];
  SavaCore.applyTexts(main, pageTexts);
  return CONTENT;
}
async function fetchContent() {
  const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 8000);
  try { const r = await fetch(ROOT + DATA.content, { cache: "no-cache", credentials: "omit", signal: ctl.signal }); return r.ok ? await r.json() : null; }
  catch (e) { return null; } finally { clearTimeout(tm); }
}
/* Репозиторій для адмінки */
function ghRepo() {
  const g = Object.assign({}, DATA.github);
  try { const o = JSON.parse(localStorage.getItem("sava_gh_repo") || "null"); if (o && o.owner && o.repo) Object.assign(g, o); } catch (e) { /* ignore */ }
  if ((!g.owner || !g.repo) && /\.github\.io$/i.test(location.hostname)) {
    g.owner = location.hostname.split(".")[0];
    const seg = location.pathname.split("/").filter(Boolean)[0];
    g.repo = seg && !/\.html?$/i.test(seg) && !/^(ru|en)$/.test(seg) ? seg : location.hostname.toLowerCase();
  }
  return g;
}

/* ===== МЕНЮ ===== */
function initMenu() {
  const menu = document.getElementById("menu"), burger = document.getElementById("burger");
  if (!menu || !burger) return;
  const closeAll = except => menu.querySelectorAll(".has-dd.open").forEach(li => { if (li === except) return; li.classList.remove("open"); const b = li.querySelector(".nav-link"); if (b) b.setAttribute("aria-expanded", "false"); });
  burger.addEventListener("click", () => { const o = menu.classList.toggle("open"); burger.setAttribute("aria-expanded", String(o)); });
  menu.addEventListener("click", e => {
    const b = e.target.closest("button.nav-link"); if (!b) return;
    const li = b.parentElement, open = !li.classList.contains("open");
    closeAll(li); li.classList.toggle("open", open); b.setAttribute("aria-expanded", String(open));
  });
  document.addEventListener("click", e => { if (!e.target.closest("#navbar")) closeAll(); });
  document.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    const open = menu.querySelector(".has-dd.open .nav-link");
    closeAll(); if (menu.classList.contains("open")) { menu.classList.remove("open"); burger.setAttribute("aria-expanded", "false"); burger.focus(); } else if (open) open.focus();
  });
}

/* ===== ВГОРУ ===== */
function initTotop() {
  const t = document.getElementById("totop"); if (!t) return;
  t.setAttribute("aria-label", T("toTop"));
  let ticking = false;
  window.addEventListener("scroll", () => { if (ticking) return; ticking = true; requestAnimationFrame(() => { t.classList.toggle("show", window.scrollY > 520); ticking = false; }); }, { passive: true });
  t.addEventListener("click", () => { window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); });
}

/* ===== ПОШУК ===== */
const fold = s => String(s || "").toLowerCase().replace(/[’'ʼ`]/g, "").replace(/ё/g, "е").replace(/ґ/g, "г").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
function initSearch() {
  const btn = document.getElementById("searchBtn"); if (!btn) return;
  btn.setAttribute("aria-label", T("search")); const lbl = btn.querySelector(".ns-label"); if (lbl) lbl.textContent = T("search");
  let dlg = null, input, list, status, index = null, loading = null, items = [], active = -1;
  const load = () => loading || (loading = fetch("search.json", { credentials: "omit" }).then(r => (r.ok ? r.json() : null)).catch(() => null).then(j => j || clientIndex()).then(j => {
    index = (Array.isArray(j) ? j : []).map(e => ({ e, ft: fold(e.t), fx: fold((e.p || "") + " " + (e.x || "")) }));
    if (input && input.value) run();
  }));
  function build() {
    dlg = el("dialog", "search-dlg"); dlg.setAttribute("aria-label", T("search"));
    const box = el("div", "search-box");
    const bar = el("div", "search-bar");
    bar.innerHTML = SavaCore.ico("search");
    input = el("input"); input.type = "search"; input.placeholder = T("searchPh"); input.setAttribute("aria-label", T("search")); input.setAttribute("autocomplete", "off"); input.setAttribute("enterkeyhint", "search");
    input.setAttribute("role", "combobox"); input.setAttribute("aria-expanded", "false"); input.setAttribute("aria-controls", "search-list"); input.setAttribute("aria-autocomplete", "list");
    const close = el("button", "search-x"); close.type = "button"; close.setAttribute("aria-label", T("searchClose")); close.innerHTML = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
    close.addEventListener("click", () => dlg.close());
    bar.append(input, close);
    list = el("ul", "search-list"); list.id = "search-list"; list.setAttribute("role", "listbox"); list.setAttribute("aria-label", T("search"));
    status = el("p", "search-status"); status.setAttribute("role", "status"); status.setAttribute("aria-live", "polite");
    box.append(bar, status, list); dlg.append(box); document.body.append(dlg);
    dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener("close", () => { document.body.classList.remove("search-open"); btn.focus({ preventScroll: true }); });
    let tm; input.addEventListener("input", () => { clearTimeout(tm); tm = setTimeout(run, 60); });
    input.addEventListener("keydown", e => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (!items.length) return; setActive((active + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length); }
      else if (e.key === "Enter") { const a = items[active >= 0 ? active : 0]; if (a) { e.preventDefault(); go(a.getAttribute("href")); } }
    });
  }
  function setActive(i) {
    items.forEach((a, k) => a.setAttribute("aria-selected", String(k === i)));
    active = i; const a = items[i];
    if (a) { input.setAttribute("aria-activedescendant", a.id); a.scrollIntoView({ block: "nearest" }); } else input.removeAttribute("aria-activedescendant");
  }
  function go(href) {
    dlg.close();
    const u = new URL(href, location.href);
    if (u.pathname === location.pathname && u.hash) { history.replaceState(null, "", u.hash); const t = document.getElementById(u.hash.slice(1)); if (t) { t.scrollIntoView({ block: "center" }); t.classList.remove("hit"); void t.offsetWidth; t.classList.add("hit"); } }
    else location.href = u.href;
  }
  const mark = (text, stems) => {
    let h = SavaCore.esc(text);
    stems.forEach(s => { if (s.length < 2) return; const re = new RegExp("(^|[^\\p{L}\\p{N}])(" + s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "[\\p{L}\\p{N}]*)", "giu"); h = h.replace(re, "$1<mark>$2</mark>"); });
    return h;
  };
  function run() {
    const q = fold(input.value); list.textContent = ""; items = []; active = -1; input.removeAttribute("aria-activedescendant");
    if (q.length < 2) { status.textContent = q ? T("searchHint") : ""; input.setAttribute("aria-expanded", "false"); return; }
    if (!index) { status.textContent = "…"; load(); return; }
    const toks = q.split(" ").filter(Boolean);
    const stems = toks.map(w => (w.length > 5 ? w.slice(0, w.length - 2) : w.length > 3 ? w.slice(0, w.length - 1) : w));
    const W = { service: 3, doctor: 3, page: 2.5, section: 1 };
    const res = [];
    index.forEach(r => {
      let score = 0;
      for (const s of stems) {
        const inT = (" " + r.ft).indexOf(" " + s) >= 0, inX = (" " + r.fx).indexOf(" " + s) >= 0;
        if (!inT && !inX && r.ft.indexOf(s) < 0 && r.fx.indexOf(s) < 0) return;
        score += inT ? 4 : inX ? 2 : 1;
      }
      if (r.ft.startsWith(stems[0])) score += 2;
      res.push([score * (W[r.e.k] || 1), r.e]);
    });
    res.sort((a, b) => b[0] - a[0]);
    const kinds = T("searchKinds");
    res.slice(0, 12).forEach(([, e], i) => {
      const li = el("li"); li.setAttribute("role", "presentation");
      const a = el("a", "search-hit"); a.href = e.u; a.id = "sr-" + i; a.setAttribute("role", "option"); a.setAttribute("aria-selected", "false");
      a.innerHTML = '<span class="sh-kind">' + SavaCore.esc(kinds[e.k] || "") + '</span><span class="sh-t">' + mark(e.t, stems) + "</span>" + (e.x || e.p ? '<span class="sh-x">' + mark(e.k === "section" && e.p ? e.p + " · " + (e.x || "") : e.x, stems) + "</span>" : "");
      a.addEventListener("click", ev => { ev.preventDefault(); go(e.u); });
      a.addEventListener("pointermove", () => { if (active !== i) setActive(i); });
      li.append(a); list.append(li); items.push(a);
    });
    input.setAttribute("aria-expanded", String(items.length > 0));
    status.textContent = items.length ? "" : T("searchNone");
    if (items.length) setActive(0);
  }
  const open = () => {
    if (document.body.classList.contains("ed")) return;
    if (!dlg) build();
    if (dlg.open) return;
    dlg.showModal(); document.body.classList.add("search-open"); input.select(); load();
  };
  btn.addEventListener("click", open);
  document.addEventListener("keydown", e => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
    if ((e.key === "k" || e.key === "K" || e.key === "л" || e.key === "Л") && (e.ctrlKey || e.metaKey)) { e.preventDefault(); open(); }
    else if (e.key === "/" && !typing) { e.preventDefault(); open(); }
  });
}

/* Запасний індекс пошуку, якщо сайт опубліковано без збирання (немає search.json): читаємо сторінки прямо в браузері */
const SEARCH_PAGES = ["index.html", "about.html", "services.html", "service-konsultaciyi.html", "service-nevrologiya.html", "service-neyrokhirurhiya.html", "service-diahnostyka.html", "service-laboratoriya.html", "prices.html", "doctors.html", "contacts.html", "privacy.html"];
async function clientIndex() {
  const idx = [], n = SavaCore.norm;
  const content = CONTENT || SavaCore.normalize(await fetchContent());
  const txt = el => (el ? n(el.textContent) : "");
  await Promise.all(SEARCH_PAGES.map(async p => {
    try {
      const r = await fetch(p, { credentials: "omit" }); if (!r.ok) return;
      const d = new DOMParser().parseFromString(await r.text(), "text/html"), main = d.getElementById("main"); if (!main) return;
      const h1 = txt(main.querySelector("h1")) || p, md = d.querySelector('meta[name="description"]');
      idx.push({ k: "page", t: h1, x: md ? md.getAttribute("content") || "" : "", u: p });
      main.querySelectorAll("h2, h3").forEach(h => {
        if (h.closest("[data-render]") || h.closest(".banner") || h.classList.contains("sr-only")) return;
        let x = "", s = h.nextElementSibling;
        while (s && !/^H[1-3]$/.test(s.tagName) && x.length < 300) { x += " " + s.textContent; s = s.nextElementSibling; }
        if (!x.trim() && h.parentElement) x = Array.from(h.parentElement.children).filter(c => c !== h).map(c => c.textContent).join(" ");
        idx.push({ k: "section", t: txt(h), p: h1, x: n(x).slice(0, 200), u: p });
      });
    } catch (e) { /* пропускаємо сторінку */ }
  }));
  const catPage = {}; content.categories.forEach(c => { catPage[c.id] = c.page || "prices.html"; });
  content.services.forEach(s => idx.push({ k: "service", t: SavaCore.tr(s, "name", LANG), x: [SavaCore.tr(s, "note", LANG), SavaCore.money(s.price, LANG)].filter(Boolean).join(" · "), u: catPage[s.cat] + "#" + s.id }));
  content.doctors.forEach(d => idx.push({ k: "doctor", t: SavaCore.tr(d, "name", LANG), x: [SavaCore.tr(d, "role", LANG), SavaCore.tr(d, "bio", LANG)].filter(Boolean).join(" · "), u: "doctors.html#" + d.id }));
  return idx;
}

/* Підсвітити рядок, на який перейшли за посиланням (#послуга, #лікар) */
function initTarget() {
  const hit = () => { if (!location.hash) return; const t = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (t && (t.classList.contains("row") || t.classList.contains("person"))) { t.classList.remove("hit"); void t.offsetWidth; t.classList.add("hit"); } };
  window.addEventListener("hashchange", hit); hit();
}

/* ===== СТАРТ ===== */
document.addEventListener("DOMContentLoaded", () => {
  let ready = Promise.resolve();
  if (!BAKED) { rerender(SavaCore.emptyContent()); ready = fetchContent().then(c => { if (c) rerender(c); }); }
  initMenu(); initTotop(); initSearch(); initTarget();
  if (/[?&]edit=1(&|$)/.test(location.search)) ready.then(() => {
    const add = src => new Promise((ok, no) => { const sc = document.createElement("script"); sc.src = ROOT + src; sc.onload = ok; sc.onerror = no; document.body.append(sc); });
    add("assets/js/gh-store.js").then(() => add("assets/js/editor.js")).catch(() => { location.href = ROOT + "admin.html"; });
  });
});
