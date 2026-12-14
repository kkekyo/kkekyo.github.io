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
const SEARCH_PAGES = ["index.html", "about.html", "services.html", "service-konsultaciyi.html", "service-nevrologiya.html", "service-neyrokhirurhiya.html", "service-diahnostyka.html", "service-laboratoriya.html", "prices.html", "doctors.html", "news.html", "contacts.html", "privacy.html"];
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
  const catLinks = SavaCore.linksOf(content).category, catPage = {}; content.categories.forEach(c => { catPage[c.id] = catLinks[c.id] || "prices.html"; });
  content.services.forEach(s => idx.push({ k: "service", t: SavaCore.tr(s, "name", LANG), x: [SavaCore.tr(s, "note", LANG), SavaCore.priceText(SavaCore.priceOf(s, content), LANG)].filter(Boolean).join(" · "), u: catPage[s.cat] + "#" + s.id }));
  content.doctors.forEach(d => idx.push({ k: "doctor", t: SavaCore.tr(d, "name", LANG), x: [SavaCore.tr(d, "role", LANG), SavaCore.tr(d, "bio", LANG)].filter(Boolean).join(" · "), u: "doctors.html#" + d.id }));
  return idx;
}

/* Підсвітити рядок, на який перейшли за посиланням (#послуга, #лікар) */
function initTarget() {
  const hit = () => { if (!location.hash) return; const t = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (t && (t.classList.contains("row") || t.classList.contains("person"))) { t.classList.remove("hit"); void t.offsetWidth; t.classList.add("hit"); } };
  window.addEventListener("hashchange", hit); hit();
}


/* ===== ФІЛЬТРИ (лікарі, послуги, новини): чіпси + пошук + «Показати ще» ===== */
const motionOK = () => !matchMedia("(prefers-reduced-motion: reduce)").matches;
function initFilters() {
  document.querySelectorAll("[data-flt]").forEach(root => {
    const list = root.querySelector("[data-flt-list]"); if (!list) return;
    const items = Array.from(list.querySelectorAll("[data-flt-item]"));
    const chips = Array.from(root.querySelectorAll(".chip[data-f]"));
    const q = root.querySelector("[data-flt-q]"), count = root.querySelector("[data-flt-count]"), empty = root.querySelector("[data-flt-empty]");
    const moreWrap = root.querySelector("[data-flt-morewrap]"), more = root.querySelector("[data-flt-more]");
    const size = Number(root.getAttribute("data-size")) || 0, param = root.getAttribute("data-param");
    const texts = items.map(it => fold(it.getAttribute("data-q") || it.textContent));
    let cat = "*", limit = size, first = true;
    const apply = (animate) => {
      const words = fold(q ? q.value : "").split(" ").filter(Boolean);
      const match = items.map((it, i) => (cat === "*" || it.getAttribute("data-cat") === cat) && words.every(w => texts[i].indexOf(w) >= 0));
      const total = match.filter(Boolean).length;
      const run = () => {
        let shown = 0;
        items.forEach((it, i) => { const on = match[i] && (!limit || shown < limit); if (on) shown++; it.hidden = !on; });
        if (empty) empty.hidden = total > 0;
        if (moreWrap) moreWrap.hidden = !limit || total <= limit;
        if (count) { const filtered = cat !== "*" || words.length; count.hidden = !filtered || !total; count.textContent = T("found")(total); }
      };
      // плавна перебудова сітки (View Transitions API); без підтримки або зі «зменшеним рухом» — миттєво
      if (animate && document.startViewTransition && motionOK()) {
        items.forEach((it, i) => { it.style.viewTransitionName = it.hidden && !match[i] ? "" : "flt-" + i; });
        document.startViewTransition(run).finished.finally(() => items.forEach(it => { it.style.viewTransitionName = ""; }));
      } else run();
      if (!first && param) { const u = new URL(location.href); if (cat === "*") u.searchParams.delete(param); else u.searchParams.set(param, cat); history.replaceState(null, "", u); }
      first = false;
    };
    const pick = (c, animate) => { cat = chips.some(b => b.getAttribute("data-f") === c) ? c : "*"; chips.forEach(b => b.setAttribute("aria-pressed", String(b.getAttribute("data-f") === cat))); limit = size; apply(animate); };
    chips.forEach(b => b.addEventListener("click", () => { pick(b.getAttribute("data-f"), true); }));
    if (q) { let tm; q.addEventListener("input", () => { clearTimeout(tm); tm = setTimeout(() => { limit = size; apply(false); }, 120); }); }
    if (more) more.addEventListener("click", () => {
      const before = items.filter(it => !it.hidden).length;
      limit += size; apply(false);
      const next = items.filter(it => !it.hidden)[before]; if (next) { const a = next.querySelector("h3 a, a"); if (a) a.focus({ preventScroll: true }); next.scrollIntoView({ block: "nearest", behavior: motionOK() ? "smooth" : "auto" }); }
    });
    const reset = root.querySelector("[data-flt-reset]"); if (reset) reset.addEventListener("click", () => { if (q) q.value = ""; pick("*", true); });
    // фільтр з адреси: doctors.html?spec=nevrolog, services.html?cat=laboratoriya
    const fromUrl = param ? new URLSearchParams(location.search).get(param) : null;
    pick(fromUrl || "*", false);
  });
}

