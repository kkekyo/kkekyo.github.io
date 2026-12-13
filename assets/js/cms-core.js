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

  const LANGS = ["uk"];   // мова сайту — лише українська (російську, а 2026-12-13 і англійську версії прибрано за рішенням клініки; старі адреси /ru/ і /en/ переадресовуються)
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
      searchHint: "Введіть щонайменше 2 літери", searchClose: "Закрити пошук", searchKinds: { page: "Сторінка", service: "Послуга", doctor: "Лікар", section: "Розділ", news: "Новина" },
      language: "Мова", toTop: "Вгору", address: "Адреса", phone: "Телефон", email: "E-mail", hours: "Графік роботи", hoursShort: "Графік",
      price: "Уточнюйте", currency: "₴", expLabel: n => "Стаж " + n + " " + plural(n, "рік", "роки", "років"), edu: "Освіта та досвід",
      telegram: "Telegram", tgSub: "Написати в Telegram", instagram: "Instagram", igSub: "Написати в Direct", facebook: "Facebook", map: "Відкрити на карті",
      sideTitle: "Записатися", sideText: "Зателефонуйте або напишіть нам у Telegram чи Instagram — підберемо зручний час.", howToBook: "Як записатися",
      bookTitle: "Записатися на прийом", bookLead: "Зателефонуйте або напишіть нам у месенджер — підберемо зручний час і лікаря.",
      noServices: "Перелік послуг уточнюйте за телефоном.", credit: "Designed by", footPatients: "Пацієнтам", footServices: "Послуги",
      news: "Новини", allNews: "Усі новини", readMore: "Читати далі", newsEmpty: "Новин поки немає. Зазирніть пізніше або підпишіться на наш Instagram.",
      newsHomeLead: "Події клініки, акції та корисні поради від наших лікарів.", related: "Читайте також", share: "Поділитися", copyLink: "Скопіювати посилання", copied: "Посилання скопійовано",
      readTime: n => n + " хв читання", showMore: "Показати ще", all: "Усі", found: n => "Знайдено: " + n, nothing: "Нічого не знайдено. Змініть фільтр або пошуковий запит.", resetFilter: "Скинути фільтр",
      findDoctor: "Ім'я лікаря або спеціальність", findService: "Назва послуги", byField: "Фахівці за галузями", byCat: "Напрями", details: "Детальніше", bookDoctor: "Записатися до лікаря",
      since: y => "Практикує з " + y + " року", specialty: "Спеціальність", field: "Галузь", qual: "Кваліфікація", experience: "Досвід", aboutDoctor: "Про лікаря", servicesPrices: "Послуги та ціни",
      cost: "Вартість", duration: "Тривалість", svcAbout: "Про послугу", prep: "Як підготуватися", prepNote: "Якщо маєте сумніви щодо підготовки, зателефонуйте нам — підкажемо.", whoDoes: "Лікарі, які надають послугу", similar: "Схожі послуги", otherCats: "Інші напрями", catDoctors: "Лікарі напряму", catLead: "Послуги напряму «{0}» та їхня вартість.",
      catalog: "Каталог послуг", catalogLead: "Оберіть напрям або знайдіть послугу за назвою.", backNews: "До всіх новин", allDoctors: "Усі лікарі", onRequest: "Ціну уточнюйте за телефоном"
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
      searchHint: "Type at least 2 letters", searchClose: "Close search", searchKinds: { page: "Page", service: "Service", doctor: "Doctor", section: "Section", news: "News" },
      language: "Language", toTop: "Back to top", address: "Address", phone: "Phone", email: "E-mail", hours: "Opening hours", hoursShort: "Hours",
      price: "On request", currency: "UAH", expLabel: n => n + (Number(n) === 1 ? " year" : " years") + " of experience", edu: "Education and experience",
      telegram: "Telegram", tgSub: "Message us on Telegram", instagram: "Instagram", igSub: "Message us on Instagram", facebook: "Facebook", map: "Open on the map",
      sideTitle: "Book a visit", sideText: "Call us or message us on Telegram or Instagram — we will find a convenient time.", howToBook: "How to book",
      bookTitle: "Book an appointment", bookLead: "Call us or send a message — we will find a convenient time and the right doctor.",
      noServices: "Please call us for the list of services.", credit: "Designed by", footPatients: "Patients", footServices: "Services",
      news: "News", allNews: "All news", readMore: "Read more", newsEmpty: "No news yet. Check back later or follow us on Instagram.",
      newsHomeLead: "Clinic events, special offers and health tips from our doctors.", related: "Read also", share: "Share", copyLink: "Copy link", copied: "Link copied",
      readTime: n => n + " min read", showMore: "Show more", all: "All", found: n => "Found: " + n, nothing: "Nothing found. Try another filter or search term.", resetFilter: "Reset filter",
      findDoctor: "Doctor's name or specialty", findService: "Service name", byField: "Specialists by field", byCat: "Areas", details: "Learn more", bookDoctor: "Book this doctor",
      since: y => "Practising since " + y, specialty: "Specialty", field: "Field", qual: "Qualification", experience: "Experience", aboutDoctor: "About the doctor", servicesPrices: "Services and prices",
      cost: "Price", duration: "Duration", svcAbout: "About the service", prep: "How to prepare", prepNote: "If you are unsure how to prepare, give us a call and we will help.", whoDoes: "Doctors who provide this service", similar: "Similar services", otherCats: "Other areas", catDoctors: "Doctors in this area", catLead: "{0}: services and prices.",
      catalog: "Service catalogue", catalogLead: "Choose an area or find a service by name.", backNews: "All news", allDoctors: "All doctors", onRequest: "Please call us for the price"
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
    { key: "clinic.hours_short", prop: "hoursShort", tr: true, label: "Графік коротко (шапка, головна)", type: "text", max: 80, def: { uk: "Пн – Сб: 08:00 – 20:00", ru: "Пн – Сб: 08:00 – 20:00", en: "Mon – Sat: 08:00 – 20:00" } },
    { key: "clinic.hours", prop: "hours", tr: true, label: "Графік по днях (рядок = «День | години»)", type: "hours", max: 400, def: { uk: "Пн – Пт | 08:00 – 20:00\nСубота | 09:00 – 16:00\nНеділя | вихідний", ru: "Пн – Пт | 08:00 – 20:00\nСуббота | 09:00 – 16:00\nВоскресенье | выходной", en: "Mon – Fri | 08:00 – 20:00\nSaturday | 09:00 – 16:00\nSunday | closed" } },
    { key: "clinic.telegram", prop: "telegram", label: "Telegram (посилання, наприклад https://t.me/нік)", type: "url", max: 200, def: "" },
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
    newsCats: [
      { id: "klinika", page: null, name: "Новини клініки", i18n: { en: { name: "Clinic news" } } },
      { id: "porady", page: null, name: "Корисно знати", i18n: { en: { name: "Health tips" } } },
      { id: "aktsii", page: null, name: "Акції", i18n: { en: { name: "Special offers" } } }
    ],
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
  // Переклад поля; заглушку перекладу («[FULL NAME]») не показуємо, якщо українське поле вже заповнене
  const isStub = v => /^\s*\[/.test(String(v || ""));
  const tr = (item, k, lang) => { if (lang !== "uk" && item && item.i18n && item.i18n[lang] && typeof item.i18n[lang][k] === "string" && item.i18n[lang][k].trim() && !(isStub(item.i18n[lang][k]) && item[k] && !isStub(item[k]))) return item.i18n[lang][k]; return item ? item[k] : ""; };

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
    return { id: c.id, page: typeof c.page === "string" && /^[a-z0-9-]{1,40}\.html$/.test(c.page) ? c.page : null, slug: slugOf(c.slug), name: str(c.name, 80) || c.id, img: imgOf(c.img, "categories"), i18n: normI18n(c.i18n, ["name"], { name: 80 }) };
  }
  const IMG_DIR_RE = dir => new RegExp("^assets/img/" + dir + "/[a-z0-9-]{1,80}\\.(webp|jpg|jpeg|png)$");
  const imgOf = (v, dir) => (typeof v === "string" && IMG_DIR_RE(dir).test(v) ? v : "");
  const slugOf = v => (typeof v === "string" && /^[a-z0-9](?:[a-z0-9-]{0,78}[a-z0-9])?$/.test(v) ? v : "");
  const THIS_YEAR = new Date().getFullYear();
  function normService(s) {
    if (!s || !ID_RE.test(s.id || "") || typeof s.name !== "string" || !s.name.trim()) return null;
    const p = s.price === null || s.price === "" || s.price === undefined ? null : Number(s.price);
    return { id: s.id, cat: str(s.cat, 40), name: str(s.name, 160), note: str(s.note, 200), price: p === null || !isFinite(p) || p < 0 ? null : Math.round(p), priceFrom: !!s.priceFrom,
      slug: slugOf(s.slug), img: imgOf(s.img, "services"), dur: str(s.dur, 60), desc: str(s.desc, 60000), prep: str(s.prep, 60000),
      i18n: normI18n(s.i18n, ["name", "note", "dur", "desc", "prep"], { name: 160, note: 200, dur: 60, desc: 60000, prep: 60000 }) };
  }
  /* Власні ціни лікаря: { "<id послуги>": грн }. Немає запису — діє ціна з прайсу (services[].price). */
  function normPrices(v) {
    const o = {};
    if (v && typeof v === "object" && !Array.isArray(v)) Object.keys(v).slice(0, 200).forEach(k => { const n = v[k] === null || v[k] === "" ? NaN : Number(v[k]); if (ID_RE.test(k) && isFinite(n) && n >= 0) o[k] = Math.round(n); });
    return o;
  }
  function normDoctor(d) {
    if (!d || !ID_RE.test(d.id || "") || typeof d.name !== "string" || !d.name.trim()) return null;
    const e = d.exp === null || d.exp === "" || d.exp === undefined ? null : Number(d.exp);
    const y = d.since === null || d.since === "" || d.since === undefined ? null : Number(d.since);
    const photo = imgOf(d.photo, "doctors");
    return { id: d.id, slug: slugOf(d.slug), name: str(d.name, 120), role: str(d.role, 80), spec: str(d.spec, 60), qual: str(d.qual, 160),
      since: y === null || !isFinite(y) || y < 1950 || y > THIS_YEAR ? null : Math.round(y),
      exp: e === null || !isFinite(e) || e < 0 || e > 80 ? null : Math.round(e), bio: str(d.bio, 1500), edu: str(d.edu, 2000), photo, home: !!d.home,
      services: Array.isArray(d.services) ? d.services.filter(x => typeof x === "string" && ID_RE.test(x)).slice(0, 200) : [],
      prices: normPrices(d.prices),
      i18n: normI18n(d.i18n, ["name", "role", "spec", "qual", "bio", "edu"], { name: 120, role: 80, spec: 60, qual: 160, bio: 1500, edu: 2000 }) };
  }
  function normNews(n) {
    if (!n || !ID_RE.test(n.id || "") || typeof n.title !== "string" || !n.title.trim()) return null;
    return { id: n.id, slug: slugOf(n.slug), title: str(n.title, 200), date: typeof n.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(n.date) ? n.date : "",
      cat: str(n.cat, 40), excerpt: str(n.excerpt, 400), cover: imgOf(n.cover, "news"), body: str(n.body, 100000), draft: !!n.draft,
      i18n: normI18n(n.i18n, ["title", "excerpt", "body"], { title: 200, excerpt: 400, body: 100000 }) };
  }
  function emptyContent() { return { version: 2, rev: 0, updated: "", values: {}, texts: {}, seo: {}, categories: clone(DEFAULTS.categories), services: clone(DEFAULTS.services), doctors: clone(DEFAULTS.doctors), newsCats: clone(DEFAULTS.newsCats), news: [] }; }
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
    if (Array.isArray(c.newsCats)) { const a = c.newsCats.map(normCategory).filter(Boolean); if (a.length) x.newsCats = a.map(k => Object.assign(k, { page: null })); }
    if (Array.isArray(c.news)) x.news = c.news.map(normNews).filter(Boolean);
    const cats = new Set(x.categories.map(k => k.id));
    x.services = x.services.filter(s => cats.has(s.cat));
    const sids = new Set(x.services.map(k => k.id));
    x.doctors.forEach(d => { d.services = d.services.filter(id => sids.has(id)); Object.keys(d.prices).forEach(k => { if (d.services.indexOf(k) < 0) delete d.prices[k]; }); });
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

  /* ---------- Адреси сторінок: транслітерація (офіційна українська, КМУ 2010) ---------- */
  const TL = { а: "a", б: "b", в: "v", г: "h", ґ: "g", д: "d", е: "e", є: "ie", ж: "zh", з: "z", и: "y", і: "i", ї: "i", й: "i", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "kh", ц: "ts", ч: "ch", ш: "sh", щ: "shch", ь: "", ю: "iu", я: "ia", ё: "e", ы: "y", э: "e", ъ: "" };
  const TL_START = { є: "ye", ї: "yi", й: "y", ю: "yu", я: "ya" };
  function translit(text) {
    return String(text || "").toLowerCase().replace(/[’'ʼ`]/g, "").replace(/зг/g, "zgh").replace(/[\u0400-\u04FF]/g, (ch, i, all) => {
      const start = i === 0 || !/[\u0400-\u04FF]/.test(all.charAt(i - 1));
      return start && TL_START[ch] ? TL_START[ch] : TL[ch] !== undefined ? TL[ch] : "";
    });
  }
  const slugify = text => translit(text).normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 70).replace(/-+$/, "");

  /* ---------- Безпечний HTML статей і описів (редактор Quill у адмінці) ---------- */
  const RICH_MAP = { p: "p", div: "p", h1: "h2", h2: "h2", h3: "h3", h4: "h3", ul: "ul", ol: "ol", li: "li", blockquote: "blockquote", strong: "strong", b: "strong", em: "em", i: "em", u: "u", s: "s", a: "a", br: "br", img: "img" };
  const ASSET_IMG_RE = /^(?:\.\.\/)?(assets\/img\/(?:news|services|doctors)\/[a-z0-9-]{1,80}\.(?:webp|jpe?g|png))$/;
  const attrOf = (raw, name) => { const m = new RegExp("\\s" + name + "\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|([^\\s>]+))", "i").exec(raw || ""); return m ? (m[1] != null ? m[1] : m[2] != null ? m[2] : m[3]).replace(/&amp;/g, "&").replace(/&quot;/g, '"').trim() : ""; };
  const LINK_OK = /^(https:\/\/|http:\/\/|tel:\+?[\d\s()-]+$|mailto:[^\s@]+@[^\s@]+$|#[\w-]+$|(\.\.\/)?(ru\/|en\/)?[a-z0-9-]+\.html(#[\w-]+)?$)/i;
  /* opts.root — префікс шляхів до картинок ("../" для /en/), opts.blob — дозволити blob: (лише попередній перегляд у адмінці) */
  function sanitizeRich(html, opts) {
    opts = opts || {};
    const src = String(html == null ? "" : html)
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/<(script|style|iframe|object|embed|noscript|template|svg|math|textarea|select|button|head|title)\b[\s\S]*?<\/\1\s*>/gi, "")
      .replace(/<(script|style|iframe|object|embed|noscript|template|svg|math)\b[^>]*>/gi, "")
      .replace(/&nbsp;|\u00A0/g, " ");
    const stack = [], out = [];
    src.split(/(<[^>]*>)/g).forEach(part => {
      if (!part) return;
      if (part.charAt(0) !== "<") { out.push(part.replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/&(?!(?:[a-z]+|#\d+|#x[0-9a-f]+);)/gi, "&amp;")); return; }
      const m = /^<(\/?)([a-z][a-z0-9]*)\b([\s\S]*?)\/?>$/i.exec(part); if (!m) return;
      const close = !!m[1], tag = RICH_MAP[m[2].toLowerCase()]; if (!tag) return;
      if (tag === "br") { if (!close) out.push("<br>"); return; }
      if (tag === "img") {
        if (close) return;
        const raw = attrOf(m[3], "src"), alt = attrOf(m[3], "alt"), am = ASSET_IMG_RE.exec(raw);
        const url = am ? (opts.root || "") + am[1] : opts.blob && /^blob:/.test(raw) ? raw : "";
        if (url) out.push('<img src="' + esc(url) + '" alt="' + esc(alt || opts.alt || "") + '" loading="lazy" decoding="async">');
        return;
      }
      if (close) {
        const at = stack.lastIndexOf(tag); if (at < 0) return;
        while (stack.length > at) out.push("</" + stack.pop() + ">");
        return;
      }
      if (tag === "a") {
        const href = attrOf(m[3], "href");
        stack.push("a");
        out.push(LINK_OK.test(href) ? '<a href="' + esc(href) + '"' + (/^https?:/i.test(href) ? ' target="_blank" rel="noopener noreferrer"' : "") + ">" : "<a>");
        return;
      }
      // блок усередині абзацу закриває абзац (як у браузері)
      if (/^(p|h2|h3|ul|ol|blockquote)$/.test(tag)) { const pi = stack.lastIndexOf("p"); if (pi >= 0) while (stack.length > pi) out.push("</" + stack.pop() + ">"); }
      if (tag === "li") { const li = stack.lastIndexOf("li"), list = Math.max(stack.lastIndexOf("ul"), stack.lastIndexOf("ol")); if (li > list) while (stack.length > li) out.push("</" + stack.pop() + ">"); }
      stack.push(tag); out.push("<" + tag + ">");
    });
    while (stack.length) out.push("</" + stack.pop() + ">");
    return out.join("")
      .replace(/<(p|h2|h3|li|blockquote|strong|em|u|s)>\s*<\/\1>/g, "")
      .replace(/(<p><br><\/p>\s*){2,}/g, "<p><br></p>")
      .replace(/^(\s*<p><br><\/p>)+|(<p><br><\/p>\s*)+$/g, "")
      .trim();
  }
  const plainText = html => norm(String(html || "").replace(/<br\s*\/?>/gi, " ").replace(/<\/(p|h\d|li|blockquote)>/gi, " ").replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'"));
  const isEmptyRich = html => !plainText(html) && !/<img\b/i.test(String(html || ""));
  const clipText = (s, n) => { s = norm(s); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s; };
  const richImages = html => { const out = []; String(html || "").replace(/<img\b[^>]*>/gi, t => { const m = ASSET_IMG_RE.exec(attrOf(t, "src")); if (m) out.push(m[1]); return t; }); return out; };

  /* ---------- Дати ---------- */
  const MONTHS = { uk: ["січня", "лютого", "березня", "квітня", "травня", "червня", "липня", "серпня", "вересня", "жовтня", "листопада", "грудня"], en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"] };
  function fmtDate(iso, lang) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ""); if (!m) return "";
    const d = Number(m[3]), mo = Number(m[2]) - 1, y = m[1];
    return lang === "en" ? MONTHS.en[mo] + " " + d + ", " + y : d + " " + MONTHS.uk[mo] + " " + y;
  }
  const todayISO = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };

  /* ---------- Згенеровані сторінки: новини, лікарі, послуги ---------- */
  const GEN_PREFIX = { news: "novyny-", doctor: "likar-", service: "posluha-", category: "napriam-" };
  const GEN_PARENT = { news: "news.html", doctor: "doctors.html", service: "services.html", category: "services.html" };
  const hasServicePage = s => !isEmptyRich(s.desc) || !isEmptyRich(s.prep);
  const newsSorted = list => list.filter(n => !n.draft).map((n, i) => [n, i]).sort((a, b) => (b[0].date || "").localeCompare(a[0].date || "") || a[1] - b[1]).map(x => x[0]);
  /* { kind, id, file, item } для кожної сторінки; адреса = префікс + slug (стабільний, зберігається в записі) */
  function genPages(content) {
    const out = [];
    const add = (kind, list, title) => {
      const used = new Set();
      list.forEach(item => {
        let base = item.slug || slugify(title(item)) || item.id, slug = base, k = 2;
        while (used.has(slug)) slug = base + "-" + (k++);
        used.add(slug);
        out.push({ kind, id: item.id, file: GEN_PREFIX[kind] + slug + ".html", parent: GEN_PARENT[kind], item });
      });
    };
    add("news", newsSorted(content.news || []), n => n.title);
    add("doctor", content.doctors || [], d => d.name);
    add("service", (content.services || []).filter(hasServicePage), s => s.name);
    // напрями, додані в адмінці (без власної HTML-сторінки), отримують згенеровану сторінку, щойно в них є хоч одна послуга
    const used = new Set((content.services || []).map(s => s.cat));
    add("category", (content.categories || []).filter(c => !c.page && used.has(c.id)), c => c.name);
    return out;
  }
  function linksOf(content) {
    const L = { news: {}, doctor: {}, service: {}, category: {} };
    (content.categories || []).forEach(c => { if (c.page) L.category[c.id] = c.page; });
    genPages(content).forEach(g => { L[g.kind][g.id] = g.file; });
    return L;
  }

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
  /* Логотип клініки (знак + «Sava Medical»), вирізаний з офіційного зображення; у підвалі — білий варіант */
  /* Логотип у WebP (у 2–3 рази легший за PNG); PNG-оригінали лишаються в assets/img для schema.org і як майстер-копії */
  const logoImg = (ctx, f, lazy) => '<img class="logo-img" src="' + esc(ctx.root + "assets/img/" + f) + '" alt="Sava Medical" width="464" height="144" decoding="async"' + (lazy ? ' loading="lazy"' : ' fetchpriority="high"') + ">";
  const BOOK = "contacts.html#zapys";
  const ext = u => ' href="' + esc(u) + '" target="_blank" rel="noopener noreferrer"';
  const money = (n, lang) => (n == null || n === "" ? t(lang, "price") : Number(n).toLocaleString("uk-UA").replace(/ | /g, " ") + " " + t(lang, "currency"));
  /* Ціна послуги в конкретного лікаря: його власна, а якщо не задана — з прайсу */
  const docPrice = (s, d) => (d && d.prices && d.prices[s.id] != null ? d.prices[s.id] : s.price);
  const docsOf = (s, data) => ((data && data.doctors) || []).filter(d => d.services.indexOf(s.id) >= 0);
  /* Що показати пацієнту: у лікаря — його ціна; загалом — мінімальна серед лікарів, які надають послугу («від», якщо ціни різні) */
  function priceOf(s, data, d) {
    if (d) return { price: docPrice(s, d), from: !!s.priceFrom, vary: false };
    const vals = docsOf(s, data).map(x => docPrice(s, x)).filter(v => v != null);
    if (!vals.length) return { price: s.price, from: !!s.priceFrom, vary: false };
    const min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
    return { price: min, max, from: !!s.priceFrom || min !== max, vary: min !== max };
  }
  const fromWord = L => (L === "en" ? "from" : L === "ru" ? "от" : "від");
  const priceHtml = (p, L, req) => (p.price != null && p.from ? "<small>" + fromWord(L) + "</small> " : "") + esc(p.price == null && req ? t(L, "onRequest") : money(p.price, L));
  const priceText = (p, L) => (p.price == null ? "" : (p.from ? fromWord(L) + " " : "") + money(p.price, L));
  const UK_ONLY = ["404.html", "admin.html"];
  const langHref = (ctx, l) => { const p = UK_ONLY.indexOf(ctx.page) >= 0 || ctx.page === "index.html" ? "" : ctx.page; return (ctx.root + (l === "uk" ? "" : l + "/") + p) || "./"; };

  function nav(ctx, data) {
    const L = ctx.lang;
    const cats = data.categories.filter(c => data.links.category[c.id]);
    return [
      { label: t(L, "about"), href: "about.html" },
      { label: t(L, "services"), kids: cats.map(c => [data.links.category[c.id], tr(c, "name", L)]).concat([["services.html", t(L, "allServices")]]) },
      { label: t(L, "doctors"), href: "doctors.html" },
      { label: t(L, "prices"), href: "prices.html" },
      { label: t(L, "news"), href: "news.html" },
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
    const L = ctx.lang, C = data.clinic, page = ctx.navPage || ctx.page;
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
      utilRight: (LANGS.length > 1 ? langSwitch(ctx) : "") + '<div class="soc">' + socials(C, L) + '</div><a class="btn btn-acc" href="' + BOOK + '">' + esc(t(L, "book")) + "</a>",
      headWrap: '<a class="logo" href="./" aria-label="' + esc(t(L, "toHome")) + '">' + logoImg(ctx, "logo.webp") + '</a><div class="info"><div class="info-item">' + ico("pin") + "<span>" + esc(C.address) + '</span></div><div class="info-item">' + ico("phone") + "<span>" + phones + '</span></div><div class="info-item">' + ico("clock") + "<span>" + esc(C.hoursShort) + "</span></div></div>",
      menu,
      footer: '<div class="wrap"><div class="foot-top"><div class="brand"><a class="logo" href="./" aria-label="' + esc(t(L, "toHome")) + '">' + logoImg(ctx, "logo-white.webp", true) + "</a><p>" + esc(C.footerAbout) + "</p>" + '</div><nav aria-label="' + esc(t(L, "footServices")) + '"><span class="k">' + esc(t(L, "footServices")) + "</span>" +
        data.categories.filter(c => data.links.category[c.id]).map(c => '<a href="' + esc(data.links.category[c.id]) + '">' + esc(tr(c, "name", L)) + "</a>").join("") + '<a href="services.html">' + esc(t(L, "allServices")) + '</a></nav><nav aria-label="' + esc(t(L, "footPatients")) + '"><span class="k">' + esc(t(L, "footPatients")) + '</span><a href="about.html">' + esc(t(L, "about")) + '</a><a href="doctors.html">' + esc(t(L, "doctors")) + '</a><a href="prices.html">' + esc(t(L, "prices")) + '</a><a href="privacy.html">' + esc(t(L, "privacy")) + "</a></nav>" +
        '<div class="col"><span class="k">' + esc(t(L, "contacts")) + "</span><span>" + esc(C.address) + '</span><a href="' + esc(telHref(C.phone)) + '">' + esc(C.phone) + "</a>" + (TG ? "<a" + ext(TG) + ">Telegram</a>" : "") + (IG ? "<a" + ext(IG) + ">Instagram</a>" : "") + "</div></div>" +
        '<p class="disc">' + esc(C.disclaimer) + '</p><div class="foot-bot"><span>© ' + year + " " + esc(C.name) + '</span><span class="credit">' + esc(t(L, "credit")) + ' <a href="https://orangedeveu.github.io/" target="_blank" rel="noopener">OrangeDev</a></span></div></div>',
      callbar: '<a class="btn btn-acc" href="' + esc(telHref(C.phone)) + '">' + esc(t(L, "call")) + "</a>" + (TG ? '<a class="btn btn-out"' + ext(TG) + ">Telegram</a>" : '<a class="btn btn-out" href="' + BOOK + '">' + esc(t(L, "bookShort")) + "</a>")
    };
  }

  const initials = name => { const w = String(name || "").replace(/[^\p{L}\s'-]/gu, " ").split(/\s+/).filter(Boolean); return ((w[0] || "?").charAt(0) + (w[1] || "").charAt(0)).toUpperCase(); };
  const CHEV = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
  const ARROW = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  /* Ілюстрації напрямів (коли в послуги немає фото) */
  const CAT_ART = {
    konsultaciyi: ["#0B3A8F", "#2D7CF0", '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>'],
    nevrologiya: ["#12408F", "#3B8CF0", '<path d="M12 4v16M9 5a3 3 0 0 0-3 3 3 3 0 0 0-1.5 4A3 3 0 0 0 6 17a3 3 0 0 0 3 2M15 5a3 3 0 0 1 3 3 3 3 0 0 1 1.5 4A3 3 0 0 1 18 17a3 3 0 0 1-3 2"/>'],
    neyrokhirurhiya: ["#0B2F7A", "#2A6FDB", '<path d="M12 3v18M8.5 6h7M8 10h8M8 14h8M8.5 18h7"/>'],
    diahnostyka: ["#0E5A9C", "#35B2E8", '<path d="M3 12h4l2-6 4 12 2-6h6"/>'],
    laboratoriya: ["#163E8C", "#6A8CF5", '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/>'],
    all: ["#1D3F9C", "#4F86F7", '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>']
  };
  const art = catId => { const a = CAT_ART[catId] || ["#123B8A", "#3F7FE8", '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>']; return { style: "--c1:" + a[0] + ";--c2:" + a[1], svg: '<svg class="art" viewBox="0 0 24 24" aria-hidden="true">' + a[2] + "</svg>" }; };
  const NEWS_ART = '<svg class="art" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 9h6M7 12h10M7 15h8"/></svg>';
  const vt = (p, id) => ' style="view-transition-name:vt-' + p + "-" + esc(id) + '"';
  const qAttr = parts => esc(parts.filter(Boolean).join(" ").toLowerCase());
  const expText = (d, L) => (d.since ? t(L, "since")(d.since) : d.exp != null ? t(L, "expLabel")(d.exp) : "");
  const specOf = (d, L) => tr(d, "spec", L) || tr(d, "role", L);
  const catName = (list, id, L) => { const c = list.find(x => x.id === id); return c ? tr(c, "name", L) : ""; };
  const readMin = html => Math.max(1, Math.round(plainText(html).split(" ").filter(Boolean).length / 180));

  /* фільтр: пошук + «чіпси»; без JS показується все */
  function filterUI(o) {
    const chips = o.chips.length > 1 ? '<div class="chips" role="group" aria-label="' + esc(o.chipsLabel) + '"><button class="chip" type="button" data-f="*" aria-pressed="true">' + esc(o.allLabel) + " <span>" + o.total + "</span></button>" +
      o.chips.map(c => '<button class="chip" type="button" data-f="' + esc(c[0]) + '" aria-pressed="false">' + esc(c[1]) + " <span>" + c[2] + "</span></button>").join("") + "</div>" : "";
    const q = o.searchPh ? '<label class="flt-q">' + ico("search") + '<input type="search" data-flt-q placeholder="' + esc(o.searchPh) + '" aria-label="' + esc(o.searchPh) + '" autocomplete="off" enterkeyhint="search"></label>' : "";
    return '<div class="flt" data-flt data-size="' + (o.size || 0) + '"' + (o.param ? ' data-param="' + esc(o.param) + '"' : "") + ">" + (q || chips ? '<div class="flt-bar">' + q + chips + "</div>" : "") +
      '<p class="flt-count" data-flt-count aria-live="polite" hidden></p><div class="' + o.listClass + '" data-flt-list>' + o.items + "</div>" +
      '<div class="flt-empty" data-flt-empty hidden><p>' + esc(t(o.L, "nothing")) + '</p><button class="btn btn-out btn-sm" type="button" data-flt-reset>' + esc(t(o.L, "resetFilter")) + "</button></div>" +
      (o.size ? '<div class="flt-more" data-flt-morewrap hidden><button class="btn btn-out" type="button" data-flt-more>' + esc(t(o.L, "showMore")) + "</button></div>" : "") + "</div>";
  }
  const countBy = (items, key) => { const m = new Map(); items.forEach(x => { const k = key(x); if (!k[0]) return; const v = m.get(k[0]) || [k[0], k[1], 0]; v[2]++; m.set(k[0], v); }); return Array.from(m.values()); };

  function doctorCard(d, ctx, data) {
    const L = ctx.lang, name = tr(d, "name", L), role = tr(d, "role", L), bio = tr(d, "bio", L), href = data.links.doctor[d.id], exp = expText(d, L), sp = specOf(d, L);
    const img = d.photo ? '<img src="' + esc(ctx.root + d.photo) + '" alt="' + esc(name + (role ? ", " + role : "")) + '" width="600" height="480" loading="lazy" decoding="async">' : '<span class="ini" aria-hidden="true">' + esc(initials(name)) + "</span>";
    return '<article class="person" id="' + esc(d.id) + '" data-flt-item data-cat="' + esc(slugify(specOf(d, "uk"))) + '" data-q="' + qAttr([name, role, sp]) + '">' +
      (href ? '<a class="portrait" href="' + esc(href) + '" tabindex="-1" aria-hidden="true"' + vt("d", d.id) + ">" + img + "</a>" : '<div class="portrait">' + img + "</div>") +
      '<div class="pbody"><div><h3>' + (href ? '<a class="plink" href="' + esc(href) + '">' + esc(name) + "</a>" : esc(name)) + "</h3>" + (role ? '<div class="role">' + esc(role) + "</div>" : "") + "</div>" +
      (exp ? '<span class="badge">' + esc(exp) + "</span>" : "") + (bio && !/^\[/.test(bio) ? '<p class="bio">' + esc(clipText(bio, 160)) + "</p>" : "") +
      '<div class="pacts">' + (href ? '<a class="btn btn-blue btn-sm" href="' + esc(href) + '">' + esc(t(L, "details")) + "</a>" : "") + '<a class="btn btn-out btn-sm" href="' + BOOK + '">' + esc(t(L, "bookShort")) + "</a></div></div></article>";
  }
  function serviceRow(s, ctx, data, doc) {
    const L = ctx.lang, note = tr(s, "note", L), href = data && data.links.service[s.id], p = priceOf(s, data, doc);
    return '<div class="row" id="' + esc(s.id) + '"><div><div class="name">' + (href ? '<a href="' + esc(href) + '">' + esc(tr(s, "name", L)) + "</a>" : esc(tr(s, "name", L))) + "</div>" + (note ? '<div class="note">' + esc(note) + "</div>" : "") + '</div><div class="price' + (p.price == null ? " na" : "") + '">' + priceHtml(p, L) + '</div><a class="btn btn-out btn-sm" href="' + BOOK + '">' + esc(t(L, "bookShort")) + "</a></div>";
  }
  const serviceHref = (s, data) => data.links.service[s.id] || (data.links.category[s.cat] || "prices.html") + "#" + s.id;
  function serviceCard(s, ctx, data) {
    const L = ctx.lang, a = art(s.cat), href = serviceHref(s, data), note = tr(s, "note", L), p = priceOf(s, data);
    return '<article class="scard" data-flt-item data-cat="' + esc(s.cat) + '" data-q="' + qAttr([tr(s, "name", L), note, catName(data.categories, s.cat, L)]) + '">' +
      (s.img ? '<div class="scard-img"><img src="' + esc(ctx.root + s.img) + '" alt="" width="800" height="500" loading="lazy" decoding="async"></div>' : "") +
      '<div class="scard-b"><div class="scard-h">' + (s.img ? "" : '<span class="scard-ic" style="' + a.style + '">' + a.svg + "</span>") + '<span class="tag">' + esc(catName(data.categories, s.cat, L)) + '</span></div><h3><a href="' + esc(href) + '">' + esc(tr(s, "name", L)) + "</a></h3>" + (note ? "<p>" + esc(note) + "</p>" : "") +
      '<div class="scard-f"><span class="price' + (p.price == null ? " na" : "") + '">' + priceHtml(p, L) + '</span><span class="more">' + esc(t(L, "details")) + ARROW + "</span></div></div></article>";
  }
  function newsCard(n, ctx, data) {
    const L = ctx.lang, href = data.links.news[n.id] || "news.html", ex = tr(n, "excerpt", L) || clipText(plainText(tr(n, "body", L)), 170);
    return '<article class="ncard" data-flt-item data-cat="' + esc(n.cat) + '" data-q="' + qAttr([tr(n, "title", L), ex]) + '">' +
      '<div class="ncard-img"' + vt("n", n.id) + ">" + (n.cover ? '<img src="' + esc(ctx.root + n.cover) + '" alt="" width="800" height="500" loading="lazy" decoding="async">' : NEWS_ART) + "</div>" +
      '<div class="ncard-b"><div class="meta">' + (n.date ? '<time datetime="' + esc(n.date) + '">' + esc(fmtDate(n.date, L)) + "</time>" : "") + (n.cat ? '<span class="tag">' + esc(catName(data.newsCats, n.cat, L)) + "</span>" : "") + "</div>" +
      '<h3><a href="' + esc(href) + '">' + esc(tr(n, "title", L)) + "</a></h3>" + (ex ? "<p>" + esc(ex) + "</p>" : "") + '<span class="more">' + esc(t(L, "readMore")) + ARROW + "</span></div></article>";
  }
  function crumbs(ctx, items, cur) {
    return '<nav class="crumbs" aria-label="Навігація"><a href="./">' + esc(t(ctx.lang, "home")) + "</a>" + items.map(i => CHEV + '<a href="' + esc(i[0]) + '">' + esc(i[1]) + "</a>").join("") + CHEV + "<b>" + esc(clipText(cur, 60)) + "</b></nav>";
  }
  const shareBar = L => '<div class="share" data-share hidden><span>' + esc(t(L, "share")) + ':</span><a class="share-b" data-net="tg" target="_blank" rel="noopener noreferrer" aria-label="Telegram">' + ico("tg") + '</a><a class="share-b" data-net="fb" target="_blank" rel="noopener noreferrer" aria-label="Facebook">' + ico("fb") +
    '</a><button class="share-b" type="button" data-net="copy" data-done="' + esc(t(L, "copied")) + '">' + '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg><span>' + esc(t(L, "copyLink")) + "</span></button></div>";

  function genBanner(ctx, data) {
    const L = ctx.lang, it = ctx.item;
    if (ctx.kind === "news") return "<h1>" + esc(tr(it, "title", L)) + "</h1>" + crumbs(ctx, [["news.html", t(L, "news")]], tr(it, "title", L));
    if (ctx.kind === "doctor") return "<h1>" + esc(tr(it, "name", L)) + "</h1>" + crumbs(ctx, [["doctors.html", t(L, "doctors")]], tr(it, "name", L));
    if (ctx.kind === "category") return "<h1>" + esc(tr(it, "name", L)) + "</h1>" + crumbs(ctx, [["services.html", t(L, "services")]], tr(it, "name", L));
    const c = data.categories.find(x => x.id === it.cat), ch = c && data.links.category[c.id];
    return "<h1>" + esc(tr(it, "name", L)) + "</h1>" + crumbs(ctx, [["services.html", t(L, "services")]].concat(ch ? [[ch, tr(c, "name", L)]] : []), tr(it, "name", L));
  }
  function newsArticle(ctx, data) {
    const L = ctx.lang, n = ctx.item, body = sanitizeRich(tr(n, "body", L), { root: ctx.root, alt: tr(n, "title", L) }), ex = tr(n, "excerpt", L);
    const all = newsSorted(data.news).filter(x => x.id !== n.id);
    const rel = all.filter(x => x.cat && x.cat === n.cat).concat(all.filter(x => !x.cat || x.cat !== n.cat)).slice(0, 3);
    return '<div class="detail"><article class="detail-main art">' +
      '<div class="meta">' + (n.date ? '<time datetime="' + esc(n.date) + '">' + esc(fmtDate(n.date, L)) + "</time>" : "") + (n.cat ? '<span class="tag">' + esc(catName(data.newsCats, n.cat, L)) + "</span>" : "") + "<span>" + esc(t(L, "readTime")(readMin(body))) + "</span></div>" +
      (ex ? '<p class="lead">' + esc(ex) + "</p>" : "") +
      (n.cover ? '<figure class="art-cover"' + vt("n", n.id) + '><img src="' + esc(ctx.root + n.cover) + '" alt="' + esc(tr(n, "title", L)) + '" width="1600" height="1000" decoding="async" fetchpriority="high"></figure>' : "") +
      '<div class="prose">' + body + "</div>" + shareBar(L) +
      (rel.length ? '<section class="art-rel"><h2>' + esc(t(L, "related")) + '</h2><div class="news-grid news-grid-sm">' + rel.map(x => newsCard(x, ctx, data)).join("") + "</div></section>" : "") +
      '<div><a class="btn btn-out" href="news.html">← ' + esc(t(L, "backNews")) + "</a></div></article>" +
      '<aside class="side">' + renderBlock("side", {}, ctx, data) + "</aside></div>";
  }
  function doctorProfile(ctx, data) {
    const L = ctx.lang, d = ctx.item, name = tr(d, "name", L), role = tr(d, "role", L), bio = tr(d, "bio", L), exp = expText(d, L), spec = tr(d, "spec", L), qual = tr(d, "qual", L), C = data.clinic;
    const lines = String(tr(d, "edu", L) || "").split("\n").map(norm).filter(Boolean);
    const svcs = d.services.map(id => data.services.find(s => s.id === id)).filter(Boolean);
    const facts = [[t(L, "specialty"), role], [t(L, "field"), spec && spec !== role ? spec : ""], [t(L, "qual"), qual], [t(L, "experience"), exp]].filter(f => f[1]);
    return '<div class="profile"><div class="pf-card"><div class="portrait"' + vt("d", d.id) + ">" + (d.photo ? '<img src="' + esc(ctx.root + d.photo) + '" alt="' + esc(name + (role ? ", " + role : "")) + '" width="900" height="720" decoding="async" fetchpriority="high">' : '<span class="ini" aria-hidden="true">' + esc(initials(name)) + "</span>") + "</div>" +
      '<div class="pf-cta"><a class="btn btn-acc" href="' + BOOK + '">' + esc(t(L, "bookDoctor")) + '</a><a class="btn btn-out" href="' + esc(telHref(C.phone)) + '">' + ico("phone") + esc(C.phone) + "</a></div></div>" +
      '<div class="pf-main">' + (facts.length ? '<dl class="pf-facts">' + facts.map(f => "<div><dt>" + esc(f[0]) + "</dt><dd>" + esc(f[1]) + "</dd></div>").join("") + "</dl>" : "") +
      (bio ? '<section><h2>' + esc(t(L, "aboutDoctor")) + '</h2><p class="pf-bio">' + esc(bio).replace(/\n/g, "<br>") + "</p></section>" : "") +
      (lines.length ? '<section><h2>' + esc(t(L, "edu")) + '</h2><ul class="checks">' + lines.map(l => "<li>" + esc(l) + "</li>").join("") + "</ul></section>" : "") +
      (svcs.length ? '<section><h2>' + esc(t(L, "servicesPrices")) + '</h2><div class="rows">' + svcs.map(s => serviceRow(s, ctx, data, d)).join("") + "</div></section>" : "") +
      '<div><a class="btn btn-out" href="doctors.html">← ' + esc(t(L, "allDoctors")) + "</a></div></div></div>";
  }
  function serviceDetail(ctx, data) {
    const L = ctx.lang, s = ctx.item, note = tr(s, "note", L), dur = tr(s, "dur", L), a = art(s.cat);
    const desc = sanitizeRich(tr(s, "desc", L), { root: ctx.root, alt: tr(s, "name", L) }), prep = sanitizeRich(tr(s, "prep", L), { root: ctx.root, alt: tr(s, "name", L) });
    const docs = docsOf(s, data), p = priceOf(s, data);
    const sim = data.services.filter(x => x.cat === s.cat && x.id !== s.id).sort((x, y) => (data.links.service[y.id] ? 1 : 0) - (data.links.service[x.id] ? 1 : 0)).slice(0, 3);
    return '<div class="detail"><div class="detail-main">' +
      '<div class="svc-top">' + '<div class="svc-pic" style="' + a.style + '">' + (s.img ? '<img src="' + esc(ctx.root + s.img) + '" alt="' + esc(tr(s, "name", L)) + '" width="1200" height="750" decoding="async" fetchpriority="high">' : a.svg) + "</div>" +
      '<div class="svc-facts">' + (note ? '<p class="lead">' + esc(note) + "</p>" : "") + '<dl><div><dt>' + esc(t(L, "cost")) + '</dt><dd class="price' + (p.price == null ? " na" : "") + '">' + priceHtml(p, L, true) + "</dd></div>" +
      (dur ? "<div><dt>" + esc(t(L, "duration")) + "</dt><dd>" + esc(dur) + "</dd></div>" : "") + '</dl><a class="btn btn-acc" href="' + BOOK + '">' + esc(t(L, "book")) + "</a></div></div>" +
      (desc ? "<section><h2>" + esc(t(L, "svcAbout")) + '</h2><div class="prose">' + desc + "</div></section>" : "") +
      (prep ? '<section class="prep"><h2>' + esc(t(L, "prep")) + '</h2><div class="prose">' + prep + '</div><div class="callout"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6zM9 12l2 2 4-4"/></svg><p>' + esc(t(L, "prepNote")) + "</p></div></section>" : "") +
      (docs.length ? "<section><h2>" + esc(t(L, "whoDoes")) + '</h2><div class="mini-docs">' + docs.map(d => { const href = data.links.doctor[d.id]; return '<a class="mini-doc" href="' + esc(href) + '"><span class="mini-ph">' + (d.photo ? '<img src="' + esc(ctx.root + d.photo) + '" alt="" width="96" height="96" loading="lazy">' : esc(initials(tr(d, "name", L)))) + "</span><span><b>" + esc(tr(d, "name", L)) + "</b><small>" + esc(tr(d, "role", L)) + "</small>" + (p.vary ? '<em class="mini-pr">' + priceHtml(priceOf(s, data, d), L, true) + "</em>" : "") + "</span></a>"; }).join("") + "</div></section>" : "") +
      (sim.length ? "<section><h2>" + esc(t(L, "similar")) + '</h2><div class="scards scards-sm">' + sim.map(x => serviceCard(x, ctx, data)).join("") + "</div></section>" : "") +
      '</div><aside class="side">' + renderBlock("side", {}, ctx, data) + "</aside></div>";
  }
  /* Напрями (розділи послуг): статичні сторінки service-*.html або згенеровані napriam-*.html */
  const linkedCats = data => data.categories.filter(c => data.links.category[c.id]);
  const sameText = (a, b) => norm(a).toLowerCase() === norm(b).toLowerCase();
  const catDoctors = (c, data) => { const ids = new Set(data.services.filter(s => s.cat === c.id).map(s => s.id)); return data.doctors.filter(d => d.services.some(x => ids.has(x)) || (d.spec && (sameText(d.spec, c.name) || sameText(d.spec, tr(c, "name", "en"))))); };
  const miniDoc = (d, ctx, data) => { const L = ctx.lang, href = data.links.doctor[d.id]; return '<a class="mini-doc" href="' + esc(href) + '"><span class="mini-ph">' + (d.photo ? '<img src="' + esc(ctx.root + d.photo) + '" alt="" width="96" height="96" loading="lazy">' : esc(initials(tr(d, "name", L)))) + "</span><span><b>" + esc(tr(d, "name", L)) + "</b><small>" + esc(tr(d, "role", L)) + "</small></span></a>"; };
  function catGrid(ctx, data, withAll) {
    const L = ctx.lang;
    /* фото напряму (assets/img/categories/*.webp) або, якщо його немає, градієнт з іконкою */
    const card = (href, name, a, img) => '<a class="svc-card" href="' + esc(href) + '"><div class="svc-img' + (img ? " has-photo" : "") + '" style="' + a.style + '">' + (img ? '<img src="' + esc(ctx.root + img) + '" alt="" width="960" height="720" loading="lazy" decoding="async">' : a.svg) + '</div><div class="svc-label">' + esc(name) + "</div></a>";
    return linkedCats(data).map(c => card(data.links.category[c.id], tr(c, "name", L), art(c.id), c.img)).join("") + (withAll ? card("services.html", t(L, "allServices"), art("all")) : "");
  }
  const otherCats = (ctx, data, curId) => linkedCats(data).filter(c => c.id !== curId).map(c => '<a class="btn btn-out btn-sm" href="' + esc(data.links.category[c.id]) + '">' + esc(tr(c, "name", ctx.lang)) + "</a>").join("") + '<a class="btn btn-out btn-sm" href="services.html">' + esc(t(ctx.lang, "allServices")) + "</a>";
  function categoryDetail(ctx, data) {
    const L = ctx.lang, c = ctx.item, name = tr(c, "name", L);
    const list = data.services.filter(s => s.cat === c.id), docs = catDoctors(c, data), others = otherCats(ctx, data, c.id);
    return '<div class="detail"><div class="detail-main">' +
      '<p class="lead">' + esc(t(L, "catLead").replace("{0}", name)) + "</p>" +
      "<h2>" + esc(t(L, "servicesPrices")) + '</h2><div class="rows">' + (list.length ? list.map(s => serviceRow(s, ctx, data)).join("") : '<p class="rows-empty">' + esc(t(L, "noServices")) + "</p>") + "</div>" +
      (docs.length ? "<h2>" + esc(t(L, "catDoctors")) + '</h2><div class="mini-docs">' + docs.map(d => miniDoc(d, ctx, data)).join("") + "</div>" : "") +
      (others ? "<h2>" + esc(t(L, "otherCats")) + '</h2><div class="others">' + others + "</div>" : "") +
      '</div><aside class="side">' + renderBlock("side", {}, ctx, data) + "</aside></div>";
  }
  /* Блоки з даними: <div data-render="…"> */
  function renderBlock(kind, attrs, ctx, data) {
    const L = ctx.lang, C = data.clinic;
    const TG = safeLink(C.telegram), IG = safeLink(C.instagram), MAP = safeLink(C.maps);
    switch (kind) {
      case "doctors": {
        const chips = countBy(data.doctors, d => [slugify(specOf(d, "uk")), specOf(d, L)]);
        return filterUI({ L, items: data.doctors.map(d => doctorCard(d, ctx, data)).join(""), listClass: "team", chips, total: data.doctors.length, chipsLabel: t(L, "byField"), allLabel: t(L, "all"), searchPh: data.doctors.length > 6 ? t(L, "findDoctor") : "", param: "spec" });
      }
      case "team-home": { let list = data.doctors.filter(d => d.home); if (!list.length) list = data.doctors.slice(0, 3); return list.slice(0, 4).map(d => doctorCard(d, ctx, data)).join(""); }
      case "services": { const list = data.services.filter(s => s.cat === attrs.cat); return list.length ? list.map(s => serviceRow(s, ctx, data)).join("") : '<p class="rows-empty">' + esc(t(L, "noServices")) + "</p>"; }
      case "prices": return data.categories.map(c => { const list = data.services.filter(s => s.cat === c.id); if (!list.length) return ""; return '<section class="group" id="c-' + esc(c.id) + '"><h2>' + esc(tr(c, "name", L)) + '</h2><div class="rows">' + list.map(s => serviceRow(s, ctx, data)).join("") + "</div></section>"; }).join("");
      case "services-catalog": {
        const chips = data.categories.map(c => [c.id, tr(c, "name", L), data.services.filter(s => s.cat === c.id).length]).filter(c => c[2]);
        return filterUI({ L, items: data.services.map(s => serviceCard(s, ctx, data)).join(""), listClass: "scards", chips, total: data.services.length, chipsLabel: t(L, "byCat"), allLabel: t(L, "all"), searchPh: t(L, "findService"), size: 12, param: "cat" });
      }
      case "news-list": {
        const list = newsSorted(data.news);
        if (!list.length) return '<div class="flt-empty"><p>' + esc(t(L, "newsEmpty")) + "</p></div>";
        const chips = data.newsCats.map(c => [c.id, tr(c, "name", L), list.filter(n => n.cat === c.id).length]).filter(c => c[2]);
        return filterUI({ L, items: list.map(n => newsCard(n, ctx, data)).join(""), listClass: "news-grid", chips, total: list.length, chipsLabel: t(L, "news"), allLabel: t(L, "allNews"), size: 9, param: "cat" });
      }
      case "news-home": {
        const list = newsSorted(data.news).slice(0, 3); if (!list.length) return "";
        return '<div class="sec-head sec-row"><div><h2>' + esc(t(L, "news")) + "</h2><p>" + esc(t(L, "newsHomeLead")) + '</p></div><a class="btn btn-out" href="news.html">' + esc(t(L, "allNews")) + '</a></div><div class="news-grid">' + list.map(n => newsCard(n, ctx, data)).join("") + "</div>";
      }
      case "gen-banner": return ctx.item ? genBanner(ctx, data) : "";
      case "news-article": return ctx.item ? newsArticle(ctx, data) : "";
      case "doctor-profile": return ctx.item ? doctorProfile(ctx, data) : "";
      case "service-detail": return ctx.item ? serviceDetail(ctx, data) : "";
      case "category-detail": return ctx.item ? categoryDetail(ctx, data) : "";
      case "cat-grid": return catGrid(ctx, data, attrs.all);
      case "other-cats": return otherCats(ctx, data, attrs.cat);
      case "strip": return '<a class="strip-card"' + (MAP ? ext(MAP) : ' href="contacts.html"') + ">" + ico("pin", "strip-i") + "<div><small>" + esc(t(L, "address")) + "</small><b>" + esc(C.address) + '</b></div></a><a class="strip-card" href="' + esc(telHref(C.phone)) + '">' + ico("phone", "strip-i") + "<div><small>" + esc(t(L, "phone")) + "</small><b>" + esc(C.phone) + '</b></div></a><a class="strip-card" href="contacts.html">' + ico("clock", "strip-i") + "<div><small>" + esc(t(L, "hoursShort")) + "</small><b>" + esc(C.hoursShort) + "</b></div></a>";
      case "contact-list": return '<div class="c-item">' + ico("phone") + "<div><small>" + esc(t(L, "phone")) + '</small><a href="' + esc(telHref(C.phone)) + '">' + esc(C.phone) + "</a>" + (C.phone2 ? '<br><a href="' + esc(telHref(C.phone2)) + '">' + esc(C.phone2) + "</a>" : "") + "</div></div>" +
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
    const data = { clinic: clinicFrom(content.values, ctx.lang), categories: content.categories, services: content.services, doctors: content.doctors, news: content.news || [], newsCats: content.newsCats || [], links: linksOf(content) };
    const ch = renderChrome(ctx, data);
    Object.keys(ch).forEach(id => { const e = doc.getElementById(id); if (e) e.innerHTML = ch[id]; });
    doc.querySelectorAll("[data-render]").forEach(e => { e.innerHTML = renderBlock(e.getAttribute("data-render"), { cat: e.getAttribute("data-cat"), all: e.hasAttribute("data-all") }, ctx, data); });
    return data;
  }
  const pageKey = (lang, page) => (lang === "uk" ? "" : lang + "/") + page;

  return { LANGS, LANG_NAMES, LANG_SHORT, LOCALE, UI, t, plural, FIELDS, BY_KEY, fieldDef, fieldValue, clinicFrom, validateField, parseHours, DEFAULTS, tr, emptyContent, normalize, uid,
    sanitizeInline, sanitizeRich, plainText, isEmptyRich, clipText, richImages, translit, slugify, fmtDate, todayISO, genPages, linksOf, newsSorted, hasServicePage, readMin, GEN_PARENT, EDIT_SEL, EDIT_SKIP, norm, cleanText, cleanMulti, esc, scan, applyTexts, telHref, safeLink, money, docPrice, priceOf, priceText, ico, renderChrome, renderBlock, renderPage, doctorCard, serviceRow, initials, pageKey, BOOK };
});
