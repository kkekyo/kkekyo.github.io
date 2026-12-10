/* Sava Medical — спільне ядро сайту (версія 2).
   Працює і в браузері (window.SavaCore), і під час збирання (tools/build.mjs через require).
   Тут: модель контенту (content/site.json), значення за замовчуванням, тексти інтерфейсу трьома мовами,
   рендер шапки/підвалу/лікарів/послуг/контактів у HTML-рядки та адресація редагованих текстів.
   Рендер однаковий для збирання і для живого попереднього перегляду в адмінці. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.SavaCore = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const LANGS = ["uk", "en"];   // мови сайту (російську версію прибрано за рішенням клініки)
  const LANG_NAMES = { uk: "Українська", ru: "Русский", en: "English" };
  const LANG_SHORT = { uk: "УКР", ru: "РУС", en: "ENG" };
  const LOCALE = { uk: "uk_UA", ru: "ru_UA", en: "en_US" };
  const has = (o, k) => o != null && Object.prototype.hasOwnProperty.call(o, k);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"'`]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;", "`": "&#96;" }[c]));
  const norm = t => String(t == null ? "" : t).replace(/\s+/g, " ").trim();
  const cleanText = s => norm(String(s == null ? "" : s).replace(/[\u0000-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g, " "));
  const cleanMulti = s => String(s == null ? "" : s).replace(/[\u0000-\u0009\u000B-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g, " ").replace(/\r\n?/g, "\n").split("\n").map(norm).join("\n").replace(/\n{3,}/g, "\n\n").trim();
  const telHref = p => "tel:" + String(p || "").replace(/[^+\d]/g, "");
  const safeLink = u => { try { const x = new URL(String(u || "").trim()); return x.protocol === "https:" || x.protocol === "http:" ? x.href : ""; } catch (e) { return ""; } };
  const uid = p => (p || "x") + Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 6);

  /* ---------- Тексти інтерфейсу ---------- */
  const UI = {
    uk: {
      menu: "Меню", mainNav: "Основне меню", home: "Головна", toHome: "Sava Medical, на головну", about: "Про клініку", services: "Послуги", allServices: "Усі послуги",
      doctors: "Лікарі", prices: "Ціни", patients: "Пацієнтам", book: "Записатися на прийом", bookShort: "Записатися", bookNav: "Запис на прийом", privacy: "Конфіденційність",
      contacts: "Контакти", call: "Зателефонувати", search: "Пошук", searchPh: "Пошук послуг, лікарів, цін…", searchNone: "Нічого не знайдено. Спробуйте інше слово або зателефонуйте нам.",
      searchHint: "Введіть щонайменше 2 літери", searchClose: "Закрити пошук", searchKinds: { page: "Сторінка", service: "Послуга", doctor: "Лікар", section: "Розділ" },
      language: "Мова", toTop: "Вгору", address: "Адреса", phone: "Телефон", email: "E-mail", hours: "Графік роботи", hoursShort: "Графік",
      price: "Уточнюйте", currency: "₴", expLabel: n => "Стаж " + n + " " + plural(n, "рік", "роки", "років"), edu: "Освіта та досвід",
      telegram: "Telegram", tgSub: "Написати в Telegram", instagram: "Instagram", igSub: "Написати в Direct", facebook: "Facebook", map: "Відкрити на карті",
      sideTitle: "Записатися", sideText: "Зателефонуйте або напишіть нам у Telegram чи Instagram — підберемо зручний час.", howToBook: "Як записатися",
      bookTitle: "Записатися на прийом", bookLead: "Зателефонуйте або напишіть нам у месенджер — підберемо зручний час і лікаря.",
      noServices: "Перелік послуг уточнюйте за телефоном.", credit: "Designed by", footPatients: "Пацієнтам", footServices: "Послуги"
    },
    ru: {
      menu: "Меню", mainNav: "Основное меню", home: "Главная", toHome: "Sava Medical, на главную", about: "О клинике", services: "Услуги", allServices: "Все услуги",
      doctors: "Врачи", prices: "Цены", patients: "Пациентам", book: "Записаться на приём", bookShort: "Записаться", bookNav: "Запись на приём", privacy: "Конфиденциальность",
      contacts: "Контакты", call: "Позвонить", search: "Поиск", searchPh: "Поиск услуг, врачей, цен…", searchNone: "Ничего не найдено. Попробуйте другое слово или позвоните нам.",
      searchHint: "Введите хотя бы 2 буквы", searchClose: "Закрыть поиск", searchKinds: { page: "Страница", service: "Услуга", doctor: "Врач", section: "Раздел" },
      language: "Язык", toTop: "Наверх", address: "Адрес", phone: "Телефон", email: "E-mail", hours: "График работы", hoursShort: "График",
      price: "Уточняйте", currency: "₴", expLabel: n => "Стаж " + n + " " + plural(n, "год", "года", "лет"), edu: "Образование и опыт",
      telegram: "Telegram", tgSub: "Написать в Telegram", instagram: "Instagram", igSub: "Написать в Direct", facebook: "Facebook", map: "Открыть на карте",
      sideTitle: "Записаться", sideText: "Позвоните или напишите нам в Telegram или Instagram — подберём удобное время.", howToBook: "Как записаться",
      bookTitle: "Записаться на приём", bookLead: "Позвоните или напишите нам в мессенджер — подберём удобное время и врача.",
      noServices: "Перечень услуг уточняйте по телефону.", credit: "Designed by", footPatients: "Пациентам", footServices: "Услуги"
    },
    en: {
      menu: "Menu", mainNav: "Main menu", home: "Home", toHome: "Sava Medical, home page", about: "About", services: "Services", allServices: "All services",
      doctors: "Doctors", prices: "Prices", patients: "Patients", book: "Book an appointment", bookShort: "Book", bookNav: "Booking", privacy: "Privacy",
      contacts: "Contacts", call: "Call us", search: "Search", searchPh: "Search services, doctors, prices…", searchNone: "Nothing found. Try another word or give us a call.",
      searchHint: "Type at least 2 letters", searchClose: "Close search", searchKinds: { page: "Page", service: "Service", doctor: "Doctor", section: "Section" },
      language: "Language", toTop: "Back to top", address: "Address", phone: "Phone", email: "E-mail", hours: "Opening hours", hoursShort: "Hours",
      price: "On request", currency: "UAH", expLabel: n => n + (Number(n) === 1 ? " year" : " years") + " of experience", edu: "Education and experience",
      telegram: "Telegram", tgSub: "Message us on Telegram", instagram: "Instagram", igSub: "Message us on Instagram", facebook: "Facebook", map: "Open on the map",
      sideTitle: "Book a visit", sideText: "Call us or message us on Telegram or Instagram — we will find a convenient time.", howToBook: "How to book",
      bookTitle: "Book an appointment", bookLead: "Call us or send a message — we will find a convenient time and the right doctor.",
      noServices: "Please call us for the list of services.", credit: "Designed by", footPatients: "Patients", footServices: "Services"
    }
  };
  function plural(n, one, few, many) {
    const x = Math.abs(Number(n)) % 100, y = x % 10;
    if (!isFinite(Number(n))) return many;
    if (x > 10 && x < 20) return many; if (y > 1 && y < 5) return few; if (y === 1) return one; return many;
  }
  const t = (lang, k) => (UI[lang] && UI[lang][k] !== undefined ? UI[lang][k] : UI.uk[k]);

  /* ---------- Контакти й графік (tr — окреме значення для кожної мови) ---------- */
  const FIELDS = [
    { key: "clinic.tagline", prop: "tagline", tr: true, label: "Підпис під назвою", type: "text", max: 120, def: { uk: "Приватна медична клініка", ru: "Частная медицинская клиника", en: "Private medical clinic" } },
    { key: "clinic.address", prop: "address", tr: true, label: "Адреса", type: "text", max: 200, def: { uk: "[ВСТАВТЕ АДРЕСУ]", ru: "[ВСТАВЬТЕ АДРЕС]", en: "[INSERT ADDRESS]" } },
    { key: "clinic.maps", prop: "maps", label: "Посилання на карту (Google Maps)", type: "url", max: 400, def: "" },
    { key: "clinic.phone", prop: "phone", label: "Телефон", type: "phone", max: 24, def: "+380 00 000 00 00" },
    { key: "clinic.phone2", prop: "phone2", label: "Другий телефон (необов'язково)", type: "phone", max: 24, def: "" },
    { key: "clinic.email", prop: "email", label: "E-mail", type: "email", max: 120, def: "email@example.com" },
    { key: "clinic.hours_short", prop: "hoursShort", tr: true, label: "Графік коротко (шапка, головна)", type: "text", max: 80, def: { uk: "Пн – Сб: 08:00 – 20:00", ru: "Пн – Сб: 08:00 – 20:00", en: "Mon – Sat: 08:00 – 20:00" } },
    { key: "clinic.hours", prop: "hours", tr: true, label: "Графік по днях (рядок = «День | години»)", type: "hours", max: 400, def: { uk: "Пн – Пт | 08:00 – 20:00\nСубота | 09:00 – 16:00\nНеділя | вихідний", ru: "Пн – Пт | 08:00 – 20:00\nСуббота | 09:00 – 16:00\nВоскресенье | выходной", en: "Mon – Fri | 08:00 – 20:00\nSaturday | 09:00 – 16:00\nSunday | closed" } },
    { key: "clinic.telegram", prop: "telegram", label: "Telegram (посилання, наприклад https://t.me/нік)", type: "url", max: 200, def: "https://t.me/[ВСТАВТЕ_НІК]" },
    { key: "clinic.instagram", prop: "instagram", label: "Instagram (посилання)", type: "url", max: 200, def: "https://www.instagram.com/savamedical_clinic/" },
    { key: "clinic.facebook", prop: "facebook", label: "Facebook (посилання)", type: "url", max: 200, def: "" },
    { key: "clinic.footer_about", prop: "footerAbout", tr: true, label: "Текст під логотипом у підвалі", type: "multiline", max: 300, def: { uk: "Приватна медична клініка. Досвідчені лікарі та зрозумілі ціни.", ru: "Частная медицинская клиника. Опытные врачи и понятные цены.", en: "Private medical clinic. Experienced doctors and clear prices." } },
    { key: "clinic.disclaimer", prop: "disclaimer", tr: true, label: "Застереження внизу сайту", type: "multiline", max: 600, def: { uk: "Інформація на сайті має ознайомчий характер і не замінює консультацію лікаря. Самолікування може бути небезпечним для здоров'я. Ціни вказано орієнтовно і не є публічною офертою.", ru: "Информация на сайте носит ознакомительный характер и не заменяет консультацию врача. Самолечение может быть опасным для здоровья. Цены указаны ориентировочно и не являются публичной офертой.", en: "The information on this website is for reference only and does not replace a consultation with a doctor. Self-treatment can be dangerous to your health. Prices are approximate and do not constitute a public offer." } }
  ];
  const BY_KEY = {}; FIELDS.forEach(f => { BY_KEY[f.key] = f; });
  const fieldDef = (f, lang) => (f.def && typeof f.def === "object" ? (f.def[lang] !== undefined ? f.def[lang] : f.def.uk) : f.def);
  const parseHours = s => String(s || "").split("\n").map(l => l.split("|").map(x => x.trim())).filter(r => r[0] && r[1]).map(r => [r[0], r[1]]);
  /* значення поля для мови: власне значення мови → українське (якщо змінене) → за замовчуванням для мови */
  function fieldValue(values, f, lang) {
    const ok = k => has(values, k) && typeof values[k] === "string" && (values[k] !== "" || f.type === "url");
    if (f.tr && lang !== "uk") { const k2 = f.key + "@" + lang; if (ok(k2)) return values[k2]; if (ok(f.key)) return values[f.key]; return fieldDef(f, lang); }
    return ok(f.key) ? values[f.key] : fieldDef(f, "uk");
  }
  function clinicFrom(values, lang) {
    const c = { name: "Sava Medical" };
    FIELDS.forEach(f => { const v = fieldValue(values || {}, f, lang || "uk"); c[f.prop] = f.type === "hours" ? parseHours(v) : v; });
    return c;
  }
  function validateField(f, raw) {
    const v = String(raw == null ? "" : raw).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g, "").replace(/\r\n?/g, "\n").trim();
    if (v.length > f.max) return { error: "«" + f.label + "»: не більше " + f.max + " символів" };
    if (v === "") return { value: "" };
    if (f.type === "url" && !safeLink(v)) return { error: "«" + f.label + "»: посилання має починатися з https://" };
    if (f.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return { error: "«" + f.label + "»: перевірте e-mail" };
    if (f.type === "phone" && v.replace(/\D/g, "").length < 9) return { error: "«" + f.label + "»: перевірте телефон" };
    if (f.type === "hours" && !v.split("\n").every(l => l.indexOf("|") > 0 && l.split("|")[1].trim())) return { error: "«" + f.label + "»: кожен рядок у форматі «День | години»" };
    if (f.type !== "multiline" && f.type !== "hours" && v.indexOf("\n") >= 0) return { error: "«" + f.label + "»: один рядок" };
    return { value: v };
  }

  /* ---------- Напрями, послуги, лікарі за замовчуванням ---------- */
  const DEFAULTS = {
    categories: [
      { id: "konsultaciyi", page: "service-konsultaciyi.html", name: "Консультації", i18n: { ru: { name: "Консультации" }, en: { name: "Consultations" } } },
      { id: "nevrologiya", page: "service-nevrologiya.html", name: "Неврологія", i18n: { ru: { name: "Неврология" }, en: { name: "Neurology" } } },
      { id: "neyrokhirurhiya", page: "service-neyrokhirurhiya.html", name: "Нейрохірургія", i18n: { ru: { name: "Нейрохирургия" }, en: { name: "Neurosurgery" } } },
      { id: "diahnostyka", page: "service-diahnostyka.html", name: "Діагностика", i18n: { ru: { name: "Диагностика" }, en: { name: "Diagnostics" } } },
      { id: "laboratoriya", page: "service-laboratoriya.html", name: "Лабораторія", i18n: { ru: { name: "Лаборатория" }, en: { name: "Laboratory" } } }
    ],
    services: [
      { id: "s-perv", cat: "konsultaciyi", name: "Первинна консультація лікаря", note: "Огляд, розмова, план обстеження", price: null, i18n: { ru: { name: "Первичная консультация врача", note: "Осмотр, беседа, план обследования" }, en: { name: "Initial consultation", note: "Examination, conversation, examination plan" } } },
      { id: "s-povt", cat: "konsultaciyi", name: "Повторна консультація", note: "Оцінка результатів і корекція лікування", price: null, i18n: { ru: { name: "Повторная консультация", note: "Оценка результатов и коррекция лечения" }, en: { name: "Follow-up consultation", note: "Review of results and treatment adjustment" } } },
      { id: "s-vuzk", cat: "konsultaciyi", name: "Консультація вузького спеціаліста", note: "За направленням або за бажанням", price: null, i18n: { ru: { name: "Консультация узкого специалиста", note: "По направлению или по желанию" }, en: { name: "Specialist consultation", note: "With a referral or at your request" } } },
      { id: "s-nevr", cat: "nevrologiya", name: "Консультація невролога", note: "Огляд, розмова, план обстеження", price: null, i18n: { ru: { name: "Консультация невролога", note: "Осмотр, беседа, план обследования" }, en: { name: "Neurologist consultation", note: "Examination, conversation, examination plan" } } },
      { id: "s-nkh", cat: "neyrokhirurhiya", name: "Консультація нейрохірурга", note: "Огляд, розмова, визначення тактики лікування", price: null, i18n: { ru: { name: "Консультация нейрохирурга", note: "Осмотр, беседа, определение тактики лечения" }, en: { name: "Neurosurgeon consultation", note: "Examination, conversation, choice of treatment approach" } } },
      { id: "s-uzd", cat: "diahnostyka", name: "УЗД-діагностика", note: "Назва органа або зони", price: null, i18n: { ru: { name: "УЗИ-диагностика", note: "Название органа или зоны" }, en: { name: "Ultrasound examination", note: "Organ or area" } } },
      { id: "s-ekg", cat: "diahnostyka", name: "ЕКГ з розшифруванням", note: "Тривалість близько 20 хвилин", price: null, i18n: { ru: { name: "ЭКГ с расшифровкой", note: "Длительность около 20 минут" }, en: { name: "ECG with interpretation", note: "Takes about 20 minutes" } } },
      { id: "s-kompl", cat: "diahnostyka", name: "Комплексне обстеження", note: "Перелік обстежень у пакеті", price: null, i18n: { ru: { name: "Комплексное обследование", note: "Перечень обследований в пакете" }, en: { name: "Comprehensive check-up", note: "List of tests in the package" } } },
      { id: "s-zak", cat: "laboratoriya", name: "Загальний аналіз крові", note: "Строк виконання: до 000 годин", price: null, i18n: { ru: { name: "Общий анализ крови", note: "Срок выполнения: до 000 часов" }, en: { name: "Complete blood count", note: "Turnaround: up to 000 hours" } } },
      { id: "s-bioh", cat: "laboratoriya", name: "Біохімічний аналіз крові", note: "Строк виконання: до 000 годин", price: null, i18n: { ru: { name: "Биохимический анализ крови", note: "Срок выполнения: до 000 часов" }, en: { name: "Blood chemistry panel", note: "Turnaround: up to 000 hours" } } },
      { id: "s-horm", cat: "laboratoriya", name: "Гормональні та інфекційні дослідження", note: "Комплексна діагностика за потребою", price: null, i18n: { ru: { name: "Гормональные и инфекционные исследования", note: "Комплексная диагностика по необходимости" }, en: { name: "Hormone and infection tests", note: "Comprehensive testing as needed" } } },
      { id: "s-zabir", cat: "laboratoriya", name: "Забір матеріалу", note: "Окрема послуга", price: null, i18n: { ru: { name: "Забор материала", note: "Отдельная услуга" }, en: { name: "Sample collection", note: "Separate service" } } }
    ],
    doctors: [
      { id: "d-1", name: "[ПРІЗВИЩЕ ІМ'Я ПО БАТЬКОВІ]", role: "Лікар-терапевт", exp: null, bio: "[КОРОТКА БІОГРАФІЯ]", edu: "Освіта: [ЗАКЛАД, РІК]\nПідвищення кваліфікації: [КУРСИ]\nНапрями роботи: [ПЕРЕЛІК]", photo: "", home: true, i18n: { ru: { name: "[ФАМИЛИЯ ИМЯ ОТЧЕСТВО]", role: "Врач-терапевт", bio: "[КРАТКАЯ БИОГРАФИЯ]", edu: "Образование: [УЧРЕЖДЕНИЕ, ГОД]\nПовышение квалификации: [КУРСЫ]\nНаправления работы: [ПЕРЕЧЕНЬ]" }, en: { name: "[FULL NAME]", role: "General practitioner", bio: "[SHORT BIO]", edu: "Education: [INSTITUTION, YEAR]\nProfessional development: [COURSES]\nAreas of practice: [LIST]" } } },
      { id: "d-2", name: "[ПРІЗВИЩЕ ІМ'Я ПО БАТЬКОВІ]", role: "Лікар-кардіолог", exp: null, bio: "[КОРОТКА БІОГРАФІЯ]", edu: "Освіта: [ЗАКЛАД, РІК]\nПідвищення кваліфікації: [КУРСИ]\nНапрями роботи: [ПЕРЕЛІК]", photo: "", home: true, i18n: { ru: { name: "[ФАМИЛИЯ ИМЯ ОТЧЕСТВО]", role: "Врач-кардиолог", bio: "[КРАТКАЯ БИОГРАФИЯ]", edu: "Образование: [УЧРЕЖДЕНИЕ, ГОД]\nПовышение квалификации: [КУРСЫ]\nНаправления работы: [ПЕРЕЧЕНЬ]" }, en: { name: "[FULL NAME]", role: "Cardiologist", bio: "[SHORT BIO]", edu: "Education: [INSTITUTION, YEAR]\nProfessional development: [COURSES]\nAreas of practice: [LIST]" } } },
      { id: "d-3", name: "[ПРІЗВИЩЕ ІМ'Я ПО БАТЬКОВІ]", role: "Лікар-невролог", exp: null, bio: "[КОРОТКА БІОГРАФІЯ]", edu: "Освіта: [ЗАКЛАД, РІК]\nПідвищення кваліфікації: [КУРСИ]\nНапрями роботи: [ПЕРЕЛІК]", photo: "", home: true, i18n: { ru: { name: "[ФАМИЛИЯ ИМЯ ОТЧЕСТВО]", role: "Врач-невролог", bio: "[КРАТКАЯ БИОГРАФИЯ]", edu: "Образование: [УЧРЕЖДЕНИЕ, ГОД]\nПовышение квалификации: [КУРСЫ]\nНаправления работы: [ПЕРЕЧЕНЬ]" }, en: { name: "[FULL NAME]", role: "Neurologist", bio: "[SHORT BIO]", edu: "Education: [INSTITUTION, YEAR]\nProfessional development: [COURSES]\nAreas of practice: [LIST]" } } },
      { id: "d-4", name: "[ПРІЗВИЩЕ ІМ'Я ПО БАТЬКОВІ]", role: "Лікар УЗД-діагностики", exp: null, bio: "[КОРОТКА БІОГРАФІЯ]", edu: "Освіта: [ЗАКЛАД, РІК]\nПідвищення кваліфікації: [КУРСИ]\nНапрями роботи: [ПЕРЕЛІК]", photo: "", home: false, i18n: { ru: { name: "[ФАМИЛИЯ ИМЯ ОТЧЕСТВО]", role: "Врач УЗИ-диагностики", bio: "[КРАТКАЯ БИОГРАФИЯ]", edu: "Образование: [УЧРЕЖДЕНИЕ, ГОД]\nПовышение квалификации: [КУРСЫ]\nНаправления работы: [ПЕРЕЧЕНЬ]" }, en: { name: "[FULL NAME]", role: "Ultrasound specialist", bio: "[SHORT BIO]", edu: "Education: [INSTITUTION, YEAR]\nProfessional development: [COURSES]\nAreas of practice: [LIST]" } } }
    ]
  };
  const clone = o => JSON.parse(JSON.stringify(o));
  /* поле запису мовою lang (з запасним варіантом українською) */
  const tr = (item, k, lang) => { if (lang !== "uk" && item && item.i18n && item.i18n[lang] && typeof item.i18n[lang][k] === "string" && item.i18n[lang][k].trim()) return item.i18n[lang][k]; return item ? item[k] : ""; };

  /* ---------- Нормалізація контенту (також переносить старий формат версії 1) ---------- */
  const PAGE_KEY_RE = /^(?:(?:ru|en)\/)?[a-z0-9-]{1,40}\.html$/;
  const ID_RE = /^[a-z0-9-]{1,40}$/;
  const str = (v, max) => (typeof v === "string" ? v.slice(0, max) : "");
  function normI18n(src, keys, max) {
    const out = {};
    if (src && typeof src === "object") ["ru", "en"].forEach(l => { const o = src[l]; if (o && typeof o === "object") { const x = {}; keys.forEach(k => { if (typeof o[k] === "string" && o[k].trim()) x[k] = o[k].slice(0, max[k] || 300); }); if (Object.keys(x).length) out[l] = x; } });
    return out;
  }
  function normCategory(c) {
    if (!c || !ID_RE.test(c.id || "")) return null;
    return { id: c.id, page: typeof c.page === "string" && /^[a-z0-9-]{1,40}\.html$/.test(c.page) ? c.page : null, name: str(c.name, 80) || c.id, i18n: normI18n(c.i18n, ["name"], { name: 80 }) };
  }
  function normService(s) {
    if (!s || !ID_RE.test(s.id || "") || typeof s.name !== "string" || !s.name.trim()) return null;
    const p = s.price === null || s.price === "" || s.price === undefined ? null : Number(s.price);
    return { id: s.id, cat: str(s.cat, 40), name: str(s.name, 160), note: str(s.note, 200), price: p === null || !isFinite(p) || p < 0 ? null : Math.round(p), priceFrom: !!s.priceFrom, i18n: normI18n(s.i18n, ["name", "note"], { name: 160, note: 200 }) };
  }
  function normDoctor(d) {
    if (!d || !ID_RE.test(d.id || "") || typeof d.name !== "string" || !d.name.trim()) return null;
    const e = d.exp === null || d.exp === "" || d.exp === undefined ? null : Number(d.exp);
    const photo = typeof d.photo === "string" && /^assets\/img\/doctors\/[a-z0-9-]+\.(webp|jpg|jpeg|png)$/.test(d.photo) ? d.photo : "";
    return { id: d.id, name: str(d.name, 120), role: str(d.role, 80), exp: e === null || !isFinite(e) || e < 0 || e > 80 ? null : Math.round(e), bio: str(d.bio, 1500), edu: str(d.edu, 2000), photo, home: !!d.home, i18n: normI18n(d.i18n, ["name", "role", "bio", "edu"], { name: 120, role: 80, bio: 1500, edu: 2000 }) };
  }
  function emptyContent() { return { version: 2, rev: 0, updated: "", values: {}, texts: {}, seo: {}, categories: clone(DEFAULTS.categories), services: clone(DEFAULTS.services), doctors: clone(DEFAULTS.doctors) }; }
  function normalize(c) {
    const x = emptyContent();
    if (!c || typeof c !== "object") return x;
    if (typeof c.rev === "number") x.rev = c.rev;
    if (typeof c.updated === "string") x.updated = c.updated;
    if (c.values && typeof c.values === "object") Object.keys(c.values).forEach(k => { const base = k.split("@")[0], l = k.split("@")[1]; if (BY_KEY[base] && typeof c.values[k] === "string" && (!l || (BY_KEY[base].tr && (l === "ru" || l === "en")))) x.values[k] = c.values[k].slice(0, 2000); });
    if (c.texts && typeof c.texts === "object") Object.keys(c.texts).forEach(p => { if (PAGE_KEY_RE.test(p) && Array.isArray(c.texts[p])) x.texts[p] = c.texts[p].filter(e => e && typeof e.key === "string" && typeof e.orig === "string" && typeof e.value === "string").map(e => ({ key: e.key, orig: e.orig, value: e.value.slice(0, 4000), html: !!e.html })); });
    if (c.seo && typeof c.seo === "object") Object.keys(c.seo).forEach(p => { const s = c.seo[p]; if (PAGE_KEY_RE.test(p) && s && typeof s === "object") { const o = {}; if (typeof s.title === "string" && s.title.trim()) o.title = cleanText(s.title).slice(0, 120); if (typeof s.description === "string" && s.description.trim()) o.description = cleanText(s.description).slice(0, 300); if (Object.keys(o).length) x.seo[p] = o; } });
    if (Array.isArray(c.categories)) { const a = c.categories.map(normCategory).filter(Boolean); if (a.length) x.categories = a; }
    if (Array.isArray(c.services)) x.services = c.services.map(normService).filter(Boolean);
    if (Array.isArray(c.doctors)) x.doctors = c.doctors.map(normDoctor).filter(Boolean);
    const cats = new Set(x.categories.map(k => k.id));
    x.services = x.services.filter(s => cats.has(s.cat));
    // версія 1: ціни зберігались за назвою послуги
    if (c.prices && typeof c.prices === "object" && !Array.isArray(c.services)) Object.keys(c.prices).forEach(name => { const v = c.prices[name]; x.services.forEach(s => { if (norm(s.name) === norm(name)) s.price = v === null ? null : Number(v); }); });
    return x;
  }

  /* ---------- Безпечний «багатий» текст (жирний, курсив, посилання, перенос рядка) ---------- */
  function sanitizeInline(html) {
    let open = 0;
    const out = String(html == null ? "" : html).split(/(<[^>]*>)/g).map(part => {
      if (part.charAt(0) !== "<") return part.replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/&(?!(?:[a-z]+|#\d+|#x[0-9a-f]+);)/gi, "&amp;");
      const m = /^<(\/?)(strong|b|em|i|br|a)\b([^>]*)>$/i.exec(part); if (!m) return "";
      const close = m[1], tag = m[2].toLowerCase();
      if (tag === "br") return close ? "" : "<br>";
      if (tag !== "a") return "<" + close + tag + ">";
      if (close) { if (!open) return ""; open--; return "</a>"; }
      const h = /\shref\s*=\s*"([^"]*)"/i.exec(m[3]); const href = h ? h[1].replace(/&amp;/g, "&").trim() : "";
      open++;
      if (!/^(https:\/\/|http:\/\/|tel:\+?[\d\s()-]+$|mailto:[^\s@]+@[^\s@]+$|#[\w-]+$|(\.\.\/)?(ru\/|en\/)?[a-z0-9-]+\.html(#[\w-]+)?$)/i.test(href)) return "<a>";
      return '<a href="' + esc(href) + '"' + (/^https?:/i.test(href) ? ' target="_blank" rel="noopener noreferrer"' : "") + ">";
    }).join("");
    return out + "</a>".repeat(open);
  }
  const RICH_OK = new Set(["A", "STRONG", "B", "EM", "I", "BR"]);

  /* ---------- Адресація текстів на сторінці ---------- */
  const EDIT_SEL = "h1,h2,h3,h4,p,li,summary,dt,dd,blockquote,figcaption,.lead,.badge,.role,td,th,small,.svc-label,.k";
  const EDIT_SKIP = "form,nav,button,.btn,.crumbs,script,style,[data-render],[data-noedit],svg";
  function isRich(e) { if (!e.children.length) return false; for (const c of e.children) { if (!RICH_OK.has(c.tagName) || c.children.length || c.closest("svg")) return false; } return true; }
  function scan(main) {
    if (!main) return;
    const cnt = {};
    main.querySelectorAll(EDIT_SEL).forEach(e => {
      if (e.hasAttribute("data-ek") || e.closest(EDIT_SKIP)) return;
      const rich = isRich(e);
      if (e.children.length && !rich) return;
      const tx = norm(e.textContent); if (!tx) return;
      const tag = e.tagName.toLowerCase(); cnt[tag] = (cnt[tag] || 0) + 1;
      e.setAttribute("data-ek", tag + cnt[tag]); e.setAttribute("data-o0", tx);
      if (rich) e.setAttribute("data-oh", e.innerHTML.trim());
    });
  }
  function applyTexts(main, list) {
    if (!main) return;
    const want = {}; (Array.isArray(list) ? list : []).forEach(x => { if (x && x.key) want[x.key] = x; });
    main.querySelectorAll("[data-ek]").forEach(e => {
      const x = want[e.getAttribute("data-ek")], o0 = e.getAttribute("data-o0");
      if (x && x.orig === o0) {
        if (x.html) e.innerHTML = sanitizeInline(x.value); else if (norm(e.textContent) !== x.value || e.children.length) e.textContent = x.value;
        e.setAttribute("data-ed", "1");
      } else if (e.getAttribute("data-ed") === "1") {
        if (e.hasAttribute("data-oh")) e.innerHTML = e.getAttribute("data-oh"); else e.textContent = o0;
        e.removeAttribute("data-ed");
      }
    });
  }

  /* ---------- Рендер (HTML-рядки) ---------- */
  const P = {
    pin: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    pulse: '<path d="M3 12h4l2-6 4 12 2-6h6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    up: '<path d="M12 19V5M5 12l7-7 7 7"/>',
    ig: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>',
    tg: '<path d="M21.5 4.5 2.5 11.8l6.3 2.2 2.3 6.5 3.4-4 5 3.6z"/><path d="M8.8 14l12.7-9.5"/>',
    fb: '<path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8z"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/>'
  };
  const ico = (n, cls) => '<svg class="i' + (cls ? " " + cls : "") + '" viewBox="0 0 24 24" aria-hidden="true">' + (P[n] || P.pulse) + "</svg>";
  const LOGO = '<svg width="46" height="46" viewBox="0 0 46 46" aria-hidden="true"><circle cx="23" cy="23" r="21" fill="var(--blue)"/><path d="M23 12v22M12 23h22" stroke="#fff" stroke-width="4.2" stroke-linecap="round"/><circle cx="23" cy="23" r="21" fill="none" stroke="var(--accent)" stroke-width="2" stroke-dasharray="3 6"/></svg>';
  const WM = '<span class="wm"><b>SAVA</b><i>MEDICAL</i></span>';
  const BOOK = "contacts.html#zapys";
  const ext = u => ' href="' + esc(u) + '" target="_blank" rel="noopener noreferrer"';
  const money = (n, lang) => (n == null || n === "" ? t(lang, "price") : Number(n).toLocaleString("uk-UA").replace(/ | /g, " ") + " " + t(lang, "currency"));
  const UK_ONLY = ["404.html", "admin.html"];
  const langHref = (ctx, l) => { const p = UK_ONLY.indexOf(ctx.page) >= 0 || ctx.page === "index.html" ? "" : ctx.page; return (ctx.root + (l === "uk" ? "" : l + "/") + p) || "./"; };

  function nav(ctx, data) {
    const L = ctx.lang;
    const cats = data.categories.filter(c => c.page);
    return [
      { label: t(L, "about"), href: "about.html" },
      { label: t(L, "services"), kids: cats.map(c => [c.page, tr(c, "name", L)]).concat([["services.html", t(L, "allServices")]]) },
      { label: t(L, "doctors"), href: "doctors.html" },
      { label: t(L, "prices"), href: "prices.html" },
      { label: t(L, "patients"), kids: [[BOOK, t(L, "bookNav")], ["privacy.html", t(L, "privacy")]] },
      { label: t(L, "contacts"), href: "contacts.html" }
    ];
  }
  function socials(C, L) {
    const IG = safeLink(C.instagram), TG = safeLink(C.telegram), FB = safeLink(C.facebook);
    return (IG ? "<a" + ext(IG) + ' aria-label="Instagram">' + ico("ig") + "</a>" : "") + (TG ? "<a" + ext(TG) + ' aria-label="Telegram">' + ico("tg") + "</a>" : "") + (FB ? "<a" + ext(FB) + ' aria-label="Facebook">' + ico("fb") + "</a>" : "");
  }
  function langSwitch(ctx) {
    return '<nav class="langs" aria-label="' + esc(t(ctx.lang, "language")) + '">' + LANGS.map(l => '<a href="' + esc(langHref(ctx, l)) + '" hreflang="' + l + '" lang="' + l + '" title="' + esc(LANG_NAMES[l]) + '"' + (l === ctx.lang ? ' aria-current="true"' : "") + ">" + LANG_SHORT[l] + "</a>").join("") + "</nav>";
  }
  /* Шапка: повертає об'єкт { id елемента: innerHTML } */
  function renderChrome(ctx, data) {
    const L = ctx.lang, C = data.clinic, page = ctx.page;
    const items = nav(ctx, data);
    const menu = items.map((n, gi) => {
      if (n.kids) {
        const active = n.kids.some(k => k[0] === page);
        return '<li class="has-dd"><button class="nav-link' + (active ? " is-active" : "") + '" type="button" aria-expanded="false" aria-controls="dd-' + gi + '">' + esc(n.label) + '<span class="plus" aria-hidden="true">+</span></button><ul class="dd" id="dd-' + gi + '">' + n.kids.map(k => '<li><a href="' + esc(k[0]) + '"' + (page === k[0] ? ' aria-current="page"' : "") + ">" + esc(k[1]) + "</a></li>").join("") + "</ul></li>";
      }
      return '<li><a class="nav-link" href="' + esc(n.href) + '"' + (page === n.href ? ' aria-current="page"' : "") + ">" + esc(n.label) + "</a></li>";
    }).join("");
    const phones = '<a href="' + esc(telHref(C.phone)) + '">' + esc(C.phone) + "</a>" + (C.phone2 ? '<br><a href="' + esc(telHref(C.phone2)) + '">' + esc(C.phone2) + "</a>" : "");
    const TG = safeLink(C.telegram), IG = safeLink(C.instagram);
    const year = new Date().getFullYear();
    return {
      utilLeft: ico("pulse") + "<span>" + esc(C.tagline) + "</span>",
      utilRight: langSwitch(ctx) + '<div class="soc">' + socials(C, L) + '</div><a class="btn btn-acc" href="' + BOOK + '">' + esc(t(L, "book")) + "</a>",
      headWrap: '<a class="logo" href="./" aria-label="' + esc(t(L, "toHome")) + '">' + LOGO + WM + '</a><div class="info"><div class="info-item">' + ico("pin") + "<span>" + esc(C.address) + '</span></div><div class="info-item">' + ico("phone") + "<span>" + phones + '</span></div><div class="info-item">' + ico("clock") + "<span>" + esc(C.hoursShort) + "</span></div></div>",
      menu,
      footer: '<div class="wrap"><div class="foot-top"><div class="brand"><a class="logo" href="./" aria-label="' + esc(t(L, "toHome")) + '">' + LOGO + WM + "</a><p>" + esc(C.footerAbout) + "</p>" + '</div><nav aria-label="' + esc(t(L, "footServices")) + '"><span class="k">' + esc(t(L, "footServices")) + "</span>" +
        data.categories.filter(c => c.page).map(c => '<a href="' + esc(c.page) + '">' + esc(tr(c, "name", L)) + "</a>").join("") + '<a href="services.html">' + esc(t(L, "allServices")) + '</a></nav><nav aria-label="' + esc(t(L, "footPatients")) + '"><span class="k">' + esc(t(L, "footPatients")) + '</span><a href="about.html">' + esc(t(L, "about")) + '</a><a href="doctors.html">' + esc(t(L, "doctors")) + '</a><a href="prices.html">' + esc(t(L, "prices")) + '</a><a href="privacy.html">' + esc(t(L, "privacy")) + "</a></nav>" +
        '<div class="col"><span class="k">' + esc(t(L, "contacts")) + "</span><span>" + esc(C.address) + '</span><a href="' + esc(telHref(C.phone)) + '">' + esc(C.phone) + "</a>" + (C.email ? '<a href="mailto:' + esc(C.email) + '">' + esc(C.email) + "</a>" : "") + (TG ? "<a" + ext(TG) + ">Telegram</a>" : "") + (IG ? "<a" + ext(IG) + ">Instagram</a>" : "") + "</div></div>" +
        '<p class="disc">' + esc(C.disclaimer) + '</p><div class="foot-bot"><span>© ' + year + " " + esc(C.name) + '</span><span class="credit">' + esc(t(L, "credit")) + " <b>OrangeDev</b></span></div></div>",
      callbar: '<a class="btn btn-acc" href="' + esc(telHref(C.phone)) + '">' + esc(t(L, "call")) + "</a>" + (TG ? '<a class="btn btn-out"' + ext(TG) + ">Telegram</a>" : '<a class="btn btn-out" href="' + BOOK + '">' + esc(t(L, "bookShort")) + "</a>")
    };
  }

  const initials = name => { const w = String(name || "").replace(/[^\p{L}\s'-]/gu, " ").split(/\s+/).filter(Boolean); return ((w[0] || "?").charAt(0) + (w[1] || "").charAt(0)).toUpperCase(); };
  function doctorCard(d, ctx) {
    const L = ctx.lang, name = tr(d, "name", L), role = tr(d, "role", L), bio = tr(d, "bio", L), edu = tr(d, "edu", L);
    const lines = String(edu || "").split("\n").map(norm).filter(Boolean);
    return '<article class="person" id="' + esc(d.id) + '"><div class="portrait">' + (d.photo ? '<img src="' + esc(ctx.root + d.photo) + '" alt="' + esc(name + (role ? ", " + role : "")) + '" width="600" height="480" loading="lazy" decoding="async">' : '<span class="ini" aria-hidden="true">' + esc(initials(name)) + "</span>") + '</div><div class="pbody"><div><h3>' + esc(name) + "</h3>" + (role ? '<div class="role">' + esc(role) + "</div>" : "") + "</div>" +
      (d.exp != null ? '<span class="badge">' + esc(t(L, "expLabel")(d.exp)) + "</span>" : "") + (bio ? '<p class="bio">' + esc(bio) + "</p>" : "") +
      (lines.length ? "<details><summary>" + esc(t(L, "edu")) + "</summary><ul>" + lines.map(l => "<li>" + esc(l) + "</li>").join("") + "</ul></details>" : "") + "</div></article>";
  }
  function serviceRow(s, ctx) {
    const L = ctx.lang, note = tr(s, "note", L);
    return '<div class="row" id="' + esc(s.id) + '"><div><div class="name">' + esc(tr(s, "name", L)) + "</div>" + (note ? '<div class="note">' + esc(note) + "</div>" : "") + '</div><div class="price' + (s.price == null ? " na" : "") + '">' + (s.price != null && s.priceFrom ? '<small>' + (L === "en" ? "from" : L === "ru" ? "от" : "від") + "</small> " : "") + esc(money(s.price, L)) + '</div><a class="btn btn-out btn-sm" href="' + BOOK + '">' + esc(t(L, "bookShort")) + "</a></div>";
  }
  /* Блоки з даними: <div data-render="…"> */
  function renderBlock(kind, attrs, ctx, data) {
    const L = ctx.lang, C = data.clinic;
    const TG = safeLink(C.telegram), IG = safeLink(C.instagram), MAP = safeLink(C.maps);
    switch (kind) {
      case "doctors": return data.doctors.map(d => doctorCard(d, ctx)).join("");
      case "team-home": { let list = data.doctors.filter(d => d.home); if (!list.length) list = data.doctors.slice(0, 3); return list.slice(0, 4).map(d => doctorCard(d, ctx)).join(""); }
      case "services": { const list = data.services.filter(s => s.cat === attrs.cat); return list.length ? list.map(s => serviceRow(s, ctx)).join("") : '<p class="rows-empty">' + esc(t(L, "noServices")) + "</p>"; }
      case "prices": return data.categories.map(c => { const list = data.services.filter(s => s.cat === c.id); if (!list.length) return ""; return '<section class="group" id="c-' + esc(c.id) + '"><h2>' + esc(tr(c, "name", L)) + '</h2><div class="rows">' + list.map(s => serviceRow(s, ctx)).join("") + "</div></section>"; }).join("");
      case "strip": return '<a class="strip-card"' + (MAP ? ext(MAP) : ' href="contacts.html"') + ">" + ico("pin", "strip-i") + "<div><small>" + esc(t(L, "address")) + "</small><b>" + esc(C.address) + '</b></div></a><a class="strip-card" href="' + esc(telHref(C.phone)) + '">' + ico("phone", "strip-i") + "<div><small>" + esc(t(L, "phone")) + "</small><b>" + esc(C.phone) + '</b></div></a><a class="strip-card" href="contacts.html">' + ico("clock", "strip-i") + "<div><small>" + esc(t(L, "hoursShort")) + "</small><b>" + esc(C.hoursShort) + "</b></div></a>";
      case "contact-list": return '<div class="c-item">' + ico("phone") + "<div><small>" + esc(t(L, "phone")) + '</small><a href="' + esc(telHref(C.phone)) + '">' + esc(C.phone) + "</a>" + (C.phone2 ? '<br><a href="' + esc(telHref(C.phone2)) + '">' + esc(C.phone2) + "</a>" : "") + "</div></div>" +
        (C.email ? '<div class="c-item">' + ico("mail") + "<div><small>" + esc(t(L, "email")) + '</small><a href="mailto:' + esc(C.email) + '">' + esc(C.email) + "</a></div></div>" : "") +
        '<div class="c-item">' + ico("pin") + "<div><small>" + esc(t(L, "address")) + "</small><span>" + esc(C.address) + "</span>" + (MAP ? '<a class="c-map"' + ext(MAP) + ">" + ico("map") + esc(t(L, "map")) + "</a>" : "") + "</div></div>" +
        '<div class="c-item">' + ico("clock") + "<div><small>" + esc(t(L, "hours")) + '</small><dl class="hours">' + C.hours.map(r => "<dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd>").join("") + "</dl></div></div>";
      case "book": return '<div><h2 id="zapys-h">' + esc(t(L, "bookTitle")) + '</h2><p class="book-lead">' + esc(t(L, "bookLead")) + '</p></div><div class="book-links"><a class="book-link book-call" href="' + esc(telHref(C.phone)) + '">' + ico("phone") + "<span><b>" + esc(t(L, "call")) + "</b><small>" + esc(C.phone) + "</small></span></a>" +
        (TG ? '<a class="book-link"' + ext(TG) + ">" + ico("tg") + "<span><b>Telegram</b><small>" + esc(t(L, "tgSub")) + "</small></span></a>" : "") + (IG ? '<a class="book-link"' + ext(IG) + ">" + ico("ig") + "<span><b>Instagram</b><small>" + esc(t(L, "igSub")) + "</small></span></a>" : "") + "</div>";
      case "side": return "<h3>" + esc(t(L, "sideTitle")) + "</h3><p>" + esc(t(L, "sideText")) + '</p><a class="phone" href="' + esc(telHref(C.phone)) + '">' + esc(C.phone) + '</a><a class="btn btn-acc" href="' + BOOK + '">' + esc(t(L, "howToBook")) + "</a>";
      case "about-facts": return "<dt>" + esc(t(L, "address")) + "</dt><dd>" + esc(C.address) + "</dd><dt>" + esc(t(L, "phone")) + '</dt><dd><a href="' + esc(telHref(C.phone)) + '">' + esc(C.phone) + "</a></dd><dt>" + esc(t(L, "hoursShort")) + "</dt><dd>" + esc(C.hoursShort) + "</dd>";
      default: return "";
    }
  }
  /* Застосувати все до документа (doc — DOM у браузері або linkedom під час збирання) */
  function renderPage(doc, ctx, content) {
    const data = { clinic: clinicFrom(content.values, ctx.lang), categories: content.categories, services: content.services, doctors: content.doctors };
    const ch = renderChrome(ctx, data);
    Object.keys(ch).forEach(id => { const e = doc.getElementById(id); if (e) e.innerHTML = ch[id]; });
    doc.querySelectorAll("[data-render]").forEach(e => { e.innerHTML = renderBlock(e.getAttribute("data-render"), { cat: e.getAttribute("data-cat") }, ctx, data); });
    return data;
  }
  const pageKey = (lang, page) => (lang === "uk" ? "" : lang + "/") + page;

  return { LANGS, LANG_NAMES, LANG_SHORT, LOCALE, UI, t, plural, FIELDS, BY_KEY, fieldDef, fieldValue, clinicFrom, validateField, parseHours, DEFAULTS, tr, emptyContent, normalize, uid,
    sanitizeInline, EDIT_SEL, EDIT_SKIP, norm, cleanText, cleanMulti, esc, scan, applyTexts, telHref, safeLink, money, ico, renderChrome, renderBlock, renderPage, doctorCard, serviceRow, initials, pageKey, BOOK };
});