/* ===== ПОЯВА ПРИ ПРОКРУЧУВАННІ ===== */
function initReveal() {
  if (!("IntersectionObserver" in window) || !motionOK() || document.body.classList.contains("ed")) return;
  const sel = ".ncard, .scard, .person, .topic, .feat, .svc-card, .pf-facts > div, .mini-doc, .art-cover, .svc-top, .rows, .group";
  const els = Array.from(document.querySelectorAll("#main " + sel)).filter(e => !e.closest(".banner"));
  const vh = innerHeight;
  const io = new IntersectionObserver(entries => {
    let k = 0;
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      const e = en.target; io.unobserve(e);
      e.style.setProperty("--i", String(Math.min(k++, 6)));
      // картка з'являється, коли її фото вже завантажене й декодоване (але чекаємо не довше 900 мс)
      const pics = Array.from(e.querySelectorAll("img")).filter(i => !(i.complete && i.naturalWidth));
      pics.forEach(i => { i.loading = "eager"; });
      const ready = pics.length ? Promise.race([Promise.all(pics.map(i => (i.decode ? i.decode() : Promise.resolve()).catch(() => {}))), new Promise(r => setTimeout(r, 900))]) : null;
      let done = false; const fin = () => { if (done) return; done = true; e.classList.remove("rv", "in"); e.style.removeProperty("--i"); };
      const show = () => { e.classList.add("in"); setTimeout(fin, 1200); };
      if (ready) ready.then(() => requestAnimationFrame(show)); else show();
      // після появи прибираємо службові класи: інакше .rv.in{transform:none} перебиває натискання (:active) і наведення карток
      e.addEventListener("transitionend", ev => { if (ev.target === e && ev.propertyName === "transform") fin(); });
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  els.forEach(e => { if (e.getBoundingClientRect().top < vh * 0.92) return; e.classList.add("rv"); io.observe(e); });
  // фото починають вантажитись заздалегідь, за ~1,5 екрана до появи (Safari з loading="lazy" чекає надто довго)
  const pre = new IntersectionObserver(entries => entries.forEach(en => { if (!en.isIntersecting) return; pre.unobserve(en.target); en.target.loading = "eager"; }), { rootMargin: "0px 0px 150% 0px" });
  document.querySelectorAll('#main img[loading="lazy"]').forEach(i => pre.observe(i));
}

/* ===== ПОДІЛИТИСЯ НОВИНОЮ ===== */
function initShare() {
  document.querySelectorAll("[data-share]").forEach(box => {
    const url = location.href.split("#")[0].split("?")[0], title = document.title;
    box.querySelectorAll("[data-net]").forEach(b => {
      const n = b.getAttribute("data-net");
      if (n === "tg") b.href = "https://t.me/share/url?url=" + encodeURIComponent(url) + "&text=" + encodeURIComponent(title);
      else if (n === "fb") b.href = "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(url);
      else if (n === "copy") b.addEventListener("click", async () => {
        try {
          if (navigator.share && matchMedia("(pointer: coarse)").matches) { await navigator.share({ title, url }); return; }
          await navigator.clipboard.writeText(url);
          const s = b.querySelector("span"), old = s.textContent; s.textContent = b.getAttribute("data-done"); b.classList.add("done");
          setTimeout(() => { s.textContent = old; b.classList.remove("done"); }, 2200);
        } catch (e) { /* користувач скасував або буфер недоступний */ }
      });
    });
    box.hidden = false;
  });
}

/* ===== СТАРТ ===== */
document.addEventListener("DOMContentLoaded", () => {
  let ready = Promise.resolve();
  if (!BAKED) { rerender(SavaCore.emptyContent()); ready = fetchContent().then(c => { if (c) rerender(c); }); }
  // iOS Safari вмикає :active (анімацію натискання) лише якщо на сторінці є обробник touchstart
  document.addEventListener("touchstart", () => {}, { passive: true });
  initMenu(); initTotop(); initSearch(); initTarget();
  ready.then(() => { initFilters(); initShare(); initReveal(); });
  if (/[?&]edit=1(&|$)/.test(location.search)) ready.then(() => {
    const add = src => new Promise((ok, no) => { const sc = document.createElement("script"); sc.src = ROOT + src; sc.onload = ok; sc.onerror = no; document.body.append(sc); });
    add("assets/js/gh-store.js").then(() => add("assets/js/editor.js")).catch(() => { location.href = ROOT + "admin.html"; });
  });
});
