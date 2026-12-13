/* Адмінка Sava Medical: вхід за ключем GitHub і вкладки «Сторінки», «Лікарі», «Послуги й ціни», «Контакти», «SEO».
   Тексти на самих сторінках змінюються у візуальному редакторі (сторінка?edit=1). */
(() => {
  "use strict";
  const root = document.getElementById("adm"); if (!root) return;
  const C = SavaCore;
  const PAGES = [["index.html", "Головна"], ["about.html", "Про клініку"], ["services.html", "Усі послуги"], ["service-konsultaciyi.html", "Консультації"], ["service-nevrologiya.html", "Неврологія"], ["service-neyrokhirurhiya.html", "Нейрохірургія"], ["service-diahnostyka.html", "Діагностика"], ["service-laboratoriya.html", "Лабораторія"], ["prices.html", "Ціни"], ["doctors.html", "Лікарі"], ["news.html", "Новини"], ["contacts.html", "Контакти"], ["privacy.html", "Конфіденційність"]];
  const LNAME = { uk: "Українська", ru: "Російська", en: "Англійська" };
  const TABS = [["pages", "Сторінки"], ["news", "Новини"], ["doctors", "Лікарі"], ["services", "Послуги й ціни"], ["contacts", "Контакти"], ["seo", "SEO"]];
  let uidN = 0;
  const id = p => (p || "f") + (++uidN);
  const btn = (text, cls, onClick, label) => { const b = el("button", "a-btn" + (cls ? " " + cls : ""), text); b.type = "button"; if (label) b.setAttribute("aria-label", label); if (onClick) b.addEventListener("click", onClick); return b; };
  const fld = (label, input, hint) => {
    const d = el("div", "field"), l = el("label", null, label); input.id = input.id || id("af"); l.htmlFor = input.id; d.append(l, input);
    if (hint) { const h = el("small", "adm-hint", hint); h.id = input.id + "h"; input.setAttribute("aria-describedby", h.id); d.append(h); }
    return d;
  };
  const inp = (value, onInput, o) => {
    o = o || {}; const i = el(o.multi ? "textarea" : "input");
    if (o.multi) i.rows = o.rows || 3; else i.type = o.type || "text";
    i.value = value == null ? "" : value; if (o.max) i.maxLength = o.max; if (o.ph) i.placeholder = o.ph; if (o.min != null) i.min = o.min; if (o.maxN != null) i.max = o.maxN;
    if (o.type === "number") { i.inputMode = "numeric"; i.step = "1"; }
    i.spellcheck = o.type !== "url" && o.type !== "number";
    if (onInput) i.addEventListener("input", () => onInput(i.value, i));
    return i;
  };
  let toastT; const toast = (m, bad, ms) => { let t = document.querySelector(".ed-toast"); if (!t) { t = el("div", "ed-toast"); t.setAttribute("role", "status"); t.setAttribute("aria-live", "polite"); document.body.append(t); } t.textContent = m; t.className = "ed-toast show" + (bad ? " bad" : ""); clearTimeout(toastT); if (ms !== 0) toastT = setTimeout(() => { t.className = "ed-toast"; }, ms || (bad ? 9000 : 4500)); };

  /* ================= Вхід ================= */
  function login(msg) {
    root.textContent = "";
    const g = SavaGH.repo();
    const f = el("form", "form-card adm-card"); f.noValidate = true;
    const key = inp("", null, { type: "password", max: 300 }); key.autocomplete = "off"; key.spellcheck = false;
    const remember = el("input"); remember.type = "checkbox"; remember.checked = true; remember.id = "afRem";
    const rl = el("label", "consent"); rl.htmlFor = "afRem"; rl.append(remember, el("span", null, "Запам'ятати на цьому комп'ютері (не ставте на чужому)"));
    const owner = inp(g.owner || "", null, { ph: "наприклад, kkekyo" }), repo = inp(g.repo || "", null, { ph: "наприклад, kkekyo.github.io" }), branch = inp(g.branch || "main");
    [owner, repo, branch].forEach(x => { x.autocomplete = "off"; x.spellcheck = false; x.autocapitalize = "off"; });
    const set = el("details", "adm-set"); set.append(el("summary", null, "Налаштування репозиторію (для адміністратора)"),
      fld("Власник — логін GitHub латиницею", owner, "Частина адреси після github.com/ — не ім'я людини"), fld("Репозиторій", repo, "Точна назва, як в адресі github.com/логін/назва"), fld("Гілка", branch, "Зазвичай main"));
    if (!g.owner || !g.repo) set.open = true;
    const err = el("p", "err adm-err", msg || ""); err.setAttribute("role", "alert");
    const go = el("button", "btn btn-acc", "Увійти"); go.type = "submit";
    f.append(el("h2", null, "Вхід для редагування"), el("p", "adm-lead", "Вставте ключ доступу, який вам надіслали. Вводити його потрібно лише один раз на цьому комп'ютері."),
      fld("Ключ доступу", key, "Довгий рядок, що починається з github_pat_"), rl, set, err, go, el("p", "adm-hint", "Ключ видає той, хто налаштовував сайт. Нікому його не пересилайте."));
    f.addEventListener("submit", async ev => {
      ev.preventDefault(); err.textContent = "";
      const k = key.value.trim();
      if (k.length < 20) { err.textContent = "Вставте ключ доступу повністю."; key.focus(); return; }
      const r = { owner: owner.value.trim().replace(/^https?:\/\/github\.com\//i, "").split("/")[0], repo: repo.value.trim().replace(/\.git$/, ""), branch: branch.value.trim() || "main" };
      if (!/^[A-Za-z0-9-]{1,39}$/.test(r.owner)) { err.textContent = "«Власник» — це логін GitHub латиницею (літери, цифри, дефіс), а не ім'я."; set.open = true; owner.focus(); return; }
      if (!/^[A-Za-z0-9._-]{1,100}$/.test(r.repo)) { err.textContent = "Перевірте назву репозиторію."; set.open = true; repo.focus(); return; }
      SavaGH.setRepo(r);
      go.disabled = true; go.textContent = "Перевіряємо…";
      SavaGH.setToken(k, remember.checked);
      try { await SavaGH.check(); key.value = ""; app(); }
      catch (e) { SavaGH.setToken(null); err.textContent = e.message; go.disabled = false; go.textContent = "Увійти"; }
    });
    root.append(f); key.focus();
  }

  /* ================= Робоча копія ================= */
  let W = null, SNAP = "", photos = {}, removed = new Set(), origPhotos = new Set(), tab = "pages", saving = false;
  const managed = () => JSON.stringify([W.values, W.seo, W.categories, W.services, W.doctors, W.news, W.newsCats, Object.keys(photos), Object.keys(pend)]);
  const dirty = () => !!W && managed() !== SNAP;
  let bar, barText, bSave, bUndo, panel, tabBtns = {};
  const touch = () => { if (!bar) return; const d = dirty(); bar.classList.toggle("on", d); barText.textContent = d ? "Є незбережені зміни" : "Усі зміни збережено"; bSave.disabled = !d || saving; bUndo.disabled = !d || saving; };
  window.addEventListener("beforeunload", e => { if (dirty()) { e.preventDefault(); e.returnValue = ""; } });

  async function app() {
    root.textContent = ""; root.append(el("p", "adm-lead", "Завантажуємо дані сайту…"));
    try { const { content } = await SavaGH.load(); W = content; }
    catch (e) { if (e.code === 401 || e.code === 404 || e.code === "config") SavaGH.setToken(null); return login(e.message); }
    SNAP = managed(); origPhotos = new Set(W.doctors.map(d => d.photo).filter(Boolean));
    root.textContent = "";
    const g = SavaGH.repo();
    const top = el("div", "a-top");
    const tl = el("div"); tl.append(el("h2", null, "Керування сайтом"), el("p", "adm-hint", "Репозиторій " + g.owner + "/" + g.repo + ". Кожне збереження видно в історії GitHub, його можна відкотити."));
    const out = el("a", "btn btn-out btn-sm", "Вийти"); out.href = "#"; out.addEventListener("click", e => { e.preventDefault(); if (dirty() && !confirm("Є незбережені зміни. Вийти без збереження?")) return; if (!confirm("Після виходу ключ доведеться вставити ще раз. Вийти?")) return; SavaGH.setToken(null); W = null; login(""); });
    top.append(tl, out);
    const tabs = el("div", "a-tabs"); tabs.setAttribute("role", "tablist"); tabs.setAttribute("aria-label", "Розділи адмінки");
    TABS.forEach(([k, n]) => { const b = el("button", "a-tab", n); b.type = "button"; b.setAttribute("role", "tab"); b.id = "tab-" + k; b.setAttribute("aria-controls", "a-panel"); b.addEventListener("click", () => show(k, true)); tabBtns[k] = b; tabs.append(b); });
    tabs.addEventListener("keydown", e => { if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return; const ks = TABS.map(x => x[0]); const i = (ks.indexOf(tab) + (e.key === "ArrowRight" ? 1 : -1) + ks.length) % ks.length; show(ks[i], true); tabBtns[ks[i]].focus(); });
    panel = el("div", "a-panel"); panel.id = "a-panel"; panel.setAttribute("role", "tabpanel"); panel.tabIndex = -1;
    bar = el("div", "a-save"); barText = el("span", "a-save-t", "Усі зміни збережено");
    bUndo = btn("Скасувати зміни", "", () => { if (!confirm("Повернути всі незбережені зміни?")) return; W = JSON.parse(JSON.stringify(SAVED)); Object.values(photos).forEach(p => URL.revokeObjectURL(p.url)); photos = {}; Object.values(pend).forEach(p => URL.revokeObjectURL(p.url)); pend = {}; removed = new Set(); show(tab); touch(); });
    bSave = btn("Зберегти", "a-primary", saveAll);
    bar.append(barText, bUndo, bSave);
    root.append(top, tabs, panel, bar);
    SAVED = JSON.parse(JSON.stringify(W));
    const h = location.hash.slice(1); show(TABS.some(x => x[0] === h) ? h : "pages");
    touch();
  }
  let SAVED = null;
  window.addEventListener("hashchange", () => { const h = location.hash.slice(1); if (W && panel && TABS.some(x => x[0] === h) && h !== tab) show(h); });
  function show(k, push) {
    tab = k; Object.keys(tabBtns).forEach(x => { tabBtns[x].setAttribute("aria-selected", String(x === k)); tabBtns[x].tabIndex = x === k ? 0 : -1; });
    panel.setAttribute("aria-labelledby", "tab-" + k);
    if (push) history.replaceState(null, "", "#" + k);
    panel.textContent = "";
    ({ pages: tabPages, news: tabNews, doctors: tabDoctors, services: tabServices, contacts: tabContacts, seo: tabSeo })[k]();
  }
  const head = (title, text, extra) => { const d = el("div", "a-head"); const t = el("div"); t.append(el("h3", null, title)); if (text) t.append(el("p", "adm-hint", text)); d.append(t); if (extra) d.append(extra); return d; };
  const move = (arr, i, d) => { const j = i + d; if (j < 0 || j >= arr.length) return false; const x = arr[i]; arr[i] = arr[j]; arr[j] = x; return true; };
  const trBox = (item, keys, labels, o) => {
    if (C.LANGS.length < 2) return document.createDocumentFragment();   // сайт однією мовою — перекладів немає
    const box = el("details", "a-tr"); box.append(el("summary", null, "Переклад англійською"));
    C.LANGS.filter(l => l !== "uk").forEach(l => {
      const g = el("div", "a-tr-l"); g.append(el("b", null, LNAME[l]));
      keys.forEach((k, i) => { g.append(fld(labels[i], inp(item.i18n && item.i18n[l] && item.i18n[l][k] || "", v => { item.i18n = item.i18n || {}; item.i18n[l] = item.i18n[l] || {}; if (v.trim()) item.i18n[l][k] = v; else { delete item.i18n[l][k]; if (!Object.keys(item.i18n[l]).length) delete item.i18n[l]; } touch(); }, Object.assign({ max: 2000 }, (o && o[k]) || {})))); });
      box.append(g);
    });
    box.append(el("small", "adm-hint", "Порожньо — на англійській версії буде показано український текст."));
    return box;
  };

  /* ---------- Сторінки ---------- */
  function tabPages() {
    let lang = "uk";
    panel.append(head("Тексти на сторінках", "Оберіть мову й сторінку. Вона відкриється як на сайті: натисніть на текст, змініть і натисніть «Зберегти». Лікарів, ціни й контакти змінюйте у сусідніх вкладках."));
    const seg = el("div", "a-seg"); seg.setAttribute("role", "radiogroup"); seg.setAttribute("aria-label", "Мова сторінок");
    const grid = el("div", "adm-pages");
    const draw = () => { grid.textContent = ""; PAGES.forEach(([h, n]) => { const a = el("a", "adm-page", n); a.href = (lang === "uk" ? "" : lang + "/") + h + "?edit=1"; grid.append(a); }); };
    C.LANGS.forEach(l => { const b = el("button", "a-seg-b", LNAME[l]); b.type = "button"; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", String(l === lang)); b.addEventListener("click", () => { lang = l; seg.querySelectorAll("button").forEach(x => x.setAttribute("aria-checked", String(x === b))); draw(); }); seg.append(b); }); if (C.LANGS.length < 2) seg.hidden = true;
    draw(); panel.append(seg, grid);
    if (dirty()) panel.append(el("p", "a-warn", "Спочатку збережіть зміни в адмінці — інакше редактор сторінок їх не побачить."));
  }

  /* ================= Зображення й редактор тексту (Quill) ================= */
  let pend = {};   // нові зображення новин і послуг: { шлях у репозиторії: { base64, url } } — потрапляють у коміт під час збереження
  const imgUrl = p => (p ? (pend[p] ? pend[p].url : recent[p] || p) : "");
  const IMG_PATH_RE = /assets\/img\/(?:news|services|doctors)\/[a-z0-9-]+\.(?:webp|jpe?g|png)/g;
  const toEditor = html => String(html || "").replace(IMG_PATH_RE, p => imgUrl(p));
  const fromEditor = html => {
    const back = {}; Object.keys(pend).forEach(p => { back[pend[p].url] = p; }); Object.keys(recent).forEach(p => { back[recent[p]] = p; });
    const h = C.sanitizeRich(String(html || "").replace(/blob:[^"'\s>]+/g, u => back[u] || u));
    return C.isEmptyRich(h) ? "" : h;
  };
  async function addImage(file, dir, owner, o) {
    const p = await SavaGH.image(file, o);
    const path = "assets/img/" + dir + "/" + (owner || "img").replace(/[^a-z0-9-]/g, "").slice(0, 30) + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5) + "." + p.ext;
    pend[path] = p;
    return path;
  }
  let quillP = null;
  const loadQuill = () => quillP || (quillP = new Promise((ok, no) => {
    const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "assets/vendor/quill/quill.snow.css"; document.head.append(l);
    const s = document.createElement("script"); s.src = "assets/vendor/quill/quill.js";
    s.onload = () => {
      // стандартний Quill пропускає лише http/https/data — дозволяємо локальні blob: (ще не збережені) і шляхи сайту assets/img/…
      const Img = window.Quill.import("formats/image");
      class SavaImage extends Img { static sanitize(url) { return /^blob:/.test(url) || /^assets\/img\//.test(url) ? url : super.sanitize(url); } }
      window.Quill.register(SavaImage, true);
      ok(window.Quill);
    }; s.onerror = () => { quillP = null; no(new Error("Не вдалося завантажити редактор тексту. Перевірте інтернет і оновіть сторінку.")); };
    document.head.append(s);
  }));
  /* Візуальний редактор: заголовки, жирний, списки, цитата, посилання, картинки (стискаються й зберігаються в репозиторій) */
  function richEditor(value, onChange, o) {
    const wrap = el("div", "a-rich"); wrap.append(el("div", "a-rich-load", "Завантажуємо редактор…"));
    loadQuill().then(Quill => {
      wrap.textContent = "";
      const host = el("div"); wrap.append(host);
      const pickImage = () => {
        const f = el("input"); f.type = "file"; f.accept = "image/jpeg,image/png,image/webp,image/*";
        f.addEventListener("change", async () => {
          const file = f.files && f.files[0]; if (!file) return;
          toast("Обробляємо зображення…", false, 0);
          try {
            const path = await addImage(file, o.dir, o.owner, { max: 1600 });
            const r = q.getSelection(true) || { index: q.getLength() };
            q.insertEmbed(r.index, "image", pend[path].url, "user"); q.setSelection(r.index + 1, 0, "silent");
            toast("Зображення додано (" + Math.round(pend[path].size / 1024) + " КБ). Не забудьте натиснути «Зберегти».");
          } catch (e) { toast(e.message, true); }
        });
        f.click();
      };
      const q = new Quill(host, {
        theme: "snow", placeholder: o.ph || "Почніть писати текст…",
        formats: ["header", "bold", "italic", "underline", "link", "list", "blockquote", "image"],
        modules: { toolbar: { container: [[{ header: [2, 3, false] }], ["bold", "italic", "underline"], [{ list: "ordered" }, { list: "bullet" }], ["blockquote", "link", "image"], ["clean"]], handlers: { image: pickImage } } }
      });
      const Delta = Quill.import("delta");
      // вставлені з інших сайтів / Word картинки не зберігаються в репозиторій — прибираємо їх одразу, щоб не було «зламаних» фото
      q.clipboard.addMatcher("IMG", (node, delta) => (/^(blob:|assets\/img\/(news|services|doctors)\/)/.test(node.getAttribute("src") || "") ? delta : new Delta()));
      q.root.setAttribute("aria-label", o.label || "Текст");
      q.setContents(q.clipboard.convert({ html: toEditor(value) }), "silent");
      const tips = { "ql-header": "Заголовок розділу", "ql-bold": "Жирний", "ql-italic": "Курсив", "ql-underline": "Підкреслений", "ql-list": "Список", "ql-blockquote": "Виділений блок (цитата, важливо)", "ql-link": "Посилання", "ql-image": "Вставити фото", "ql-clean": "Прибрати форматування" };
      wrap.querySelectorAll(".ql-toolbar button, .ql-toolbar .ql-picker").forEach(b => { const k = Object.keys(tips).find(c => b.classList.contains(c)); if (k) { b.title = tips[k]; if (b.tagName === "BUTTON" && !b.getAttribute("aria-label")) b.setAttribute("aria-label", tips[k]); } });
      let tm; q.on("text-change", () => { clearTimeout(tm); tm = setTimeout(() => { onChange(fromEditor(q.getSemanticHTML())); }, 150); });
    }).catch(e => { wrap.textContent = ""; wrap.append(el("p", "a-warn", e.message)); });
    return wrap;
  }
  /* Кнопка завантаження одного зображення (обкладинка новини, фото послуги) */
  function imagePicker(cur, opts, onSet) {
    const box = el("div", "a-photo");
    const prev = el("div", "a-photo-prev " + (opts.cls || "")); const u = imgUrl(cur);
    if (u) { const im = el("img"); im.src = u; im.alt = ""; prev.append(im); } else prev.textContent = "Немає зображення";
    const file = el("input"); file.type = "file"; file.accept = "image/jpeg,image/png,image/webp,image/*"; file.id = id("im"); file.className = "sr-only";
    const fl = el("label", "a-btn", u ? "Замінити" : "Завантажити"); fl.htmlFor = file.id;
    file.addEventListener("change", async () => {
      const fx = file.files && file.files[0]; if (!fx) return;
      fl.textContent = "Обробляємо…";
      try { const path = await addImage(fx, opts.dir, opts.owner, { crop: true, w: opts.w, h: opts.h }); onSet(path); toast("Зображення додано. Не забудьте натиснути «Зберегти»."); }
      catch (e) { toast(e.message, true); fl.textContent = u ? "Замінити" : "Завантажити"; }
    });
    const row = el("div", "a-row"); row.append(file, fl);
    if (u) row.append(btn("Прибрати", "a-danger", () => onSet("")));
    const r = el("div"); r.append(row, el("small", "adm-hint", opts.hint));
    box.append(prev, r);
    return box;
  }
  /* Адреса сторінки (slug): зберігається, щоб посилання не ламались після зміни заголовка */
  function slugField(item, prefix, titleOf) {
    const cur = () => item.slug || C.slugify(titleOf()) || item.id;
    const url = el("p", "a-url"); const show = () => { url.textContent = location.host + "/" + prefix + cur() + ".html"; };
    const i = inp(item.slug || "", v => { item.slug = C.slugify(v); show(); touch(); }, { max: 80, ph: C.slugify(titleOf()) || "" }); i.spellcheck = false;
    i.addEventListener("blur", () => { i.value = item.slug || ""; });
    const d = el("details", "a-tr"); d.append(el("summary", null, "Адреса сторінки"), url, fld("Частина адреси латиницею", i, "Порожньо — створиться із заголовка під час першого збереження. Після публікації краще не змінювати: старі посилання перестануть працювати."));
    // адреса й підказка оновлюються, коли змінюється заголовок/ім'я (до цього показувалась застаріла адреса)
    const refresh = () => { show(); i.placeholder = C.slugify(titleOf()) || ""; };
    setTimeout(() => { const f = d.parentElement; if (f) f.addEventListener("input", e => { if (e.target !== i) refresh(); }); });
    d.addEventListener("toggle", refresh);
    show(); return d;
  }

  /* ---------- Новини ---------- */
  let openNews = null;
  const isPh = s => /^\s*\[/.test(String(s || ""));
  function tabNews() {
    const add = btn("+ Додати новину", "a-primary", () => {
      const n = { id: C.uid("n-"), slug: "", title: "", date: C.todayISO(), cat: (W.newsCats[0] || {}).id || "", excerpt: "", cover: "", body: "", draft: false, i18n: {} };
      W.news.unshift(n); openNews = n.id; show("news"); touch();
      const f = panel.querySelector("#" + n.id + " input"); if (f) f.focus();
    });
    panel.append(head("Новини", "Новини показуються на сторінці «Новини» (найновіші — першими) і три останні — на головній. «Чернетка» — новина збережена, але на сайті її не видно.", add));
    // рубрики
    const cats = el("details", "a-tr"); cats.append(el("summary", null, "Рубрики новин (" + W.newsCats.length + ")"));
    W.newsCats.forEach((c, i) => {
      const r = el("div", "a-row");
      const n = inp(c.name, v => { c.name = v; touch(); }, { max: 80 }); n.setAttribute("aria-label", "Назва рубрики");
      const used = W.news.filter(x => x.cat === c.id).length;
      r.append(n, btn("Видалити", "a-danger", () => { if (W.newsCats.length < 2) { toast("Потрібна хоча б одна рубрика.", true); return; } if (!confirm("Видалити рубрику «" + c.name + "»?" + (used ? " " + used + " новин залишаться без рубрики." : ""))) return; W.news.forEach(x => { if (x.cat === c.id) x.cat = ""; }); W.newsCats.splice(i, 1); show("news"); touch(); }));
      cats.append(r);
    });
    cats.append(btn("+ Додати рубрику", "", () => { W.newsCats.push({ id: C.uid("c-"), page: null, name: "Нова рубрика", i18n: {} }); show("news"); touch(); panel.querySelector(".a-tr").open = true; }));
    panel.append(cats);
    const list = el("ol", "a-list");
    const sorted = W.news.slice().sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    sorted.forEach(n => list.append(newsItem(n)));
    if (!W.news.length) list.append(el("li", "a-empty", "Новин поки немає. Натисніть «Додати новину»."));
    panel.append(list);
  }
  function newsItem(n) {
    const li = el("li", "a-item"); li.id = n.id;
    const sum = el("div", "a-sum");
    const th = el("div", "a-thumb"); const u = imgUrl(n.cover); if (u) { const im = el("img"); im.src = u; im.alt = ""; th.append(im); } else th.textContent = "📰";
    const meta = el("div", "a-meta"); const nm = el("b", null, n.title || "Без заголовка");
    const sub = el("span", null, [C.fmtDate(n.date, "uk"), (W.newsCats.find(c => c.id === n.cat) || {}).name].filter(Boolean).join(" · "));
    meta.append(nm, sub, el("span", "a-news-st" + (n.draft ? " draft" : " a-tag"), n.draft ? "Чернетка" : "На сайті"));
    const acts = el("div", "a-acts");
    acts.append(
      btn("Переглянути", "", () => previewNews(n)),
      btn(openNews === n.id ? "Згорнути" : "Змінити", "", () => { openNews = openNews === n.id ? null : n.id; show("news"); }),
      btn("Видалити", "a-danger", () => { if (!confirm("Видалити новину «" + (n.title || "без заголовка") + "»? Її сторінка зникне з сайту.")) return; W.news.splice(W.news.indexOf(n), 1); show("news"); touch(); })
    );
    sum.append(th, meta, acts); li.append(sum);
    if (openNews !== n.id) return li;
    const f = el("div", "a-form");
    const upd = () => { nm.textContent = n.title || "Без заголовка"; sub.textContent = [C.fmtDate(n.date, "uk"), (W.newsCats.find(c => c.id === n.cat) || {}).name].filter(Boolean).join(" · "); touch(); };
    const date = inp(n.date, v => { n.date = /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : n.date; upd(); }, { type: "date" });
    const cat = el("select"); W.newsCats.forEach(c => { const o = el("option", null, c.name); o.value = c.id; o.selected = c.id === n.cat; cat.append(o); }); const none = el("option", null, "Без рубрики"); none.value = ""; none.selected = !n.cat; cat.append(none);
    cat.addEventListener("change", () => { n.cat = cat.value; upd(); });
    const g = el("div", "a-grid2"); g.append(fld("Дата", date), fld("Рубрика", cat));
    const ex = inp(n.excerpt, v => { n.excerpt = v; touch(); cnt.textContent = v.length + " / 160"; cnt.classList.toggle("over", v.length > 160); }, { multi: true, rows: 3, max: 400 });
    const cnt = el("small", "a-count", (n.excerpt || "").length + " / 160");
    const exf = fld("Короткий опис", ex, "1–2 речення. Показується в картці новини та в результатах Google. Порожньо — візьметься початок тексту."); exf.append(cnt);
    const draft = el("input"); draft.type = "checkbox"; draft.checked = n.draft; draft.id = id("dr");
    draft.addEventListener("change", () => { n.draft = draft.checked; show("news"); touch(); });
    const dl = el("label", "consent"); dl.htmlFor = draft.id; dl.append(draft, el("span", null, "Чернетка — зберегти, але поки не показувати на сайті"));
    f.append(
      fld("Заголовок *", inp(n.title, v => { n.title = v; upd(); }, { max: 200, ph: "Наприклад: Клініка працює у святкові дні" })),
      g, exf,
      el("b", "a-sub", "Обкладинка"),
      imagePicker(n.cover, { dir: "news", owner: n.id, w: 1600, h: 1000, cls: "a-cover", hint: "Горизонтальне фото. Обріжеться до формату 16:10 і стиснеться автоматично. Без обкладинки буде фірмова заставка." }, p => { n.cover = p; show("news"); touch(); }),
      el("b", "a-sub", "Текст новини"),
      richEditor(n.body, v => { n.body = v; touch(); }, { dir: "news", owner: n.id, label: "Текст новини" }),
      el("small", "adm-hint", "Кнопка з картинкою на панелі вставляє фото в місце курсора. «H2/H3» — підзаголовки, лапки — виділений блок."),
      dl, slugField(n, "novyny-", () => n.title)
    );
    // переклад
    const trd = el("details", "a-tr"); trd.append(el("summary", null, "Переклад англійською"));
    trd.addEventListener("toggle", () => {
      if (!trd.open || trd.dataset.ready) return; trd.dataset.ready = "1";
      const T = (k, v) => { n.i18n = n.i18n || {}; n.i18n.en = n.i18n.en || {}; if (v && String(v).trim()) n.i18n.en[k] = v; else { delete n.i18n.en[k]; if (!Object.keys(n.i18n.en).length) delete n.i18n.en; } touch(); };
      const en = (n.i18n && n.i18n.en) || {};
      trd.append(fld("Title", inp(en.title || "", v => T("title", v), { max: 200 })), fld("Short description", inp(en.excerpt || "", v => T("excerpt", v), { multi: true, rows: 2, max: 400 })),
        el("b", "a-sub", "Text"), richEditor(en.body || "", v => T("body", v), { dir: "news", owner: n.id, label: "Text (English)" }), el("small", "adm-hint", "Порожньо — на англійській версії буде показано український текст."));
    });
    if (C.LANGS.length > 1) f.append(trd);
    li.append(f); li.classList.add("open");
    return li;
  }
  /* Попередній перегляд новини так, як вона виглядатиме на сайті */
  function previewNews(n) {
    if (!n.title.trim()) { toast("Спочатку вкажіть заголовок.", true); return; }
    const dlg = el("dialog", "a-prev"); dlg.setAttribute("aria-label", "Попередній перегляд");
    const bar = el("div", "a-prev-bar"); bar.append(el("span", null, "Попередній перегляд" + (n.draft ? " (чернетка)" : "")), btn("Закрити", "", () => dlg.close()));
    const body = el("div", "a-prev-body");
    const copy = Object.assign({}, W, { news: W.news.map(x => (x === n ? Object.assign({}, x, { draft: false }) : x)) });
    const data = { clinic: C.clinicFrom(W.values, "uk"), categories: W.categories, services: W.services, doctors: W.doctors, news: copy.news, newsCats: W.newsCats, links: C.linksOf(copy) };
    const ctx = { lang: "uk", page: "preview", root: "", item: n, kind: "news" };
    body.innerHTML = '<section class="banner"><div class="wrap">' + C.renderBlock("gen-banner", {}, ctx, data) + "</div></section>" + C.renderBlock("news-article", {}, ctx, data);
    body.querySelectorAll("img").forEach(im => { const m = /assets\/img\/[^"?#]+$/.exec(im.getAttribute("src") || ""); if (m) im.src = imgUrl(m[0]); });
    body.querySelectorAll("a").forEach(a => a.addEventListener("click", e => e.preventDefault()));
    dlg.append(bar, body); document.body.append(dlg);
    dlg.addEventListener("close", () => dlg.remove());
    dlg.showModal();
  }

  /* ---------- Лікарі ---------- */
  let openDoc = null;
  function tabDoctors() {
    const add = btn("+ Додати лікаря", "a-primary", () => { const d = { id: C.uid("d-"), slug: "", name: "Нове ім'я лікаря", role: "", spec: "", qual: "", since: null, exp: null, bio: "", edu: "", photo: "", home: false, services: [], prices: {}, i18n: {} }; W.doctors.push(d); openDoc = d.id; show("doctors"); touch(); const f = panel.querySelector("#" + d.id + " input"); if (f) { f.focus(); f.select(); } });
    panel.append(head("Лікарі", "Порядок тут — це порядок на сайті. «На головній» — лікарі, яких видно на головній сторінці (до 4).", add));
    const list = el("ol", "a-list");
    W.doctors.forEach((d, i) => list.append(doctorItem(d, i)));
    if (!W.doctors.length) list.append(el("li", "a-empty", "Лікарів поки немає. Натисніть «Додати лікаря»."));
    panel.append(list);
  }
  const recent = {};   // щойно збережені фото: поки сайт не оновився, показуємо локальну копію
  const photoUrl = d => (photos[d.id] ? photos[d.id].url : d.photo ? (recent[d.photo] || d.photo) : "");
  function doctorItem(d, i) {
    const li = el("li", "a-item"); li.id = d.id;
    const sum = el("div", "a-sum");
    const th = el("div", "a-thumb"); const u = photoUrl(d); if (u) { const im = el("img"); im.src = u; im.alt = ""; th.append(im); } else th.textContent = C.initials(d.name);
    const meta = el("div", "a-meta"); const nm = el("b", null, d.name); const expT = () => (d.since ? C.t("uk", "since")(d.since) : d.exp != null ? C.t("uk", "expLabel")(d.exp) : "");
    const rl = el("span", null, [d.role, expT()].filter(Boolean).join(" · ") || "Без спеціальності");
    meta.append(nm, rl); if (d.home) meta.append(el("span", "a-tag", "На головній"));
    const acts = el("div", "a-acts");
    acts.append(
      btn("↑", "a-icon", () => { if (move(W.doctors, i, -1)) { show("doctors"); touch(); } }, "Вище"),
      btn("↓", "a-icon", () => { if (move(W.doctors, i, 1)) { show("doctors"); touch(); } }, "Нижче"),
      btn(openDoc === d.id ? "Згорнути" : "Змінити", "", () => { openDoc = openDoc === d.id ? null : d.id; show("doctors"); }),
      btn("Видалити", "a-danger", () => { if (!confirm("Видалити лікаря «" + d.name + "» з сайту?")) return; if (d.photo) removed.add(d.photo); if (photos[d.id]) { URL.revokeObjectURL(photos[d.id].url); delete photos[d.id]; } W.doctors.splice(i, 1); show("doctors"); touch(); })
    );
    sum.append(th, meta, acts); li.append(sum);
    if (openDoc !== d.id) return li;
    const f = el("div", "a-form");
    const upd = () => { nm.textContent = d.name; rl.textContent = [d.role, expT()].filter(Boolean).join(" · ") || "Без спеціальності"; if (!th.querySelector("img")) th.textContent = C.initials(d.name); touch(); };
    f.append(
      fld("Прізвище, ім'я, по батькові *", inp(d.name, v => { d.name = v; upd(); }, { max: 120 })),
      fld("Спеціальність", inp(d.role, v => { d.role = v; upd(); }, { max: 80, ph: "наприклад, Лікар-невролог" })),
      (() => { const g = el("div", "a-grid2");
        const specs = Array.from(new Set(W.doctors.map(x => x.spec).concat(W.categories.map(c => c.name)).filter(Boolean))); const dl = el("datalist"); dl.id = id("sp"); specs.forEach(v => { const o = el("option"); o.value = v; dl.append(o); });
        const sp = inp(d.spec, v => { d.spec = v; touch(); }, { max: 60, ph: "наприклад, Неврологія" }); sp.setAttribute("list", dl.id);
        const yr = new Date().getFullYear();
        g.append(
          fld("Галузь (для фільтра на сторінці «Лікарі»)", sp, "Лікарі з однаковою галуззю потрапляють в одну кнопку фільтра. Якщо галузь збігається з назвою напряму послуг — лікаря видно на сторінці цього напряму. Порожньо — береться спеціальність."),
          fld("Кваліфікація", inp(d.qual, v => { d.qual = v; touch(); }, { max: 160, ph: "наприклад, Лікар вищої категорії" })),
          fld("Практикує з (рік)", inp(d.since == null ? "" : String(d.since), v => { const n = v.trim() === "" ? null : Math.round(Number(v)); d.since = n !== null && isFinite(n) && n >= 1950 && n <= yr ? n : null; upd(); }, { type: "number", min: 1950, maxN: yr, ph: "наприклад, 2005" }), "На сайті: «Практикує з 2005 року» — не застаріває з роками."),
          fld("Стаж, років (якщо рік не вказано)", inp(d.exp == null ? "" : String(d.exp), (v, x) => { const n = v.trim() === "" ? null : Math.max(0, Math.min(80, Math.round(Number(v)))); d.exp = isFinite(n) ? n : null; upd(); }, { type: "number", min: 0, maxN: 80, ph: "порожньо — не показувати" }))
        );
        g.append(dl); return g; })(),
      fld("Коротко про лікаря", inp(d.bio, v => { d.bio = v; touch(); }, { multi: true, rows: 3, max: 1500 })),
      fld("Освіта та досвід", inp(d.edu, v => { d.edu = v; touch(); }, { multi: true, rows: 4, max: 2000 }), "Кожен рядок — окремий пункт списку")
    );
    const home = el("input"); home.type = "checkbox"; home.checked = d.home; home.id = id("hm");
    home.addEventListener("change", () => { if (home.checked && W.doctors.filter(x => x.home && x !== d).length >= 4) { home.checked = false; toast("На головній показується до 4 лікарів. Спершу зніміть позначку в іншого.", true); return; } d.home = home.checked; upd(); show("doctors"); });
    const hl = el("label", "consent"); hl.htmlFor = home.id; hl.append(home, el("span", null, "Показувати на головній сторінці"));
    f.append(hl);
    // фото
    const ph = el("div", "a-photo");
    const prev = el("div", "a-photo-prev"); const pu = photoUrl(d); if (pu) { const im = el("img"); im.src = pu; im.alt = "Фото: " + d.name; prev.append(im); } else prev.textContent = "Фото немає";
    const file = el("input"); file.type = "file"; file.accept = "image/jpeg,image/png,image/webp,image/heic,image/*"; file.id = id("ph"); file.className = "sr-only";
    const fl = el("label", "a-btn", pu ? "Замінити фото" : "Завантажити фото"); fl.htmlFor = file.id;
    const info = el("small", "adm-hint", "JPG, PNG або WebP. Фото обріжеться до формату 5:4 і стиснеться автоматично.");
    file.addEventListener("change", async () => {
      const fx = file.files && file.files[0]; if (!fx) return;
      fl.textContent = "Обробляємо…";
      try {
        const p = await SavaGH.photo(fx);
        if (photos[d.id]) URL.revokeObjectURL(photos[d.id].url);
        photos[d.id] = p; show("doctors"); touch(); toast("Фото додано (" + Math.round(p.size / 1024) + " КБ). Не забудьте натиснути «Зберегти».");
      } catch (e) { toast(e.message, true); fl.textContent = pu ? "Замінити фото" : "Завантажити фото"; }
    });
    const acts2 = el("div", "a-row"); acts2.append(file, fl);
    if (pu) acts2.append(btn("Прибрати фото", "a-danger", () => { if (photos[d.id]) { URL.revokeObjectURL(photos[d.id].url); delete photos[d.id]; } else if (d.photo) { removed.add(d.photo); d.photo = ""; } show("doctors"); touch(); }));
    const pr = el("div"); pr.append(acts2, info);
    ph.append(prev, pr);
    // послуги лікаря (показуються в профілі з цінами; на сторінці послуги — «Лікарі, які надають послугу»)
    const chk = el("div", "a-checks");
    W.categories.forEach(c => {
      const list = W.services.filter(x => x.cat === c.id); if (!list.length) return;
      chk.append(el("b", null, c.name));
      list.forEach(sv => { const cb = el("input"); cb.type = "checkbox"; cb.id = id("ds"); cb.checked = d.services.indexOf(sv.id) >= 0;
        d.prices = d.prices || {};
        // власна ціна лікаря; порожнє поле — ціна з прайсу
        const own = d.prices[sv.id];
        const pi = inp(own == null ? "" : String(own), v => { const n = v.trim() === "" ? null : Math.round(Number(v)); if (n === null || !isFinite(n) || n < 0) delete d.prices[sv.id]; else d.prices[sv.id] = n; pw.classList.toggle("is-own", sv.id in d.prices); touch(); }, { type: "number", min: 0, maxN: 1000000, ph: sv.price == null ? "Уточнюйте" : String(sv.price) });
        pi.setAttribute("aria-label", "Ціна лікаря за «" + sv.name + "», грн. Порожньо — як у прайсі" + (sv.price == null ? "" : " (" + sv.price + " ₴)"));
        pi.title = "Порожньо — ціна з прайсу" + (sv.price == null ? " («Уточнюйте»)" : ": " + sv.price + " ₴");
        const pw = el("span", "a-dprice" + (own != null ? " is-own" : "")); pw.append(pi, el("span", null, "₴")); pw.hidden = !cb.checked;
        cb.addEventListener("change", () => { d.services = d.services.filter(x => x !== sv.id); if (cb.checked) d.services.push(sv.id); else { delete d.prices[sv.id]; pi.value = ""; pw.classList.remove("is-own"); } pw.hidden = !cb.checked; touch(); });
        const lb = el("label"); lb.htmlFor = cb.id; lb.append(cb, el("span", null, sv.name));
        const row = el("div", "a-dsv"); row.append(lb, pw); chk.append(row); });
    });
    f.append(el("b", "a-sub", "Фото"), ph, el("b", "a-sub", "Послуги лікаря"), el("small", "adm-hint", "Відмічені послуги з цінами з'являться на сторінці лікаря. Праворуч можна вказати ціну саме цього лікаря; якщо поле порожнє (сіра цифра), береться ціна з вкладки «Послуги й ціни»."), chk,
      slugField(d, "likar-", () => isPh(d.name) ? "" : d.name),
      trBox(d, ["name", "role", "spec", "qual", "bio", "edu"], ["ПІБ", "Спеціальність", "Галузь", "Кваліфікація", "Коротко про лікаря", "Освіта та досвід"], { bio: { multi: true }, edu: { multi: true, rows: 4 } }));
    li.append(f); li.classList.add("open");
    return li;
  }

  /* ---------- Послуги й ціни ---------- */
  const openTr = new Set(), openPage = new Set();
  /* Окрема сторінка послуги: з'являється, коли заповнено опис або підготовку */
  function servicePage(s) {
    const b = el("div", "a-svc-page");
    b.append(el("p", "adm-hint", "Заповніть опис або підготовку — і в послуги з'явиться окрема сторінка (як «Підготовка до процедур»), а в каталозі й прайсі назва стане посиланням."),
      fld("Тривалість", inp(s.dur, v => { s.dur = v; touch(); }, { max: 60, ph: "наприклад, 30–40 хвилин" })),
      el("b", "a-sub", "Фото послуги"),
      imagePicker(s.img, { dir: "services", owner: s.id, w: 1200, h: 750, hint: "Обріжеться до 16:10. Без фото — фірмова ілюстрація напряму." }, p => { s.img = p; show("services"); touch(); }),
      el("b", "a-sub", "Про послугу"),
      richEditor(s.desc, v => { s.desc = v; touch(); }, { dir: "services", owner: s.id, label: "Опис послуги", ph: "Що це за процедура, кому показана, як проходить…" }),
      el("b", "a-sub", "Як підготуватися"),
      richEditor(s.prep, v => { s.prep = v; touch(); }, { dir: "services", owner: s.id, label: "Підготовка", ph: "Чи потрібно приходити натщесерце, що взяти з собою…" }),
      slugField(s, "posluha-", () => s.name));
    const trd = el("details", "a-tr"); trd.append(el("summary", null, "Опис і підготовка англійською"));
    trd.addEventListener("toggle", () => {
      if (!trd.open || trd.dataset.ready) return; trd.dataset.ready = "1";
      const T = (k, v) => { s.i18n = s.i18n || {}; s.i18n.en = s.i18n.en || {}; if (v && String(v).trim()) s.i18n.en[k] = v; else { delete s.i18n.en[k]; if (!Object.keys(s.i18n.en).length) delete s.i18n.en; } touch(); };
      const en = (s.i18n && s.i18n.en) || {};
      trd.append(el("b", "a-sub", "About"), richEditor(en.desc || "", v => T("desc", v), { dir: "services", owner: s.id, label: "About (English)" }), el("b", "a-sub", "Preparation"), richEditor(en.prep || "", v => T("prep", v), { dir: "services", owner: s.id, label: "Preparation (English)" }));
    });
    if (C.LANGS.length > 1) b.append(trd);
    return b;
  }
  function tabServices() {
    const addCat = btn("+ Додати розділ", "", () => { const c = { id: C.uid("c-"), page: null, name: "Новий розділ", i18n: {} }; W.categories.push(c); show("services"); touch(); const x = panel.querySelector('[data-cat="' + c.id + '"] input'); if (x) { x.focus(); x.select(); } });
    panel.append(head("Послуги й ціни", "Послуги з розділу показуються на сторінці напряму та на сторінці «Ціни». Ціна порожня — на сайті «Уточнюйте».", addCat));
    W.categories.forEach((c, ci) => {
      const sec = el("section", "a-cat"); sec.dataset.cat = c.id;
      const hd = el("div", "a-cat-h");
      const name = inp(c.name, v => { c.name = v; touch(); }, { max: 80 }); name.setAttribute("aria-label", "Назва розділу");
      const acts = el("div", "a-acts");
      acts.append(btn("↑", "a-icon", () => { if (move(W.categories, ci, -1)) { show("services"); touch(); } }, "Розділ вище"), btn("↓", "a-icon", () => { if (move(W.categories, ci, 1)) { show("services"); touch(); } }, "Розділ нижче"));
      if (!c.page) acts.append(btn("Видалити розділ", "a-danger", () => { const n = W.services.filter(s => s.cat === c.id).length; if (!confirm("Видалити розділ «" + c.name + "»" + (n ? " разом з " + n + " послугами" : "") + "?")) return; W.services = W.services.filter(s => s.cat !== c.id); W.categories.splice(ci, 1); show("services"); touch(); }));
      hd.append(name, acts);
      sec.append(hd, el("small", "adm-hint", c.page ? "Сторінка напряму: " + c.page : W.services.some(s => s.cat === c.id) ? "Новий напрям: після збереження з'явиться в меню «Послуги», на головній, у каталозі послуг, на сторінці «Ціни» і отримає власну сторінку." : "Додайте хоча б одну послугу — тоді напрям з'явиться на сайті (меню, головна, каталог, ціни)."));
      sec.append(trBox(c, ["name"], ["Назва розділу"]));
      const rows = el("div", "a-rows");
      const list = W.services.filter(s => s.cat === c.id);
      list.forEach((s, k) => rows.append(serviceRow(s, c, k, list)));
      if (!list.length) rows.append(el("p", "a-empty", "У розділі ще немає послуг."));
      sec.append(rows, btn("+ Додати послугу", "", () => { const s = { id: C.uid("s-"), cat: c.id, name: "Нова послуга", note: "", price: null, priceFrom: false, slug: "", img: "", dur: "", desc: "", prep: "", i18n: {} }; const last = list[list.length - 1]; const at = last ? W.services.indexOf(last) + 1 : W.services.length; W.services.splice(at, 0, s); show("services"); touch(); const x = panel.querySelector('[data-sid="' + s.id + '"] input'); if (x) { x.focus(); x.select(); } }));
      panel.append(sec);
    });
  }
  function serviceRow(s, c, k, list) {
    const r = el("div", "a-srow"); r.dataset.sid = s.id;
    const name = inp(s.name, v => { s.name = v; touch(); }, { max: 160 }); name.setAttribute("aria-label", "Назва послуги");
    const note = inp(s.note, v => { s.note = v; touch(); }, { max: 200, ph: "Пояснення (необов'язково)" }); note.setAttribute("aria-label", "Пояснення");
    const price = inp(s.price == null ? "" : String(s.price), v => { const n = v.trim() === "" ? null : Math.round(Number(v)); s.price = n === null || !isFinite(n) || n < 0 ? null : n; touch(); }, { type: "number", min: 0, maxN: 1000000, ph: "Уточнюйте" }); price.setAttribute("aria-label", "Ціна, грн");
    const from = el("input"); from.type = "checkbox"; from.checked = !!s.priceFrom; from.id = id("fr"); from.addEventListener("change", () => { s.priceFrom = from.checked; touch(); });
    const fl = el("label", "a-from"); fl.htmlFor = from.id; fl.append(from, el("span", null, "від"));
    const pw = el("div", "a-price"); pw.append(price, el("span", null, "₴"), fl);
    const i = W.services.indexOf(s);
    const acts = el("div", "a-acts");
    const swap = d => { const o = list[k + d]; if (!o) return; const a = W.services.indexOf(s), b = W.services.indexOf(o); W.services[a] = o; W.services[b] = s; show("services"); touch(); };
    acts.append(btn("↑", "a-icon", () => swap(-1), "Вище"), btn("↓", "a-icon", () => swap(1), "Нижче"),
      btn(C.hasServicePage(s) ? "Сторінка ✓" : "Сторінка", openPage.has(s.id) ? "is-on" : "", () => { if (openPage.has(s.id)) openPage.delete(s.id); else openPage.add(s.id); show("services"); }, "Опис, підготовка, фото — окрема сторінка послуги"),
      C.LANGS.length > 1 ? btn("Переклади", openTr.has(s.id) ? "is-on" : "", () => { if (openTr.has(s.id)) openTr.delete(s.id); else openTr.add(s.id); show("services"); }) : "",
      btn("✕", "a-icon a-danger", () => { if (!confirm("Видалити послугу «" + s.name + "»?")) return; W.services.splice(i, 1); show("services"); touch(); }, "Видалити послугу"));
    const main = el("div", "a-sfields"); main.append(name, note);
    r.append(main, pw, acts);
    if (openTr.has(s.id)) { const t = trBox(s, ["name", "note", "dur"], ["Назва", "Пояснення", "Тривалість"]); t.open = true; r.append(t); }
    if (openPage.has(s.id)) r.append(servicePage(s));
    return r;
  }

  /* ---------- Контакти ---------- */
  function tabContacts() {
    panel.append(head("Контакти й графік", "Показуються в шапці, підвалі, на головній, у «Контактах» і на сторінках напрямів. Порожнє поле — значення за замовчуванням; порожнє посилання ховає кнопку."));
    const form = el("div", "a-grid");
    C.FIELDS.forEach(f => {
      const multi = f.type === "multiline" || f.type === "hours";
      const cur = Object.prototype.hasOwnProperty.call(W.values, f.key) ? W.values[f.key] : C.fieldDef(f, "uk");
      const i = inp(cur, v => setVal(f.key, f, v), { multi, rows: f.type === "hours" ? 4 : 3, max: f.max, type: f.type === "email" ? "email" : f.type === "phone" ? "tel" : f.type === "url" ? "url" : "text" });
      const err = el("small", "a-ferr"); err.setAttribute("aria-live", "polite");
      i.addEventListener("blur", () => { const r = C.validateField(f, i.value); err.textContent = r.error || ""; i.setAttribute("aria-invalid", String(!!r.error)); });
      const box = fld(f.label, i, f.type === "hours" ? "Кожен рядок: День | години" : f.key === "clinic.maps" ? "Google Maps → Поділитися → Копіювати посилання" : null); box.append(err);
      if (f.tr && C.LANGS.length > 1) {
        const t = el("details", "a-tr"); t.append(el("summary", null, "Переклад англійською"));
        C.LANGS.filter(l => l !== "uk").forEach(l => { const k = f.key + "@" + l; t.append(fld(LNAME[l], inp(W.values[k] || "", v => setVal(k, f, v, true), { multi, rows: f.type === "hours" ? 4 : 2, max: f.max, ph: C.fieldDef(f, l) }))); });
        box.append(t);
      }
      form.append(box);
    });
    panel.append(form);
  }
  function setVal(k, f, v, isTr) {
    const x = String(v).replace(/\r\n?/g, "\n");
    if (isTr) { if (x.trim()) W.values[k] = x.trim(); else delete W.values[k]; }
    else if (x.trim() === "" && f.type === "url") W.values[k] = "";
    else if (x.trim() === "" || x.trim() === C.fieldDef(f, "uk")) delete W.values[k];
    else W.values[k] = x.trim();
    touch();
  }

  /* ---------- SEO ---------- */
  function tabSeo() {
    let lang = "uk";
    panel.append(head("SEO: заголовки й описи для Google", "Заголовок (до ~60 символів) і опис (до ~160) показуються в результатах пошуку. Порожньо — залишиться поточний текст сторінки."));
    const seg = el("div", "a-seg"); seg.setAttribute("role", "radiogroup"); seg.setAttribute("aria-label", "Мова");
    const list = el("div", "a-seo");
    const cache = {};
    const draw = () => {
      list.textContent = "";
      PAGES.forEach(([p, n]) => {
        const key = C.pageKey(lang, p), cur = W.seo[key] || {};
        const card = el("div", "a-seo-c");
        const prevT = el("span", "g-t"), prevU = el("span", "g-u", location.host + "/" + (lang === "uk" ? "" : lang + "/") + (p === "index.html" ? "" : p)), prevD = el("span", "g-d");
        const ti = inp(cur.title || "", v => { setSeo(key, "title", v); upd(); }, { max: 120 }), de = inp(cur.description || "", v => { setSeo(key, "description", v); upd(); }, { multi: true, rows: 2, max: 300 });
        const ct = el("small", "a-count"), cd = el("small", "a-count");
        const upd = () => {
          const base = cache[key] || {}; const T = ti.value.trim() || base.title || "", D = de.value.trim() || base.description || "";
          prevT.textContent = T; prevD.textContent = D; ti.placeholder = base.title || ""; de.placeholder = base.description || "";
          ct.textContent = T.length + " / 60"; ct.classList.toggle("over", T.length > 60); cd.textContent = D.length + " / 160"; cd.classList.toggle("over", D.length > 160);
        };
        const g = el("div", "g-prev"); g.append(prevU, prevT, prevD);
        const tf = fld("Заголовок", ti); tf.append(ct); const df = fld("Опис", de); df.append(cd);
        card.append(el("h4", null, n), g, tf, df); list.append(card); upd();
        if (!cache[key]) fetch((lang === "uk" ? "" : lang + "/") + p, { credentials: "omit" }).then(r => (r.ok ? r.text() : "")).then(h => {
          const d = new DOMParser().parseFromString(h, "text/html"); const m = d.querySelector('meta[name="description"]');
          cache[key] = { title: d.title || "", description: m ? m.getAttribute("content") || "" : "" };
          if (W.seo[key] && W.seo[key].title === cache[key].title) cache[key].title = ""; upd();
        }).catch(() => {});
      });
    };
    C.LANGS.forEach(l => { const b = el("button", "a-seg-b", LNAME[l]); b.type = "button"; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", String(l === lang)); b.addEventListener("click", () => { lang = l; seg.querySelectorAll("button").forEach(x => x.setAttribute("aria-checked", String(x === b))); draw(); }); seg.append(b); }); if (C.LANGS.length < 2) seg.hidden = true;
    panel.append(seg, list); draw();
  }
  function setSeo(key, k, v) { const x = C.cleanText(v); W.seo[key] = W.seo[key] || {}; if (x) W.seo[key][k] = x; else delete W.seo[key][k]; if (!Object.keys(W.seo[key]).length) delete W.seo[key]; touch(); }

  /* ================= Збереження ================= */
  function imageRefs(c) {
    const out = new Set(), rich = h => C.richImages(h).forEach(p => out.add(p));
    (c.news || []).forEach(n => { if (n.cover) out.add(n.cover); rich(n.body); Object.values(n.i18n || {}).forEach(o => rich(o.body)); });
    (c.services || []).forEach(v => { if (v.img) out.add(v.img); rich(v.desc); rich(v.prep); Object.values(v.i18n || {}).forEach(o => { rich(o.desc); rich(o.prep); }); });
    return out;
  }
  function validate() {
    for (const n of W.news) { if (!C.cleanText(n.title)) { openNews = n.id; return ["news", "У новини не вказано заголовок."]; } if (!/^\d{4}-\d{2}-\d{2}$/.test(n.date)) { openNews = n.id; return ["news", "У новини «" + n.title + "» не вказано дату."]; } }
    for (const c of W.newsCats) if (!C.cleanText(c.name)) return ["news", "У рубрики новин не вказано назву."];
    for (const d of W.doctors) if (!C.cleanText(d.name)) return ["doctors", "У лікаря не вказано ім'я."];
    for (const c of W.categories) if (!C.cleanText(c.name)) return ["services", "У розділу послуг не вказано назву."];
    for (const s of W.services) if (!C.cleanText(s.name)) return ["services", "У послуги не вказано назву."];
    for (const f of C.FIELDS) { if (!Object.prototype.hasOwnProperty.call(W.values, f.key)) continue; const r = C.validateField(f, W.values[f.key]); if (r.error) return ["contacts", r.error]; }
    return null;
  }
  async function saveAll() {
    const bad = validate(); if (bad) { show(bad[0], true); toast(bad[1], true); return; }
    saving = true; bSave.textContent = "Зберігаємо…"; touch();
    const files = [];
    // нові фото отримують нову назву файлу — браузери не покажуть старе фото з кешу
    W.doctors.forEach(d => { const p = photos[d.id]; if (!p) return; if (d.photo) removed.add(d.photo); d.photo = "assets/img/doctors/" + d.id + "-" + Date.now().toString(36) + "." + p.ext; files.push({ path: d.photo, base64: p.base64 }); });
    const keep = new Set(W.doctors.map(d => d.photo));
    removed.forEach(p => { if (!keep.has(p) && origPhotos.has(p)) files.push({ path: p, remove: true }); });
    // зображення новин і послуг: нові — додаємо, ті, що більше ніде не використовуються, — видаляємо з репозиторію
    const now = imageRefs(W), before = imageRefs(SAVED);
    Object.keys(pend).forEach(p => { if (now.has(p)) files.push({ path: p, base64: pend[p].base64 }); });
    before.forEach(p => { if (!now.has(p) && !/\/doctors\//.test(p)) files.push({ path: p, remove: true }); });
    // постійні адреси сторінок (не змінюються, якщо потім виправити заголовок)
    const PFX = { news: "novyny-", doctor: "likar-", service: "posluha-", category: "napriam-" };
    C.genPages(W).forEach(g => { const t = g.item.title || g.item.name; if (!g.item.slug && !isPh(t)) g.item.slug = g.file.slice(PFX[g.kind].length, -5); });
    const parts = { values: W.values, seo: W.seo, categories: W.categories, services: W.services, doctors: W.doctors, news: W.news, newsCats: W.newsCats };
    const what = [JSON.stringify(SAVED.doctors) !== JSON.stringify(W.doctors) || Object.keys(photos).length ? "лікарі" : "", JSON.stringify([SAVED.categories, SAVED.services]) !== JSON.stringify([W.categories, W.services]) ? "послуги й ціни" : "", JSON.stringify(SAVED.values) !== JSON.stringify(W.values) ? "контакти" : "", JSON.stringify(SAVED.seo) !== JSON.stringify(W.seo) ? "SEO" : "", JSON.stringify([SAVED.news, SAVED.newsCats]) !== JSON.stringify([W.news, W.newsCats]) ? "новини" : ""].filter(Boolean).join(", ");
    try {
      const next = await SavaGH.save(c => { Object.keys(parts).forEach(k => { c[k] = JSON.parse(JSON.stringify(parts[k])); }); return files; }, "Адмінка: " + (what || "зміни"));
      W.doctors.forEach(d => { if (photos[d.id]) recent[d.photo] = photos[d.id].url; });
      Object.keys(pend).forEach(p => { recent[p] = pend[p].url; }); pend = {};
      W = next; SAVED = JSON.parse(JSON.stringify(W)); photos = {}; removed = new Set(); origPhotos = new Set(W.doctors.map(d => d.photo).filter(Boolean)); SNAP = managed();
      saving = false; bSave.textContent = "Зберегти"; show(tab); touch();
      toast("Збережено ✓ Публікуємо на сайті — зазвичай 1–2 хвилини…", false, 0);
      const ok = await SavaGH.waitPublished(next.rev);
      toast(ok ? "Готово: зміни вже на сайті ✓" : "Збережено. Сайт оновиться за кілька хвилин — сторінку можна закрити.", false, ok ? 6000 : 10000);
    } catch (e) {
      W.doctors.forEach(d => { if (photos[d.id]) d.photo = (SAVED.doctors.find(x => x.id === d.id) || {}).photo || ""; });
      saving = false; bSave.textContent = "Зберегти"; touch();
      toast(e.message + (e.code === 401 ? "" : " Зміни не втрачено — спробуйте ще раз."), true, 12000);
      if (e.code === 401) { SavaGH.setToken(null); }
    }
  }

  (async () => {
    if (!SavaGH.getToken()) return login("");
    app();
  })();
})();
