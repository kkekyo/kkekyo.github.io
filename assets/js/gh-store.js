/* Збереження контенту сайту в репозиторій GitHub (без власного сервера).
   Ключ доступу (fine-grained personal access token з правом Contents: Read and write) зберігається лише в браузері.
   Кожне збереження — один коміт: content/site.json і, за потреби, фото лікарів. Після коміту GitHub Action
   збирає сайт, і зміни з'являються на ньому приблизно за 1–2 хвилини. */
const SavaGH = (() => {
  "use strict";
  const TK = "sava_gh_token";
  const getToken = () => { try { return sessionStorage.getItem(TK) || localStorage.getItem(TK); } catch (e) { return null; } };
  const setToken = (v, remember) => { try { sessionStorage.removeItem(TK); localStorage.removeItem(TK); if (v) (remember ? localStorage : sessionStorage).setItem(TK, v); } catch (e) { /* ignore */ } };
  const setRepo = r => { try { if (r) localStorage.setItem("sava_gh_repo", JSON.stringify(r)); else localStorage.removeItem("sava_gh_repo"); } catch (e) { /* ignore */ } };
  const repo = () => ghRepo();
  const b64enc = str => bytesToB64(new TextEncoder().encode(str));
  const bytesToB64 = b => { let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); };
  const b64dec = s => new TextDecoder().decode(Uint8Array.from(atob(String(s).replace(/\s/g, "")), c => c.charCodeAt(0)));
  const fail = (code, message) => Object.assign(new Error(message), { code });

  async function call(method, url, body) {
    const t = getToken();
    const headers = { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" };
    if (t) headers.Authorization = "Bearer " + t;
    if (body) headers["Content-Type"] = "application/json";
    let r;
    try { r = await fetch("https://api.github.com" + url, { method, headers, body: body ? JSON.stringify(body) : undefined, cache: "no-store", credentials: "omit" }); }
    catch (e) { throw fail("network", "Немає зв'язку з GitHub. Перевірте інтернет — зміни не втрачено, спробуйте ще раз."); }
    let j = null; try { j = await r.json(); } catch (e) { /* ignore */ }
    if (r.ok) return j;
    const msg = j && j.message ? String(j.message) : "";
    if (r.status === 401) throw fail(401, "Ключ доступу недійсний або строк його дії закінчився. Попросіть новий ключ.");
    if (r.status === 403 || r.status === 429) throw fail(r.status, /rate limit/i.test(msg) ? "GitHub тимчасово обмежив кількість запитів. Спробуйте через кілька хвилин." : "Цей ключ не має права змінювати сайт. Потрібен дозвіл «Contents: Read and write» для репозиторію сайту.");
    if (r.status === 404) throw fail(404, "Не вдалося знайти сайт на GitHub. Перевірте: «Власник» — це логін GitHub латиницею, «Репозиторій» — точна назва, і ключ має доступ до цього репозиторію.");
    if (r.status === 409 || r.status === 422) throw fail("conflict", "Репозиторій змінився під час збереження.");
    throw fail(r.status, "Помилка GitHub " + r.status + (msg ? ": " + msg : ""));
  }
  const base = () => {
    const g = repo();
    if (!g.owner || !g.repo) throw fail("config", "Не вказано репозиторій сайту. Відкрийте admin.html і заповніть «Налаштування репозиторію».");
    return "/repos/" + encodeURIComponent(g.owner) + "/" + encodeURIComponent(g.repo);
  };
  const filePath = p => base() + "/contents/" + p.split("/").map(encodeURIComponent).join("/");

  /* Поточний контент прямо з репозиторію (найсвіжіший, навіть якщо сайт ще не оновився) */
  async function load(ref) {
    const g = repo();
    let j;
    try { j = await call("GET", filePath(g.path) + "?ref=" + encodeURIComponent(ref || g.branch)); }
    catch (e) {
      if (e.code !== 404) throw e;
      if (!ref) await call("GET", base());          // репозиторій є, а файлу ще немає — це нормально для нового сайту
      return { content: SavaCore.emptyContent(), sha: null };
    }
    let data; try { data = JSON.parse(b64dec(j.content)); } catch (e) { throw fail("parse", "Файл content/site.json пошкоджено. Зверніться до того, хто налаштовував сайт."); }
    return { sha: j.sha, content: SavaCore.normalize(data) };
  }
  /* Збереження одним комітом. mutate(content) змінює копію контенту й може повернути додаткові файли:
     [{ path, base64 }] — додати/замінити, [{ path, remove: true }] — видалити. */
  async function save(mutate, message) {
    const g = repo(), B = base();
    for (let attempt = 0; attempt < 4; attempt++) {
      const ref = await call("GET", B + "/git/ref/heads/" + encodeURIComponent(g.branch));
      const head = ref.object.sha;
      const commit = await call("GET", B + "/git/commits/" + head);
      const cur = await load(head);
      const next = SavaCore.normalize(JSON.parse(JSON.stringify(cur.content)));
      const files = mutate(next) || [];
      next.rev = (cur.content.rev || 0) + 1; next.updated = new Date().toISOString();
      const tree = [];
      const json = await call("POST", B + "/git/blobs", { content: b64enc(JSON.stringify(next, null, 2) + "\n"), encoding: "base64" });
      tree.push({ path: g.path, mode: "100644", type: "blob", sha: json.sha });
      for (const f of files) {
        if (f.remove) { tree.push({ path: f.path, mode: "100644", type: "blob", sha: null }); continue; }
        const b = await call("POST", B + "/git/blobs", { content: f.base64, encoding: "base64" });
        tree.push({ path: f.path, mode: "100644", type: "blob", sha: b.sha });
      }
      const nt = await call("POST", B + "/git/trees", { base_tree: commit.tree.sha, tree });
      const nc = await call("POST", B + "/git/commits", { message, tree: nt.sha, parents: [head] });
      try { await call("PATCH", B + "/git/refs/heads/" + encodeURIComponent(g.branch), { sha: nc.sha, force: false }); return next; }
      catch (e) { if (e.code !== "conflict") throw e; }
    }
    throw fail("conflict", "Не вдалося зберегти: сайт одночасно змінюють з іншого місця. Оновіть сторінку й спробуйте ще раз.");
  }
  /* Чекаємо, поки оновлений файл з'явиться на самому сайті (GitHub Action усе зібрав і опублікував) */
  async function waitPublished(rev, maxMs) {
    const until = Date.now() + (maxMs || 6 * 60 * 1000);
    while (Date.now() < until) {
      await new Promise(r => setTimeout(r, 8000));
      try { const r = await fetch((typeof ROOT === "string" ? ROOT : "") + DATA.content + "?v=" + Date.now(), { cache: "no-store", credentials: "omit" }); if (r.ok) { const j = await r.json(); if ((j.rev || 0) >= rev) return true; } } catch (e) { /* ще раз */ }
    }
    return false;
  }
  async function check() { await load(); return true; }
  /* Фото: стискаємо в браузері до WebP (≤ 900 px, ~80% якості) */
  async function photo(file) {
    if (!file || !/^image\//.test(file.type)) throw fail("photo", "Оберіть файл зображення (JPG, PNG або WebP).");
    if (file.size > 20 * 1024 * 1024) throw fail("photo", "Файл завеликий (понад 20 МБ).");
    let bmp;
    try { bmp = await createImageBitmap(file, { imageOrientation: "from-image" }); } catch (e) { throw fail("photo", "Не вдалося відкрити фото. Спробуйте інший файл (JPG або PNG)."); }
    const W = 900, H = 720, s = Math.max(W / bmp.width, H / bmp.height);
    const cw = Math.min(W, Math.round(bmp.width * s)), chh = Math.min(H, Math.round(bmp.height * s));
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const x = c.getContext("2d"); x.fillStyle = "#EEF3FB"; x.fillRect(0, 0, W, H);
    // кадр 5:4, обличчя зазвичай угорі — зсуваємо кадрування до верхньої третини
    const sw = W / s, sh = H / s, sx = (bmp.width - sw) / 2, sy = Math.max(0, Math.min(bmp.height - sh, (bmp.height - sh) * 0.25));
    x.drawImage(bmp, sx, sy, sw, sh, 0, 0, W, H); bmp.close && bmp.close();
    const blob = await new Promise(r => c.toBlob(r, "image/webp", 0.8)) || await new Promise(r => c.toBlob(r, "image/jpeg", 0.85));
    if (!blob) throw fail("photo", "Не вдалося обробити фото.");
    const ext = blob.type === "image/webp" ? "webp" : "jpg";
    const buf = new Uint8Array(await blob.arrayBuffer());
    return { base64: bytesToB64(buf), ext, url: URL.createObjectURL(blob), size: blob.size, w: cw, h: chh };
  }
  /* Зображення для новин і послуг: WebP. crop — обрізати рівно до w×h (обкладинка); інакше — зменшити до max по довшій стороні */
  async function image(file, o) {
    o = o || {};
    if (!file || !/^image\//.test(file.type)) throw fail("photo", "Оберіть файл зображення (JPG, PNG або WebP).");
    if (file.size > 25 * 1024 * 1024) throw fail("photo", "Файл завеликий (понад 25 МБ).");
    let bmp;
    try { bmp = await createImageBitmap(file, { imageOrientation: "from-image" }); } catch (e) { throw fail("photo", "Не вдалося відкрити зображення. Спробуйте інший файл (JPG або PNG)."); }
    let W, H, sx = 0, sy = 0, sw = bmp.width, sh = bmp.height;
    if (o.crop) { W = o.w; H = o.h; const k = Math.max(W / bmp.width, H / bmp.height); sw = W / k; sh = H / k; sx = (bmp.width - sw) / 2; sy = (bmp.height - sh) / 2; }
    else { const k = Math.min(1, (o.max || 1600) / Math.max(bmp.width, bmp.height)); W = Math.max(1, Math.round(bmp.width * k)); H = Math.max(1, Math.round(bmp.height * k)); }
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const x = c.getContext("2d"); x.fillStyle = "#FFFFFF"; x.fillRect(0, 0, W, H); x.imageSmoothingQuality = "high";
    x.drawImage(bmp, sx, sy, sw, sh, 0, 0, W, H); bmp.close && bmp.close();
    const blob = await new Promise(r => c.toBlob(r, "image/webp", 0.82)) || await new Promise(r => c.toBlob(r, "image/jpeg", 0.86));
    if (!blob) throw fail("photo", "Не вдалося обробити зображення.");
    const buf = new Uint8Array(await blob.arrayBuffer());
    return { base64: bytesToB64(buf), ext: blob.type === "image/webp" ? "webp" : "jpg", url: URL.createObjectURL(blob), size: blob.size, w: W, h: H };
  }
  return { getToken, setToken, setRepo, repo, load, save, waitPublished, check, photo, image };
})();
