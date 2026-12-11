/* Візуальний редактор текстів: звичайна сторінка сайту з ?edit=1 після входу через admin.html.
   Тексти зберігаються в content/site.json (окремо для кожної мови), лікарі/ціни/контакти — у вкладках адмінки. */
(() => {
  "use strict";
  const ADMIN = ROOT + "admin.html";
  if (!SavaGH.getToken()) { location.replace(ADMIN); return; }
  const C = SavaCore;
  const PAGES = [["index.html", "Головна"], ["about.html", "Про клініку"], ["services.html", "Усі послуги"], ["service-konsultaciyi.html", "Консультації"], ["service-nevrologiya.html", "Неврологія"], ["service-neyrokhirurhiya.html", "Нейрохірургія"], ["service-diahnostyka.html", "Діагностика"], ["service-laboratoriya.html", "Лабораторія"], ["prices.html", "Ціни"], ["doctors.html", "Лікарі"], ["news.html", "Новини"], ["contacts.html", "Контакти"], ["privacy.html", "Конфіденційність"]];
  const BLOCK_TAB = { "news-list": ["news", "Новини"], "news-home": ["news", "Новини"], "services-catalog": ["services", "Послуги й ціни"], doctors: ["doctors", "Лікарі"], "team-home": ["doctors", "Лікарі"], services: ["services", "Послуги й ціни"], prices: ["services", "Послуги й ціни"], strip: ["contacts", "Контакти"], "contact-list": ["contacts", "Контакти"], book: ["contacts", "Контакти"], side: ["contacts", "Контакти"], "about-facts": ["contacts", "Контакти"] };
  const pageUrl = (lang, page) => ROOT + (lang === "uk" ? "" : lang + "/") + page + "?edit=1";

  /* ---------- панель ---------- */
  document.body.classList.add("ed");
  const bar = el("div", "ed-bar"); bar.setAttribute("role", "region"); bar.setAttribute("aria-label", "Редактор сайту");
  const brand = el("a", "ed-brand", "← Адмінка"); brand.href = ADMIN;
  const lsel = el("select", "ed-sel ed-lang"); lsel.setAttribute("aria-label", "Мова сторінки");
  C.LANGS.forEach(l => { const o = el("option", null, C.LANG_SHORT[l]); o.value = l; o.selected = l === LANG; lsel.append(o); });
  const sel = el("select", "ed-sel"); sel.setAttribute("aria-label", "Сторінка");
  PAGES.forEach(([h, n]) => { const o = el("option", null, n); o.value = h; o.selected = h === PAGE; sel.append(o); });
  const count = el("span", "ed-count", "Завантаження…");
  const bSeo = el("button", "ed-btn", "SEO сторінки"); bSeo.type = "button";
  const bUndo = el("button", "ed-btn", "Скасувати"); bUndo.type = "button"; bUndo.disabled = true;
  const bSave = el("button", "ed-btn ed-save", "Зберегти"); bSave.type = "button"; bSave.disabled = true;
  const bHelp = el("button", "ed-btn", "?"); bHelp.type = "button"; bHelp.setAttribute("aria-label", "Підказка"); bHelp.setAttribute("aria-expanded", "false");
  bar.append(brand, lsel, sel, count, bSeo, bUndo, bSave, bHelp);
  const help = el("div", "ed-help");
  help.innerHTML = "<b>Як змінити текст:</b> натисніть на текст, обведений пунктиром, і виправте його. Enter — завершити, Esc — повернути як було. Потім натисніть «Зберегти»: зміни з'являться на сайті приблизно за 1–2 хвилини. Лікарі, ціни й контакти змінюються в адмінці — на таких блоках є кнопка. Кожна мова редагується окремо (список «УКР/ENG»).";
  help.hidden = true; help.title = "Натисніть, щоб сховати";
  const toast = el("div", "ed-toast"); toast.setAttribute("role", "status"); toast.setAttribute("aria-live", "polite");
  document.body.prepend(bar, help); document.body.append(toast);
  let tt; const say = (m, kind, ms) => { toast.textContent = m; toast.className = "ed-toast show" + (kind ? " " + kind : ""); clearTimeout(tt); if (ms !== 0) tt = setTimeout(() => { toast.className = "ed-toast"; }, ms || (kind === "bad" ? 9000 : 4500)); };
  const setHelp = v => { help.hidden = !v; bHelp.setAttribute("aria-expanded", String(v)); fit(); };
  bHelp.addEventListener("click", () => setHelp(help.hidden)); help.addEventListener("click", () => setHelp(false));
  const fit = () => { document.body.style.paddingTop = bar.offsetHeight + (help.hidden ? 0 : help.offsetHeight) + "px"; help.style.top = bar.offsetHeight + "px"; };
  window.addEventListener("resize", fit); if (window.ResizeObserver) new ResizeObserver(fit).observe(bar);
  try { if (!localStorage.getItem("sava_ed_seen2")) { setHelp(true); localStorage.setItem("sava_ed_seen2", "1"); } } catch (e) { /* ignore */ }
  fit();

  /* ---------- стан ---------- */
  const items = [];
  let seoPending = null, saving = false, latest = null;
  const changed = () => items.filter(i => i.get() !== i.base);
  const dirtyCount = () => changed().length + (seoPending ? 1 : 0);
  const leave = url => { if (dirtyCount() && !confirm("Є незбережені зміни. Перейти без збереження?")) return false; window.__edLeaving = true; location.href = url; return true; };
  sel.addEventListener("change", () => { if (!leave(pageUrl(LANG, sel.value))) sel.value = PAGE; });
  lsel.addEventListener("change", () => { if (!leave(pageUrl(lsel.value, PAGE))) lsel.value = LANG; });
  brand.addEventListener("click", e => { e.preventDefault(); leave(ADMIN); });
  document.addEventListener("click", ev => {
    const a = ev.target.closest && ev.target.closest("a[href]"); if (!a || bar.contains(a) || a.classList.contains("ed-goto")) return;
    ev.preventDefault();
    if (a.closest("[contenteditable]")) return;
    let u; try { u = new URL(a.getAttribute("href"), location.href); } catch (e) { return; }
    const f = u.pathname.split("/").pop() || "index.html";
    if (u.origin === location.origin && PAGES.some(p => p[0] === f)) leave(u.pathname + "?edit=1");
    else say("У режимі редагування це посилання не відкривається.");
  }, true);
  window.addEventListener("beforeunload", ev => { if (!window.__edLeaving && dirtyCount()) { ev.preventDefault(); ev.returnValue = ""; } });

  function refresh() {
    const n = dirtyCount();
    count.textContent = n ? "Незбережених змін: " + n : "Змін немає";
    bSave.disabled = !n || saving; bUndo.disabled = !n || saving; bar.classList.toggle("dirty", n > 0);
    items.forEach(i => i.el.classList.toggle("ed-dirty", i.get() !== i.base));
  }

  /* ---------- редагування на місці ---------- */
  const richVal = e => C.sanitizeInline(e.innerHTML.replace(/\s+/g, " ").trim()).replace(/<br>\s*$/, "");
  function collect() {
    items.length = 0;
    document.querySelectorAll("#main [data-ek]").forEach(e => {
      const rich = e.hasAttribute("data-oh");
      const it = { el: e, key: e.dataset.ek, rich };
      it.get = () => (rich ? richVal(e) : C.norm(e.textContent));
      it.base = it.get(); it.baseHtml = e.innerHTML;
      it.reset = () => { if (rich) e.innerHTML = it.baseHtml; else e.textContent = it.base; };
      items.push(it); makeEditable(it);
    });
    document.querySelectorAll("#main [data-render]").forEach(b => {
      const m = BLOCK_TAB[b.getAttribute("data-render")]; if (!m) return;
      b.classList.add("ed-block");
      const a = el("a", "ed-goto", "Змінити в адмінці: " + m[1]); a.href = ADMIN + "#" + m[0];
      a.addEventListener("click", e => { e.preventDefault(); leave(a.href); });
      b.prepend(a);
    });
  }
  function makeEditable(it) {
    const e = it.el; e.classList.add("ed-t"); e.setAttribute("contenteditable", "true"); e.setAttribute("spellcheck", "true"); e.setAttribute("role", "textbox");
    e.addEventListener("keydown", ev => {
      if (ev.key === "Enter") { ev.preventDefault(); e.blur(); }
      if (ev.key === "Escape") { it.reset(); e.blur(); refresh(); }
      if (ev.key === "b" && (ev.ctrlKey || ev.metaKey) && !it.rich) ev.preventDefault();
    });
    e.addEventListener("paste", ev => { ev.preventDefault(); const tx = (ev.clipboardData || window.clipboardData).getData("text").replace(/\s+/g, " "); document.execCommand("insertText", false, tx); });
    e.addEventListener("drop", ev => ev.preventDefault());
    e.addEventListener("input", refresh);
    e.addEventListener("blur", () => {
      if (it.rich) { if (!C.norm(e.textContent)) e.innerHTML = it.baseHtml; else { const v = richVal(e); if (e.innerHTML !== v) e.innerHTML = v; } }
      else { const v = C.norm(e.textContent); if (!v) e.textContent = it.base; else if (v !== e.textContent) e.textContent = v; }
      refresh();
    });
  }
  bUndo.addEventListener("click", () => { if (!confirm("Повернути всі незбережені зміни на цій сторінці?")) return; items.forEach(i => i.reset()); seoPending = null; refresh(); });

  /* ---------- SEO сторінки ---------- */
  bSeo.addEventListener("click", () => {
    const cur = Object.assign({}, (latest && latest.seo[PAGE_KEY]) || {}, seoPending || {});
    const dlg = document.createElement("dialog"); dlg.className = "ed-dlg";
    const form = el("form"); form.method = "dialog"; form.noValidate = true;
    const md = document.querySelector('meta[name="description"]');
    const ti = el("input"); ti.maxLength = 120; ti.value = cur.title || ""; ti.placeholder = document.title; ti.id = "seo-t";
    const de = el("textarea"); de.rows = 3; de.maxLength = 300; de.value = cur.description || ""; de.placeholder = md ? md.content : ""; de.id = "seo-d";
    const w1 = el("div", "ed-field"), l1 = el("label", null, "Заголовок у Google (до ~60 символів)"); l1.htmlFor = ti.id; w1.append(l1, ti);
    const w2 = el("div", "ed-field"), l2 = el("label", null, "Опис у Google (до ~160 символів)"); l2.htmlFor = de.id; w2.append(l2, de);
    const ok = el("button", "ed-btn ed-save", "Застосувати"); ok.type = "submit";
    const no = el("button", "ed-btn", "Скасувати"); no.type = "button"; no.addEventListener("click", () => dlg.close());
    const row = el("div", "ed-row"); row.append(ok, no);
    form.append(el("h2", null, "SEO цієї сторінки"), el("p", "ed-note", "Порожнє поле — залишиться текст за замовчуванням (сірий). Після «Застосувати» натисніть «Зберегти»."), w1, w2, row);
    dlg.append(form); document.body.append(dlg);
    form.addEventListener("submit", ev => { ev.preventDefault(); seoPending = { title: C.cleanText(ti.value), description: C.cleanText(de.value) }; const was = (latest && latest.seo[PAGE_KEY]) || {}; if ((was.title || "") === seoPending.title && (was.description || "") === seoPending.description) seoPending = null; dlg.close(); refresh(); });
    dlg.addEventListener("close", () => dlg.remove());
    dlg.showModal(); ti.focus();
  });

  /* ---------- збереження ---------- */
  bSave.addEventListener("click", async () => {
    const ch = changed(); if (!ch.length && !seoPending) return;
    saving = true; bSave.textContent = "Зберігаємо…"; refresh();
    const texts = ch.map(i => ({ key: i.key, orig: i.el.dataset.o0, value: i.rich ? i.get().slice(0, 4000) : C.cleanText(i.get()).slice(0, 4000), html: i.rich }));
    const seo = seoPending;
    const pname = (PAGES.find(p => p[0] === PAGE) || [PAGE, PAGE])[1] + (LANG === "uk" ? "" : " (" + C.LANG_SHORT[LANG] + ")");
    try {
      const next = await SavaGH.save(c => {
        let list = (c.texts[PAGE_KEY] || []).slice();
        texts.forEach(x => { list = list.filter(y => y.key !== x.key); const plain = x.html ? C.norm(x.value.replace(/<[^>]*>/g, "")) : x.value; const same = x.html ? x.value === C.sanitizeInline(items.find(i => i.key === x.key).el.dataset.oh || "") : plain === x.orig; if (!same) list.push(x); });
        if (list.length) c.texts[PAGE_KEY] = list; else delete c.texts[PAGE_KEY];
        if (seo) { const o = {}; if (seo.title) o.title = seo.title; if (seo.description) o.description = seo.description; if (Object.keys(o).length) c.seo[PAGE_KEY] = o; else delete c.seo[PAGE_KEY]; }
      }, "Сайт: тексти на сторінці «" + pname + "» (" + (ch.length + (seo ? 1 : 0)) + ")");
      latest = next;
      ch.forEach(i => { i.base = i.get(); i.baseHtml = i.el.innerHTML; });
      seoPending = null; saving = false; bSave.textContent = "Зберегти"; refresh();
      say("Збережено ✓ Публікуємо на сайті — зазвичай 1–2 хвилини…", "", 0);
      const done = await SavaGH.waitPublished(next.rev);
      say(done ? "Готово: зміни вже на сайті ✓" : "Збережено. Сайт оновиться за кілька хвилин — можна закривати сторінку.", "", done ? 6000 : 10000);
    } catch (e) {
      saving = false; bSave.textContent = "Зберегти"; refresh();
      say(e.message + (e.code === 401 ? "" : " Зміни на сторінці не втрачено."), "bad", 12000);
      if (e.code === 401) SavaGH.setToken(null);
    }
  });

  /* ---------- старт: найсвіжіший контент прямо з репозиторію ---------- */
  (async () => {
    document.querySelectorAll("#main details").forEach(d => { d.open = true; });
    try { const { content } = await SavaGH.load(); latest = content; rerender(content); }
    catch (e) {
      say(e.message, "bad", 12000);
      if (e.code === 401 || e.code === "config" || e.code === 404) { setTimeout(() => { window.__edLeaving = true; location.href = ADMIN; }, 2500); return; }
    }
    document.querySelectorAll("#main details").forEach(d => { d.open = true; });
    document.querySelectorAll("#main summary").forEach(s => { s.addEventListener("click", e => e.preventDefault()); s.addEventListener("keyup", e => { if (e.key === " ") e.preventDefault(); }); });
    collect(); refresh();
  })();
})();
