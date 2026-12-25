/* Zein Joukhadar — rendering + interactions */
(() => {
  "use strict";
  // ?embed=1: the page is shown inside the phone preview frame
  const EMBED = /[?&]embed=1/.test(location.search);
  if (EMBED) document.documentElement.classList.add("is-embed");
  const S = window.SITE;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const h = (html) => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasGsap = typeof window.gsap !== "undefined";
  if (hasGsap && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

  // texts from data.js (editable in admin.html)
  const T = S.texts || {};
  document.querySelectorAll("[data-t]").forEach((el) => { const v = T[el.dataset.t]; if (typeof v === "string" && v.trim()) el.textContent = v; });

  const trackById = Object.fromEntries(S.tracks.map((t) => [t.id, t]));
  const visible = S.trainings.filter((t) => !t.hidden);
  const STATUS = {
    open: ["التسجيل مفتوح", "Registration Open"],
    soon: ["قريباً", "Coming Soon"],
    full: ["اكتمل العدد", "Fully Booked"],
    done: ["انتهى التدريب", "Completed"],
    request: ["متاح حسب الطلب", "Available on Request"]
  };
  const Z = window.ZJP;
  const LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:13px;height:13px;vertical-align:-2px;margin-inline-end:4px;fill:none;stroke:currentColor;stroke-width:2.2"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  const sessionsTxt = (n) => (n === 1 ? "جلسة واحدة" : n === 2 ? "جلستان" : `${n} جلسات`);
  const hoursTxt = (n) => (n <= 10 ? `${n} ساعات` : `${n} ساعة`);
  const fmtDate = (d) => { try { return new Date(d).toLocaleDateString("ar-SY-u-nu-latn", { day: "numeric", month: "long", year: "numeric" }); } catch { return d; } };
  const ICON = {
    clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    stack: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8l8-4 8 4-8 4zM4 12l8 4 8-4M4 16l8 4 8-4"/></svg>',
    ig: '<svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="igg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#F58529"/><stop offset=".5" stop-color="#DD2A7B"/><stop offset="1" stop-color="#8134AF"/></linearGradient></defs><rect x="2" y="2" width="20" height="20" rx="6" fill="url(#igg)"/><circle cx="12" cy="12" r="4.4" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="17.4" cy="6.6" r="1.2" fill="#fff"/></svg>',
    wa: '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="15" fill="#25D366"/><path d="M16 7a9 9 0 0 0-7.7 13.6L7 25l4.5-1.2A9 9 0 1 0 16 7z" fill="#fff"/><path d="M12.6 11.4c.2-.4.4-.4.7-.4h.6c.2 0 .4.1.5.4l.8 1.8c.1.2 0 .4-.1.6l-.5.7c-.1.1-.1.3 0 .5.4.7 1 1.3 1.7 1.8.3.2.6.3.9.5.2.1.4 0 .5-.1l.7-.8c.1-.2.4-.2.6-.1l1.7.8c.2.1.3.3.3.5-.1.6-.3 1.2-.9 1.5-.6.3-1.4.4-2.1.2-1.2-.3-2.3-1-3.2-1.8-.9-.8-1.6-1.8-2.1-2.9-.4-.9-.3-2 .6-3.2z" fill="#25D366"/></svg>',
    in: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="5" fill="#0A66C2"/><path d="M7 10v7M7 7v.01M11 17v-4a2 2 0 0 1 4 0v4M11 10v7" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none"/></svg>',
    mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="6" fill="#1164FD"/><path d="M5 8l7 5 7-5M5 8h14v9H5z" stroke="#fff" stroke-width="1.6" fill="none" stroke-linejoin="round"/></svg>'
  };

  /* ---------------- training covers (one design family, coloured by track) ---------------- */
  const EN = !!(window.ZJ_I18N && window.ZJ_I18N.EN);
  const COVER = {
    freelance: { a: "#1164FD", b: "#0A2A7A", icon: '<rect x="-30" y="-20" width="60" height="38" rx="5"/><path d="M-40 24h80M-8 -4h16"/>' },
    tot: { a: "#1446B8", b: "#071B50", icon: '<rect x="-34" y="-26" width="68" height="40" rx="4"/><path d="M0 14v14M-14 28h28M-20 -10l12 10 10-8 18 12"/>' },
    admin: { a: "#3B82FF", b: "#0B2A80", icon: '<rect x="-24" y="-30" width="48" height="60" rx="6"/><path d="M-10 -34h20v8h-20zM-12 -8h24M-12 4h24M-12 16h14"/>' },
    career: { a: "#0B8FD4", b: "#071B50", icon: '<rect x="-34" y="-14" width="68" height="42" rx="6"/><path d="M-12 -14v-8a4 4 0 0 1 4-4h16a4 4 0 0 1 4 4v8M-34 6h68"/>' }
  };
  const hash = (str) => [...String(str)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  function coverSVG(t) {
    const c = COVER[t.track] || COVER.freelance, n = hash(t.id), off = 140 + (n % 90), tilt = 8 + (n % 10);
    const gid = "cg-" + t.id;
    return `<svg class="cover" viewBox="0 0 400 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c.a}"/><stop offset="1" stop-color="${c.b}"/></linearGradient></defs>
      <rect width="400" height="120" fill="url(#${gid})"/>
      <polygon points="${off},0 400,0 400,120 ${off - 40},120" fill="#fff" opacity=".07"/>
      <polygon points="${off + 70},0 400,0 400,120 ${off + 30},120" fill="#fff" opacity=".06"/>
      <circle cx="${60 + (n % 50)}" cy="${100 - (n % 30)}" r="${60 + (n % 30)}" fill="#fff" opacity=".05"/>
      <g transform="translate(${EN ? 330 : 70} 60) rotate(${EN ? tilt : -tilt})" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" opacity=".92">${c.icon}</g>
    </svg>`;
  }
  const seatsInfo = (t) => {
    const left = t.seatsLeft, total = +t.seatsTotal || 20;
    if (t.status !== "open" || left == null || left === "") return null;
    return { left: Math.max(0, +left), total, full: +left <= 0 };
  };
  const isFull = (t) => { const si = seatsInfo(t); return t.status === "full" || (si && si.full); };

  /* ---------------- TRACKS ---------------- */
  const tracksRow = $("#tracksRow");
  S.tracks.forEach((t) => {
    const list = visible.filter((x) => x.track === t.id);
    tracksRow.append(h(`
      <article class="track" data-spot>
        <img class="track__shape" src="assets/logo/mark-white.svg" alt="" aria-hidden="true">
        <h3 class="track__ar">${esc(t.ar)}</h3>
        <p class="track__en" dir="ltr">${esc(t.en)}</p>
        <p class="track__text">${esc(t.text)}</p>
        <ul class="track__list">${list.map((x) => `<li>${esc(x.ar)}</li>`).join("")}</ul>
        <div class="track__foot">
          <span class="track__count"><b>${list.length}</b>${list.length > 2 ? "تدريبات" : "تدريب"}</span>
          <button class="btn btn--sm" type="button" data-go-track="${t.id}">عرض التدريبات</button>
        </div>
      </article>`));
  });

  /* ---------------- CATALOG ---------------- */
  const state = { track: "all", q: "", price: "group", sort: "default", view: "cards" };
  const chips = $("#trackChips");
  [{ id: "all", ar: "الكل" }, ...S.tracks].forEach((t) => {
    const n = t.id === "all" ? visible.length : visible.filter((x) => x.track === t.id).length;
    chips.append(h(`<button type="button" class="chip" data-track="${t.id}" aria-pressed="${t.id === "all"}">${esc(t.ar)} <small>${n}</small></button>`));
  });

  const ctaLabel = (t) => (t.status === "open" && t.date ? "احجز مقعدك" : t.status === "full" || t.status === "done" ? "اطلب تدريباً خاصاً" : "سجّل اهتمامك");

  function cardHTML(t) {
    const tr = trackById[t.track];
    const st = STATUS[t.status] || STATUS.soon;
    return `
    <article class="card${t.featured ? " card--featured" : ""}${t.locked ? " card--locked" : ""}" data-track="${t.track}" data-id="${t.id}" data-spot tabindex="0" role="button" aria-label="تفاصيل ${esc(t.ar)}">
      <div class="card__cover">${coverSVG(t)}</div>
      <div class="card__top"><span class="card__track">${esc(tr.ar)}</span>${t.locked ? `<span class="status status--locked">${LOCK}التسجيل مغلق</span>` : isFull(t) ? `<span class="status status--full">اكتمل العدد</span>` : `<span class="status status--${t.status}">${st[0]}</span>`}</div>
      <h3 class="card__title">${esc(t.ar)}</h3>
      <p class="card__en">${esc(t.en)}</p>
      <p class="card__about">${esc(t.about)}</p>
      <div class="card__meta"><span>${ICON.clock}${hoursTxt(t.hours)}</span><span>${ICON.stack}${sessionsTxt(t.sessions)}</span>${t.date ? `<span>${fmtDate(t.date)}</span>` : ""}</div>
      ${(() => { const si = seatsInfo(t); return si && !si.full && !t.locked ? `<div class="seats${si.left <= 5 ? " seats--low" : ""}"><span>المقاعد المتبقية: ${si.left} من ${si.total}</span><i style="--p:${Math.round((1 - si.left / si.total) * 100)}%"></i></div>` : ""; })()}
      <div class="card__bottom">
        <span class="price${Z.isSyp() ? " price--syp" : ""}"><span data-price-of="${t.id}">${Z.fmt(t, state.price)}</span><small>${state.price === "group" ? "/ مقعد" : "خاص"}</small></span>
        <span class="card__more">التفاصيل</span>
      </div>
    </article>`;
  }

  function filtered() {
    const q = state.q.trim().toLowerCase();
    let list = visible.filter((t) => (state.track === "all" || t.track === state.track) &&
      (!q || [t.ar, t.en, t.about, ...(t.topics || [])].join(" ").toLowerCase().includes(q)));
    const k = state.price;
    const pv = (t) => Z.value(t, k).n;
    if (state.sort === "price-asc") list.sort((a, b) => pv(a) - pv(b));
    if (state.sort === "price-desc") list.sort((a, b) => pv(b) - pv(a));
    if (state.sort === "hours-asc") list.sort((a, b) => a.hours - b.hours);
    if (state.sort === "hours-desc") list.sort((a, b) => b.hours - a.hours);
    return list;
  }

  const cardsEl = $("#cards"), tableEl = $("#priceTable"), countEl = $("#resultCount");
  function renderCatalog(animate = true) {
    const list = filtered();
    countEl.textContent = list.length ? `${list.length} من ${visible.length} تدريباً` : "";
    if (state.view === "cards") {
      cardsEl.hidden = false; tableEl.hidden = true;
      cardsEl.innerHTML = list.length ? list.map(cardHTML).join("") :
        `<div class="empty" style="grid-column:1/-1"><div class="empty__pulse"><span></span></div><p>لا يوجد تدريب يطابق بحثك. جرّب كلمة أخرى أو اختر «الكل».</p><button class="btn btn--ghost" type="button" data-reset>عرض كل التدريبات</button></div>`;
      if (animate && hasGsap && !reduce) gsap.from(cardsEl.children, { y: 26, opacity: 0, duration: .55, stagger: .04, ease: "power3.out", clearProps: "all" });
    } else {
      cardsEl.hidden = true; tableEl.hidden = false;
      tableEl.innerHTML = `<table><thead><tr><th>التدريب</th><th>المسار</th><th>الساعات</th><th>جماعي للفرد</th><th>خاص</th></tr></thead><tbody>${
        list.map((t) => `<tr data-id="${t.id}" tabindex="0"><td><b>${esc(t.ar)}</b></td><td>${esc(trackById[t.track].ar)}</td><td class="n">${t.hours}</td><td class="n">${Z.fmt(t, "group")}</td><td class="n">${Z.fmt(t, "private")}${t.locked ? ` <span class="status status--locked">${LOCK}مغلق</span>` : ""}</td></tr>`).join("")
      }</tbody></table>`;
      if (animate && hasGsap && !reduce) gsap.from($$("tbody tr", tableEl), { x: -20, opacity: 0, duration: .4, stagger: .025, ease: "power2.out", clearProps: "all" });
    }
  }
  renderCatalog(false);
  { const n = $(".programs .note"); if (n) n.textContent = Z.note(); }

  function setTrack(id) {
    state.track = id;
    $$(".chip", chips).forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.track === id)));
    renderCatalog();
  }
  chips.addEventListener("click", (e) => { const b = e.target.closest(".chip"); if (b) setTrack(b.dataset.track); });
  let qT; $("#search").addEventListener("input", (e) => { clearTimeout(qT); qT = setTimeout(() => { state.q = e.target.value; renderCatalog(); }, 160); });
  $("#sort").addEventListener("change", (e) => { state.sort = e.target.value; renderCatalog(); });
  $$(".seg__btn[data-price]").forEach((b) => b.addEventListener("click", () => {
    const from = state.price; state.price = b.dataset.price;
    $$(".seg__btn[data-price]").forEach((x) => { x.classList.toggle("is-on", x === b); x.setAttribute("aria-pressed", String(x === b)); });
    if (from === state.price) return;
    if (state.sort.startsWith("price") || state.view === "table" || !hasGsap || reduce) return renderCatalog(false);
    // count the price numbers instead of re-rendering
    $$("[data-price-of]").forEach((el) => {
      const t = visible.find((x) => x.id === el.dataset.priceOf); const a = Z.value(t, from), b = Z.value(t, state.price); const o = { v: a.n };
      gsap.to(o, { v: b.n, duration: .7, ease: "power2.out", onUpdate: () => (el.textContent = Z.num(o.v, b.unit)), onComplete: () => (el.textContent = Z.num(b.n, b.unit)) });
      el.nextElementSibling.textContent = state.price === "group" ? "/ مقعد" : "خاص";
    });
  }));
  $$(".seg__btn[data-view]").forEach((b) => b.addEventListener("click", () => {
    state.view = b.dataset.view;
    $$(".seg__btn[data-view]").forEach((x) => { x.classList.toggle("is-on", x === b); x.setAttribute("aria-pressed", String(x === b)); });
    renderCatalog();
  }));
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-reset]")) { $("#search").value = ""; state.q = ""; setTrack("all"); }
    const go = e.target.closest("[data-go-track]");
    if (go) { setTrack(go.dataset.goTrack); $("#programs").scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); }
    const c = e.target.closest(".card[data-id], tr[data-id], [data-open]");
    if (c) openSheet(c.dataset.id || c.dataset.open);
  });
  document.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && e.target.matches(".card[data-id], tr[data-id]")) { e.preventDefault(); openSheet(e.target.dataset.id); }
  });

  /* pop-ups: while one is open the 3D logo pauses and the page behind stops scrolling */
  $$("dialog").forEach((d) => {
    new MutationObserver(() => { ZJ.modal = $$("dialog").some((x) => x.open); })
      .observe(d, { attributes: true, attributeFilter: ["open"] });
  });

  /* ---------------- SHEET (details dialog) ---------------- */
  const sheet = $("#sheet"), sheetBody = $("#sheetBody");
  function openSheet(id) {
    const t = visible.find((x) => x.id === id); if (!t) return;
    const tr = trackById[t.track]; const st = STATUS[t.status] || STATUS.soon;
    const groupBtn = t.locked
      ? `<button class="btn btn--ghost" type="button" disabled>${LOCK}التسجيل مغلق حالياً</button>`
      : isFull(t) ? `<button class="btn btn--ghost" type="button" disabled>اكتمل العدد في هذا التدريب</button>`
      : t.status === "full" || t.status === "done"
      ? `<button class="btn btn--ghost" type="button" disabled>${st[0]}</button>`
      : `<a class="btn btn--blue" href="#contact" data-book="training" data-training="${t.id}" data-mode="جماعي">${t.status === "open" && t.date ? "احجز مقعدك" : "سجّل اهتمامك"}</a>`;
    sheetBody.innerHTML = `
      <div class="sheet__hero">
        <div class="sheet__cover">${coverSVG(t)}</div>
        <span class="card__track">${esc(tr.ar)} · ${esc(tr.en)}</span>
        <h3 id="sheet-title">${esc(t.ar)}</h3>
        <span class="en" dir="ltr">${esc(t.en)}</span>
      </div>
      <div class="sheet__facts">
        <div><b>${t.hours}</b><span>ساعة تدريبية</span></div>
        <div><b>${t.sessions}</b><span>${t.sessions === 1 ? "جلسة" : "جلسات"}</span></div>
        <div><b>${Z.fmt(t, "group")}</b><span>المقعد الجماعي للفرد</span></div>
        <div><b>${Z.fmt(t, "private")}</b><span>التدريب الخاص كاملاً</span></div>
      </div>
      ${(() => { const si = seatsInfo(t); return si && !t.locked ? `<div class="sheet__seats seats${si.left <= 5 ? " seats--low" : ""}"><span>${si.full ? "اكتمل العدد في هذا التدريب" : `المقاعد المتبقية: ${si.left} من ${si.total}`}</span><i style="--p:${Math.round((1 - si.left / si.total) * 100)}%"></i></div>` : ""; })()}
      <div class="sheet__content">
        <div><h4>نبذة عن التدريب</h4><p>${esc(t.about)}</p></div>
        <div><h4>الفئة المستهدفة</h4><p>${esc(t.audience)}</p></div>
        <div><h4>المحاور التدريبية</h4><ul class="sheet__topics">${t.topics.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
        <div><h4>المخرجات التدريبية</h4><ul class="sheet__topics">${t.outcomes.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
        <div><h4>المتطلبات المسبقة</h4><p>${esc(t.req)}</p></div>
        <div><h4>التفاصيل</h4><p>
          الحالة: <b>${t.locked ? "التسجيل مغلق حالياً" : st[0]}</b> · الموعد: <b>${t.date ? fmtDate(t.date) : "يُحدد لاحقاً"}</b><br>
          النمط: حضوري أو أونلاين · المجموعة: من 15 إلى 20 متدرباً · التدريب الخاص: بالتنسيق مع المدربة<br>
          المتابعة بعد التدريب: عبر واتساب، وفق المدة المحددة للتدريب.</p></div>
      </div>
      <div class="sheet__cta">${groupBtn}${t.locked ? "" : `<a class="btn btn--ghost" href="#contact" data-book="training" data-training="${t.id}" data-mode="خاص">اطلب تدريباً خاصاً</a>`}</div>`;
    if (typeof sheet.showModal === "function") sheet.showModal(); else sheet.setAttribute("open", "");
  }
  $(".sheet__close").addEventListener("click", () => sheet.close());
  sheet.addEventListener("click", (e) => { if (e.target === sheet) sheet.close(); });

  /* ---------------- UPCOMING ---------------- */
  const up = visible.filter((t) => !t.locked && t.date && ["open", "soon", "full"].includes(t.status)).sort((a, b) => a.date.localeCompare(b.date));
  const upEl = $("#upcomingList");
  if (up.length) {
    upEl.innerHTML = `<div class="up-grid">${up.map(cardHTML).join("")}</div>`;
  } else {
    upEl.innerHTML = `<div class="empty"><div class="empty__pulse"><span></span></div>
      <p>نعمل حالياً على تجهيز تدريباتنا القادمة. سجّل اهتمامك ليصلك إشعار عند فتح التسجيل.</p>
      <a class="btn btn--blue magnetic" href="#contact" data-book="training">سجّل اهتمامك</a></div>`;
  }

  /* ---------------- FORMATS ---------------- */
  const FMT = {
    group: { lead: "تجربة تفاعلية ضمن مجموعة من 15 إلى 20 متدرباً، تجمع بين تبادل الخبرات والنقاشات والأنشطة الجماعية والتطبيق العملي، مع متابعة عبر واتساب بعد انتهاء التدريب.",
      rows: [["عدد المتدربين", "من 15 إلى 20"], ["المواعيد", "محددة مسبقاً"], ["المحتوى", "منهج موحد"], ["التطبيق", "فردي وجماعي"], ["التغذية الراجعة", "ضمن المجموعة"], ["المتابعة", "مجموعة واتساب"], ["طريقة التدريب", "حضوري أو أونلاين"]],
      cta: ["تصفح التدريبات", "#programs"] },
    private: { lead: "تجربة فردية مصممة وفق احتياجاتك وأهدافك ومستواك المهني، مع مرونة في المواعيد وتطبيقات عملية مخصصة وتغذية راجعة مباشرة ومتابعة شخصية.",
      rows: [["عدد المتدربين", "شخص واحد"], ["المواعيد", "بالتنسيق مع المتدرب"], ["المحتوى", "قابل للتخصيص"], ["التطبيق", "فردي ومخصص"], ["التغذية الراجعة", "شخصية ومفصلة"], ["المتابعة", "واتساب خاص"], ["طريقة التدريب", "حضوري أو أونلاين"]],
      cta: ["اطلب تدريباً خاصاً", "#contact"] },
    custom: { lead: "برامج مخصصة للمجموعات وفرق العمل والشركات والمؤسسات، يتحدد محتواها ومدتها وتكلفتها وفق الاحتياجات والأهداف التدريبية.",
      rows: [["عدد المتدربين", "حسب المجموعة"], ["المواعيد", "بالاتفاق مع الجهة"], ["المحتوى", "مصمم لأهداف الجهة"], ["التكلفة", "عرض سعر مخصص"], ["طريقة التدريب", "حضوري أو أونلاين"]],
      cta: ["اطلب عرض سعر", "#contact"], book: "corporate" }
  };
  const fmtPanel = $("#fmt-panel");
  function showFmt(k, animate) {
    const f = FMT[k];
    fmtPanel.setAttribute("aria-labelledby", "tab-" + k);
    fmtPanel.innerHTML = `<p class="lead">${f.lead}</p><table class="cmp"><tbody>${f.rows.map((r) => `<tr><th>${r[0]}</th><td>${r[1]}</td></tr>`).join("")}</tbody></table>
      <p style="margin-top:24px"><a class="btn btn--blue magnetic" href="${f.cta[1]}" ${f.book ? `data-book="${f.book}"` : k === "private" ? 'data-book="training" data-mode="خاص"' : ""}>${f.cta[0]}</a></p>`;
    if (animate && hasGsap && !reduce) gsap.from(fmtPanel.querySelectorAll(".lead, tr, .btn"), { y: 14, opacity: 0, stagger: .04, duration: .45, ease: "power2.out", clearProps: "all" });
  }
  showFmt("group");
  tabs($(".formats__switch"), (btn) => showFmt(btn.dataset.fmt, true));

  /* ---------------- ABOUT extras ---------------- */
  const stats = S.stats.filter((s) => s.value != null);
  if (stats.length) {
    const st = $("#stats"); st.hidden = false;
    st.innerHTML = stats.map((s) => `<div><b data-count="${s.value}" data-suffix="${s.suffix || ""}">${s.value}${s.suffix || ""}</b><span>${esc(s.label)}</span></div>`).join("");
  }
  if (S.partners.length) {
    const p = $("#partners"); p.hidden = false;
    $(".partners__row", p).innerHTML = S.partners.map((x) => `<img src="${esc(x.logo)}" alt="${esc(x.name)}" loading="lazy">`).join("");
  }

  /* ---------------- CONSULTING ---------------- */
  $("#packages").innerHTML = S.consulting.packages.map((p) => `
    <article class="pkg${p.featured ? " pkg--featured" : ""}" data-spot>
      <h3 class="pkg__name">${p.id}</h3>
      <p class="pkg__sub">${esc(p.sub)}</p>
      <p class="pkg__price">${Z.fmt(p, "price")}</p>
      <span class="pkg__sessions">${esc(p.sessions)}</span>
      <ul>${p.items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>
      <a class="btn" href="#contact" data-book="consult" data-package="${p.id}">اطلب استشارة</a>
    </article>`).join("");
  $("#consultAreas").innerHTML = S.consulting.areas.map((a) => `<li>${esc(a)}</li>`).join("");
  $(".areas__n").textContent = `${S.consulting.areas.length} مجالاً`;

  /* ---------------- CORPORATE ---------------- */
  $("#corpAreas").innerHTML = S.corporate.areas.map((a) => `<li>${esc(a)}</li>`).join("");
  const stepsEl = $("#corpSteps");
  stepsEl.innerHTML = `<span class="steps__line" aria-hidden="true"></span>` + S.corporate.steps.map((s) => `<li>${esc(s)}</li>`).join("");

  /* ---------------- GALLERY ---------------- */
  const g = $("#galleryGrid");
  const igUrl = S.contact.instagram ? `https://www.instagram.com/${S.contact.instagram}/` : null;
  g.innerHTML = S.gallery.map((x) => `<figure class="gallery__item">${x.type === "video"
      ? `<video src="${esc(x.src)}" muted loop playsinline preload="metadata" aria-label="${esc(x.title || "")}"></video>`
      : `<img src="${esc(x.src)}" alt="${esc([x.title, x.org].filter(Boolean).join(" — "))}" loading="lazy">`}</figure>`).join("") +
    (igUrl ? `<a class="insta" href="${igUrl}" target="_blank" rel="noopener">
      <div class="insta__copy"><b>لحظات من الجلسات، والأنشطة، والتطبيقات العملية</b>
      <p>أشارك يوميات التدريبات والمحتوى المهني على إنستغرام.</p>
      <span class="insta__handle">@${esc(S.contact.instagram)}</span>
      <span class="btn btn--light" style="align-self:flex-start">تابع على إنستغرام</span></div>
      <div class="insta__art"><span class="insta__ig">${ICON.ig}</span><img src="assets/logo/mark-white.svg" alt=""></div></a>` : "");

  /* ---------------- TESTIMONIALS ---------------- */
  if (S.testimonials.length) {
    $("#testimonials").hidden = false;
    $("#testimonialsRow").innerHTML = S.testimonials.filter((t) => t.text && t.name).map((t) => `<figure class="tst" data-spot>
      <svg class="tst__q" viewBox="0 0 32 24" aria-hidden="true"><path d="M0 24V14C0 6 4 1 12 0l1 4c-4 1-6 4-6 8h6v12zm19 0V14c0-8 4-13 12-14l1 4c-4 1-6 4-6 8h6v12z"/></svg>
      ${t.rating ? `<div class="tst__stars" aria-label="${+t.rating} من 5">${"★".repeat(+t.rating)}<span>${"★".repeat(5 - +t.rating)}</span></div>` : ""}
      <blockquote>${esc(t.text)}</blockquote>
      <figcaption><span class="tst__av" aria-hidden="true">${esc(String(t.name).trim().charAt(0))}</span><span><b>${esc(t.name)}</b>${t.training ? `<small>${esc(t.training)}</small>` : ""}</span></figcaption></figure>`).join("");
  }

  /* ---------------- QUIZ: which training suits me? ---------------- */
  const QZ = EN ? {
    q: [
      { t: "What describes you best right now?", a: [["University student or recent graduate", { "cv-writing": 3, "job-interviews": 2, linkedin: 2, "freelancing-from-scratch": 1 }], ["Employee", { "professional-communication": 2, "time-management": 2, "admin-assistant": 1, "public-speaking": 1 }], ["Freelancer, or thinking about freelancing", { "freelancing-from-scratch": 2, "freelance-platforms": 2, "service-pricing": 1, "client-acquisition": 1 }], ["Trainer, teacher, or I want to train others", { tot: 3, "activity-design": 2, "public-speaking": 1 }]] },
      { t: "What's your main goal?", a: [["Land my first job", { "cv-writing": 2, "job-interviews": 3, linkedin: 1 }], ["Start freelancing and get my first client", { "freelancing-from-scratch": 3, "freelance-platforms": 2, "portfolio-building": 1 }], ["Earn more from my freelance work", { "service-pricing": 3, "negotiation": 2, "client-acquisition": 2 }], ["Perform better at work", { "professional-communication": 2, "time-management": 2, "admin-assistant": 2 }], ["Deliver trainings and workshops", { tot: 3, "activity-design": 2, "public-speaking": 1 }]] },
      { t: "Which skill do you feel you need most?", a: [["Speaking in front of people", { "public-speaking": 3, tot: 1 }], ["Organizing my time", { "time-management": 3 }], ["My CV and interviews", { "cv-writing": 2, "job-interviews": 2 }], ["Pricing and negotiating", { "service-pricing": 2, "negotiation": 2 }], ["Using AI tools", { "ai-for-freelancers": 3 }], ["Marketing myself", { "personal-branding": 3, linkedin: 1, "portfolio-building": 1 }]] },
      { t: "Your experience in this area?", a: [["Beginner", { "freelancing-from-scratch": 1, "cv-writing": 1, tot: 1, "professional-communication": 1 }], ["Some experience", { "freelance-platforms": 1, "client-acquisition": 1, "public-speaking": 1 }], ["Experienced", { "service-pricing": 1, "negotiation": 1, "activity-design": 1, "personal-branding": 1 }]] },
      { t: "How would you like to train?", a: [["In a group", { _mode: "جماعي" }], ["Privately, one-to-one", { _mode: "خاص" }]] }
    ],
    result: "Your best match", also: "Also a good fit", register: "Register for this training", details: "View details", again: "Retake the quiz", next: "Next", back: "Back", close: "Close"
  } : {
    q: [
      { t: "ما الذي يصف وضعك الآن؟", a: [["طالب جامعي أو خريج حديث", { "cv-writing": 3, "job-interviews": 2, linkedin: 2, "freelancing-from-scratch": 1 }], ["موظف", { "professional-communication": 2, "time-management": 2, "admin-assistant": 1, "public-speaking": 1 }], ["فريلانسر أو أفكر بالعمل الحر", { "freelancing-from-scratch": 2, "freelance-platforms": 2, "service-pricing": 1, "client-acquisition": 1 }], ["مدرب أو معلم، أو أريد أن أدرّب", { tot: 3, "activity-design": 2, "public-speaking": 1 }]] },
      { t: "ما هدفك الأهم الآن؟", a: [["الحصول على أول وظيفة", { "cv-writing": 2, "job-interviews": 3, linkedin: 1 }], ["بدء العمل الحر والحصول على أول عميل", { "freelancing-from-scratch": 3, "freelance-platforms": 2, "portfolio-building": 1 }], ["زيادة دخلي من العمل الحر", { "service-pricing": 3, "negotiation": 2, "client-acquisition": 2 }], ["تطوير أدائي في العمل", { "professional-communication": 2, "time-management": 2, "admin-assistant": 2 }], ["تقديم تدريبات وورشات", { tot: 3, "activity-design": 2, "public-speaking": 1 }]] },
      { t: "ما المهارة التي تحتاجها أكثر؟", a: [["التحدث أمام الناس", { "public-speaking": 3, tot: 1 }], ["تنظيم وقتي", { "time-management": 3 }], ["السيرة الذاتية والمقابلات", { "cv-writing": 2, "job-interviews": 2 }], ["التسعير والتفاوض", { "service-pricing": 2, "negotiation": 2 }], ["استخدام أدوات الذكاء الاصطناعي", { "ai-for-freelancers": 3 }], ["التسويق لنفسي", { "personal-branding": 3, linkedin: 1, "portfolio-building": 1 }]] },
      { t: "ما مستوى خبرتك في هذا المجال؟", a: [["مبتدئ", { "freelancing-from-scratch": 1, "cv-writing": 1, tot: 1, "professional-communication": 1 }], ["لدي بعض الخبرة", { "freelance-platforms": 1, "client-acquisition": 1, "public-speaking": 1 }], ["لدي خبرة جيدة", { "service-pricing": 1, "negotiation": 1, "activity-design": 1, "personal-branding": 1 }]] },
      { t: "كيف تفضّل أن تتدرب؟", a: [["ضمن مجموعة", { _mode: "جماعي" }], ["تدريب خاص فردي", { _mode: "خاص" }]] }
    ],
    result: "التدريب الأنسب لك", also: "يناسبك أيضاً", register: "سجّل في هذا التدريب", details: "عرض التفاصيل", again: "أعد الاختبار", next: "التالي", back: "رجوع", close: "إغلاق"
  };
  const quiz = $("#quiz"), quizBody = $("#quizBody");
  let qi = 0, picks = [];
  function quizStep() {
    const q = QZ.q[qi];
    quizBody.innerHTML = `
      <div class="quiz__bar"><i style="width:${(qi / QZ.q.length) * 100}%"></i></div>
      <p class="quiz__count" data-no-tr>${EN ? `Question ${qi + 1} of ${QZ.q.length}` : `السؤال ${qi + 1} من ${QZ.q.length}`}</p>
      <h3 class="quiz__q" id="quiz-title" data-no-tr>${esc(q.t)}</h3>
      <div class="quiz__opts" data-no-tr>${q.a.map(([label], i) => `<button type="button" class="quiz__opt${picks[qi] === i ? " is-on" : ""}" data-pick="${i}">${esc(label)}</button>`).join("")}</div>
      <div class="quiz__nav" data-no-tr>${qi ? `<button type="button" class="btn btn--ghost btn--sm" data-qback>${QZ.back}</button>` : "<span></span>"}</div>`;
    const first = $(".quiz__opt", quizBody); if (first) first.focus({ preventScroll: true });
  }
  function quizResult() {
    const score = {}; let mode = "جماعي";
    picks.forEach((pi, i) => { const w = QZ.q[i].a[pi][1]; Object.entries(w).forEach(([k, v]) => { if (k === "_mode") mode = v; else score[k] = (score[k] || 0) + v; }); });
    const ranked = visible.filter((t) => score[t.id]).sort((a, b) => score[b.id] - score[a.id] || a.hours - b.hours);
    const best = ranked.find((t) => !t.locked && !isFull(t)) || ranked[0];
    const more = ranked.filter((t) => t !== best).slice(0, 2);
    if (!best) { quizBody.innerHTML = ""; return; }
    const regHref = `register/?training=${encodeURIComponent(best.id)}&mode=${encodeURIComponent(mode)}${EN ? "&lang=en" : ""}`;
    quizBody.innerHTML = `
      <div class="quiz__bar"><i style="width:100%"></i></div>
      <p class="quiz__count" data-no-tr>${esc(QZ.result)}</p>
      <div class="quiz__best">
        <div class="quiz__cover">${coverSVG(best)}</div>
        <h3 id="quiz-title">${esc(best.ar)}</h3>
        <p>${esc(best.about)}</p>
        <div class="card__meta"><span>${ICON.clock}${hoursTxt(best.hours)}</span><span>${ICON.stack}${sessionsTxt(best.sessions)}</span><span>${Z.fmt(best, mode === "خاص" ? "private" : "group")}</span></div>
        <div class="quiz__actions" data-no-tr>
          ${best.locked ? "" : `<a class="btn btn--blue" href="${regHref}">${QZ.register}</a>`}
          <button type="button" class="btn btn--ghost" data-open="${best.id}">${QZ.details}</button>
        </div>
      </div>
      ${more.length ? `<p class="quiz__also" data-no-tr>${esc(QZ.also)}</p><div class="quiz__more">${more.map((t) => `<button type="button" class="quiz__mini" data-open="${t.id}"><b>${esc(t.ar)}</b><span>${hoursTxt(t.hours)} · ${Z.fmt(t, "group")}</span></button>`).join("")}</div>` : ""}
      <div class="quiz__nav" data-no-tr><button type="button" class="btn btn--ghost btn--sm" data-qagain>${QZ.again}</button></div>`;
  }
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-quiz]")) { qi = 0; picks = []; quizStep(); if (typeof quiz.showModal === "function") quiz.showModal(); else quiz.setAttribute("open", ""); }
    const pk = e.target.closest("[data-pick]");
    if (pk && quiz.contains(pk)) { picks[qi] = +pk.dataset.pick; pk.classList.add("is-on"); setTimeout(() => { qi++; qi < QZ.q.length ? quizStep() : quizResult(); }, 180); }
    if (e.target.closest("[data-qback]")) { qi = Math.max(0, qi - 1); quizStep(); }
    if (e.target.closest("[data-qagain]")) { qi = 0; picks = []; quizStep(); }
    if (e.target.closest("[data-close-quiz]")) quiz.close();
    if (e.target.closest("#quiz [data-open]")) quiz.close();
  });
  quiz.addEventListener("click", (e) => { if (e.target === quiz) quiz.close(); });

  /* ---------------- FAQ ---------------- */
  $("#faqList").innerHTML = S.faq.map(([q, a], i) => `
    <div class="qa"><h3 style="margin:0;font-size:inherit"><button type="button" aria-expanded="false" aria-controls="qa${i}" id="qb${i}">${esc(q)}<i aria-hidden="true"></i></button></h3>
    <div class="qa__a" id="qa${i}" role="region" aria-labelledby="qb${i}"><div><p>${esc(a)}</p></div></div></div>`).join("");
  $("#faqList").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const qa = b.closest(".qa"); const open = !qa.classList.contains("is-open");
    qa.classList.toggle("is-open", open); b.setAttribute("aria-expanded", String(open));
  });

  /* ---------------- CONTACT LINKS + FAB ---------------- */
  const C = S.contact; const links = [];
  const waUrl = C.whatsapp ? `https://wa.me/${String(C.whatsapp).replace(/\D/g, "")}` : null;
  if (waUrl) links.push([waUrl, ICON.wa, "تواصل عبر واتساب", "WhatsApp"]);
  if (igUrl) links.push([igUrl, ICON.ig, "Instagram", "@" + C.instagram]);
  if (C.linkedin) links.push([C.linkedin, ICON.in, "LinkedIn", "Zein Joukhadar"]);
  if (C.email) links.push(["mailto:" + C.email, ICON.mail, "البريد الإلكتروني", C.email]);
  $("#contactLinks").innerHTML = links.map(([u, i, t, s]) => `<li><a href="${esc(u)}" ${u.startsWith("http") ? 'target="_blank" rel="noopener"' : ""}>${i}<div><b>${esc(t)}</b><span>${esc(s)}</span></div></a></li>`).join("") +
    `<li><a href="#programs">${ICON.stack.replace("<svg", '<svg style="stroke:#7FAAFF;fill:none;stroke-width:1.6"')}<div><b>تصفح التدريبات</b><span>17 training programs</span></div></a></li>`;
  const fab = $("#fab");
  fab.classList.toggle("is-hidden", scrollY < innerHeight * .7);
  if (waUrl) { fab.href = waUrl; fab.target = "_blank"; fab.rel = "noopener"; fab.setAttribute("aria-label", "تواصل عبر واتساب"); }
  else if (igUrl) { fab.href = igUrl; fab.target = "_blank"; fab.rel = "noopener"; fab.classList.add("is-ig"); fab.setAttribute("aria-label", "راسلني على إنستغرام"); fab.innerHTML = ICON.ig.replace(/<rect[^>]*\/>/, ""); }

  /* ---------------- FORMS ---------------- */
  const trainingSelect = $("[data-trainings]");
  trainingSelect.innerHTML = `<option value="">اختر التدريب</option>` + S.tracks.map((t) =>
    `<optgroup label="${esc(t.ar)}">${visible.filter((x) => x.track === t.id).map((x) => `<option value="${esc(x.ar)}" data-id="${x.id}"${x.locked || isFull(x) ? " disabled" : ""}>${esc(x.ar)}${x.locked ? " — التسجيل مغلق" : isFull(x) ? " — اكتمل العدد" : ""}</option>`).join("")}</optgroup>`).join("");
  $("[data-areas]").innerHTML = `<option value="">اختر المجال</option>` + S.consulting.areas.map((a) => `<option>${esc(a)}</option>`).join("");
  $("[data-packages]").innerHTML = `<option value="">اختر الباقة</option>` + S.consulting.packages.map((p) => `<option value="${p.id}">${p.id} — ${esc(p.sub)} (${Z.fmt(p, "price")})</option>`).join("");
  $("[data-corp]").innerHTML = `<option value="">اختر المجال</option>` + S.corporate.areas.map((a) => `<option>${esc(a)}</option>`).join("");

  const bookTabs = $(".booking__tabs");
  const showForm = tabs(bookTabs, (btn) => {
    $$(".booking .form").forEach((f) => (f.hidden = f.id !== "form-" + btn.dataset.form));
    const f = $("#form-" + btn.dataset.form);
    if (hasGsap && !reduce) gsap.from(f.querySelectorAll(".f, .check, .btn"), { y: 12, opacity: 0, stagger: .02, duration: .35, ease: "power2.out", clearProps: "all" });
  });
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-book]"); if (!a) return;
    if (sheet.open) sheet.close();
    const kind = a.dataset.book;
    showForm(kind);
    if (kind === "training") {
      if (a.dataset.training) { const t = visible.find((x) => x.id === a.dataset.training); trainingSelect.value = t ? t.ar : ""; }
      if (a.dataset.mode) { const r = $(`#form-training input[name="النمط"][value="${a.dataset.mode}"]`); if (r) r.checked = true; }
    }
    if (kind === "consult" && a.dataset.package) $("[data-packages]").value = a.dataset.package;
  });

  $$(".booking .form").forEach((form) => {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const msg = $(".form__msg", form); msg.className = "form__msg"; msg.textContent = "";
      $$(".err", form).forEach((x) => x.remove()); $$(".is-bad", form).forEach((x) => x.classList.remove("is-bad"));
      let firstBad = null;
      $$("input, select, textarea", form).forEach((el) => {
        if (el.checkValidity()) return;
        const wrap = el.closest(".f, .check"); wrap.classList.add("is-bad");
        if (wrap.classList.contains("f")) {
          const m = document.createElement("span"); m.className = "err";
          m.textContent = el.validity.typeMismatch ? "اكتب بريداً إلكترونياً صحيحاً." : "هذا الحقل مطلوب.";
          wrap.append(m);
        }
        firstBad = firstBad || el;
      });
      if (firstBad) { firstBad.focus(); msg.className = "form__msg bad"; msg.textContent = "أكمل الحقول المحددة بالأحمر."; return; }

      const data = Object.fromEntries(new FormData(form).entries());
      data["نوع الطلب"] = form.dataset.kind;
      const text = `${form.dataset.kind}\n` + Object.entries(data).filter(([k, v]) => v && k !== "الموافقة" && k !== "نوع الطلب").map(([k, v]) => `${k}: ${v}`).join("\n");
      const btn = $("button[type=submit]", form); const label = btn.textContent;

      if (C.formEndpoint) {
        btn.disabled = true; btn.textContent = "جارٍ الإرسال…";
        try {
          const gas = /script\.google(usercontent)?\.com/.test(C.formEndpoint);
          data["الوقت"] = new Date().toLocaleString("ar-SY-u-nu-latn");
          const r = await fetch(C.formEndpoint, gas
            ? { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(data) }
            : { method: "POST", headers: { "Accept": "application/json", "Content-Type": "application/json" }, body: JSON.stringify(data) });
          if (!r.ok) throw new Error(r.status);
          form.reset(); msg.className = "form__msg ok";
          msg.textContent = form.id === "form-training" ? "شكراً لاهتمامك بتدريباتنا. تم استلام طلبك، وسيتم التواصل معك لتأكيد التفاصيل والمواعيد وآلية الدفع." : "تم استلام طلبك، وسيتم التواصل معك قريباً.";
        } catch {
          msg.className = "form__msg bad"; msg.textContent = "لم يصل الطلب بسبب مشكلة في الاتصال. حاول مرة أخرى أو تواصل عبر إنستغرام.";
        } finally { btn.disabled = false; btn.textContent = label; }
        return;
      }
      const via = C.sendVia || "instagram";
      const order = [via, "whatsapp", "instagram", "email"].filter((v, i, arr) => arr.indexOf(v) === i);
      const channel = order.find((v) => (v === "whatsapp" && waUrl) || (v === "instagram" && igUrl) || (v === "email" && C.email));
      if (channel === "whatsapp") {
        window.open(`${waUrl}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
        msg.className = "form__msg ok"; msg.textContent = "فتحنا واتساب ومعه نص طلبك. اضغط إرسال هناك لإتمام الطلب.";
      } else if (channel === "email") {
        location.href = `mailto:${C.email}?subject=${encodeURIComponent(form.dataset.kind)}&body=${encodeURIComponent(text)}`;
        msg.className = "form__msg ok"; msg.textContent = "فتحنا بريدك ومعه نص طلبك. اضغط إرسال لإتمام الطلب.";
      } else if (channel === "instagram") {
        openSent(text, form);
      }
    });
  });

  /* ---------------- send by Instagram: copy the request, then open the chat ---------------- */
  function copyText(t) {
    const fallback = () => {
      const ta = document.createElement("textarea"); ta.value = t; ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;top:0;left:0;opacity:0"; document.body.append(ta); ta.select();
      let ok = false; try { ok = document.execCommand("copy"); } catch {} ta.remove(); return ok;
    };
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t).then(() => true, fallback);
    return Promise.resolve(fallback());
  }
  const sent = $("#sent");
  function openSent(text, form) {
    $("#sentText").textContent = text;
    $("#sentGo").href = `https://ig.me/m/${encodeURIComponent(C.instagram)}`;
    const state = $("#sentCopied");
    copyText(text).then((ok) => { state.textContent = ok ? "تم نسخ نص الطلب." : "اضغط «نسخ الطلب» قبل فتح المحادثة."; state.classList.toggle("bad", !ok); });
    if (typeof sent.showModal === "function") sent.showModal(); else sent.setAttribute("open", "");
    sent.dataset.form = form.id;
  }
  $("#sentCopy").addEventListener("click", () => copyText($("#sentText").textContent).then((ok) => {
    const st = $("#sentCopied"); st.textContent = ok ? "تم نسخ نص الطلب." : "لم يُنسخ تلقائياً. حدّد النص وانسخه يدوياً."; st.classList.toggle("bad", !ok);
  }));
  $("#sentGo").addEventListener("click", () => {
    const f = document.getElementById(sent.dataset.form);
    const m = f && $(".form__msg", f);
    if (m) { m.className = "form__msg ok"; m.textContent = "الصق نص الطلب في محادثة إنستغرام واضغط إرسال. سنتواصل معك لتأكيد التفاصيل."; }
    setTimeout(() => sent.close(), 300);
  });
  $$("[data-close-sent]").forEach((b) => b.addEventListener("click", () => sent.close()));
  sent.addEventListener("click", (e) => { if (e.target === sent) sent.close(); });

  /* ---------------- generic tabs (roving) ---------------- */
  function tabs(list, onSelect) {
    const btns = $$('[role="tab"]', list);
    const select = (b, focus) => {
      if (typeof b === "string") b = btns.find((x) => x.dataset.form === b || x.dataset.fmt === b);
      if (!b) return;
      btns.forEach((x) => { const on = x === b; x.setAttribute("aria-selected", String(on)); x.tabIndex = on ? 0 : -1; });
      if (focus) b.focus();
      onSelect(b);
    };
    list.addEventListener("click", (e) => { const b = e.target.closest('[role="tab"]'); if (b) select(b); });
    list.addEventListener("keydown", (e) => {
      const i = btns.indexOf(document.activeElement); if (i < 0) return;
      const vertical = getComputedStyle(list).display === "grid" && list.classList.contains("formats__switch") && innerWidth > 960;
      const next = vertical ? "ArrowDown" : "ArrowLeft", prev = vertical ? "ArrowUp" : "ArrowRight"; // RTL
      if (e.key === next) { e.preventDefault(); select(btns[(i + 1) % btns.length], true); }
      if (e.key === prev) { e.preventDefault(); select(btns[(i - 1 + btns.length) % btns.length], true); }
    });
    return select;
  }

  /* ---------------- PHONE PREVIEW (desktop only) ---------------- */
  const dev = $("#devPrev");
  if (dev && !EMBED) {
    const frame = $("#devFrame"), stage = $(".dev__stage", dev);
    const SIZES = { phone: [390, 844], small: [360, 640], tablet: [820, 1180] };
    let cur = "phone";
    const fit = () => {
      const [w, hgt] = SIZES[cur];
      const pad = cur === "tablet" ? 28 : 24;
      const k = Math.min(1, (stage.clientHeight - 20) / (hgt + pad), (stage.clientWidth - 20) / (w + pad));
      const shell = $(".dev__shell", dev);
      shell.style.setProperty("--w", w + "px"); shell.style.setProperty("--h", hgt + "px"); shell.style.setProperty("--k", k);
      shell.dataset.kind = cur;
      $$("[data-dev]", dev).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.dev === cur)));
    };
    const open = () => {
      const u = new URL(location.href); u.hash = ""; u.searchParams.set("embed", "1");
      if (EN) u.searchParams.set("lang", "en");
      frame.src = u.toString();
      if (typeof dev.showModal === "function") dev.showModal(); else dev.setAttribute("open", "");
      fit();
    };
    const close = () => { dev.close(); frame.src = "about:blank"; };
    $$("[data-phone-preview]").forEach((b) => b.addEventListener("click", open));
    $$("[data-dev]", dev).forEach((b) => b.addEventListener("click", () => { cur = b.dataset.dev; fit(); }));
    $("[data-dev-close]", dev).addEventListener("click", close);
    dev.addEventListener("click", (e) => { if (e.target === dev || e.target === stage) close(); });
    dev.addEventListener("cancel", (e) => { e.preventDefault(); close(); });
    addEventListener("resize", () => { if (dev.open) fit(); });
  }

  /* ---------------- NAV ---------------- */
  const nav = $("#nav"), burger = $(".nav__burger"), menu = $("#menu");
  let lastY = scrollY;
  addEventListener("scroll", () => {
    const y = scrollY;
    nav.classList.toggle("is-hidden", y > lastY && y > innerHeight * .6 && menu.hidden);
    fab.classList.toggle("is-hidden", y < innerHeight * .7);
    lastY = y;
  }, { passive: true });
  const setMenu = (open) => {
    burger.setAttribute("aria-expanded", String(open)); burger.setAttribute("aria-label", open ? "إغلاق القائمة" : "فتح القائمة");
    menu.hidden = !open; document.documentElement.style.overflow = open ? "hidden" : "";
    if (open && hasGsap && !reduce) gsap.from($$("a", menu), { y: 30, opacity: 0, stagger: .05, duration: .5, ease: "power3.out" });
  };
  burger.addEventListener("click", () => setMenu(menu.hidden));
  menu.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) { setMenu(false); burger.focus(); } });
  const navLinks = $$(".nav__links a");
  const io = new IntersectionObserver((ents) => ents.forEach((en) => {
    if (en.isIntersecting) navLinks.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === "#" + en.target.id));
  }), { rootMargin: "-45% 0px -50% 0px" });
  ["programs", "consulting", "corporate", "about", "faq"].forEach((id) => io.observe(document.getElementById(id)));

  /* ---------------- pointer spotlight + magnetic ---------------- */
  document.addEventListener("pointermove", (e) => {
    const el = e.target.closest && e.target.closest("[data-spot]"); if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", e.clientX - r.left + "px"); el.style.setProperty("--my", e.clientY - r.top + "px");
  }, { passive: true });
  if (hasGsap && !reduce && matchMedia("(hover:hover)").matches) {
    document.addEventListener("pointermove", (e) => {
      const m = e.target.closest && e.target.closest(".magnetic");
      $$(".magnetic.is-mag").forEach((x) => { if (x !== m) { x.classList.remove("is-mag"); gsap.to(x, { x: 0, y: 0, duration: .6, ease: "elastic.out(1,.4)" }); } });
      if (!m) return;
      const r = m.getBoundingClientRect();
      m.classList.add("is-mag");
      gsap.to(m, { x: (e.clientX - r.left - r.width / 2) * .28, y: (e.clientY - r.top - r.height / 2) * .35, duration: .4, ease: "power3.out" });
    }, { passive: true });
  }

  /* ---------------- count up ---------------- */
  function countUp(el) {
    const end = +el.dataset.count; const suf = el.dataset.suffix || "";
    if (!hasGsap || reduce) { el.textContent = end + suf; return; }
    const o = { v: 0 }; gsap.to(o, { v: end, duration: 1.4, ease: "power3.out", onUpdate: () => (el.textContent = Math.round(o.v) + suf) });
  }

  /* =========================================================
     HERO — sweeping curtain between two trapezoids
     ========================================================= */
  const hero = $(".hero"), frame = $(".hero__frame"), curtain = $(".hero__curtain");
  const heroText = $(".hero__text"), curtainCopy = $(".hero__curtain-copy");
  window.ZJ = window.ZJ || {}; ZJ.cx = .25; ZJ.mx = 0; ZJ.my = 0; ZJ.sweep = 0;
  const POLY = {
    left: "polygon(0% 0%, 56% 0%, 44% 100%, 0% 100%)",
    full: "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)",
    right: "polygon(56% 0%, 100% 0%, 100% 100%, 44% 100%)"
  };
  let side = "left", busy = false;
  const desktop = matchMedia("(min-width: 961px)");

  // the hero has two messages: one with the logo on the left, one with it on the right
  const HERO = (T.hero && T.hero.length) ? T.hero : null;
  function heroHTML(v) {
    return `<p class="hero__role" dir="ltr">${esc(v.role)}</p>
      <h1 class="hero__title">${(v.title || []).map((l) => `<span class="ln"><span>${esc(l)}</span></span>`).join("")}</h1>
      <p class="hero__lead">${esc(v.lead)}</p>
      <ul class="hero__facts" aria-label="بالأرقام">${(v.facts || []).map(([n, l]) => `<li><b${/^\d+$/.test(n) ? ` data-count="${n}"` : ""}>${esc(n)}</b><span>${esc(l)}</span></li>`).join("")}</ul>
      <div class="hero__actions">
        ${v.primary ? `<a class="btn btn--blue magnetic" href="${esc(v.primary[1])}"${v.primary[1] === "#corporate" ? ' data-book="corporate"' : ""}>${esc(v.primary[0])}</a>` : ""}
        ${v.secondary ? `<a class="btn btn--ghost magnetic" href="${esc(v.secondary[1])}">${esc(v.secondary[0])}</a>` : ""}
      </div>`;
  }
  if (HERO) heroText.innerHTML = heroHTML(HERO[0]);
  else {
    const title = $(".hero__title");
    title.innerHTML = title.innerHTML.split(/<br\s*\/?>/i).map((l) => `<span class="ln"><span>${l.trim()}</span></span>`).join("");
  }
  const showHero = (to) => { if (HERO && HERO[to === "left" ? 0 : 1]) { heroText.innerHTML = heroHTML(HERO[to === "left" ? 0 : 1]); $$("[data-count]", heroText).forEach(countUp); } };

  function sweep(to) {
    if (busy || to === side || !desktop.matches) return;
    busy = true; side = to; hero.classList.add("is-touched");
    const textLeft = to === "left" ? "57%" : "4%";
    const copyLeft = to === "left" ? "3%" : "47%";
    if (!hasGsap || reduce) {
      curtain.style.clipPath = POLY[to]; heroText.style.left = textLeft; curtainCopy.style.left = copyLeft; showHero(to);
      ZJ.cx = to === "left" ? .25 : .75; frame.style.setProperty("--gx", ZJ.cx * 100 + "%"); frame.dataset.side = to; busy = false; return;
    }
    const tl = gsap.timeline({ onComplete: () => { busy = false; frame.dataset.side = to; checkPointer(); } });
    tl.to(curtain, { clipPath: POLY.full, duration: .5, ease: "power3.in" }, 0)
      .to([heroText, curtainCopy], { opacity: 0, y: -14, duration: .3, ease: "power2.in" }, 0)
      .to(ZJ, { sweep: 1, duration: .5, ease: "power2.in" }, 0)
      .add(() => { heroText.style.left = textLeft; curtainCopy.style.left = copyLeft; showHero(to); }, .5)
      .to(ZJ, { cx: to === "left" ? .25 : .75, duration: 1, ease: "power3.inOut", onUpdate: () => frame.style.setProperty("--gx", ZJ.cx * 100 + "%") }, 0)
      .to(curtain, { clipPath: POLY[to], duration: .6, ease: "power3.out" }, .5)
      .to(ZJ, { sweep: 0, duration: .6, ease: "power2.out" }, .5)
      .fromTo([heroText, curtainCopy], { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: .55, ease: "power3.out", stagger: .06 }, .62);
  }
  let px = null;
  function checkPointer() {
    if (px == null) return;
    // the text comes to where the pointer is; the logo curtain moves to the other side
    if (side === "left" && px < .4) sweep("right");
    else if (side === "right" && px > .6) sweep("left");
  }
  frame.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const r = frame.getBoundingClientRect();
    px = (e.clientX - r.left) / r.width;
    ZJ.mx = px * 2 - 1; ZJ.my = ((e.clientY - r.top) / r.height) * 2 - 1;
    if (introDone) checkPointer();
  });
  frame.addEventListener("pointerleave", () => { px = null; ZJ.mx = 0; ZJ.my = 0; });
  // phones and tablets held upright: the two trapezoids sit side by side at the top of the hero,
  // and swap on a tap or on their own every few seconds
  const split = matchMedia("(max-width: 960px) and (orientation: portrait)");
  function swapPhone(to) {
    if (busy || to === side || !split.matches || !introDone) return;
    busy = true; side = to; frame.dataset.side = to; hero.classList.add("is-touched");
    const setGx = () => frame.style.setProperty("--gx", ZJ.cx * 100 + "%");
    if (!hasGsap || reduce) { ZJ.cx = to === "left" ? .25 : .75; setGx(); showHero(to); busy = false; return; }
    gsap.to(ZJ, { cx: to === "left" ? .25 : .75, duration: .75, ease: "power3.inOut", onUpdate: setGx });
    gsap.to(ZJ, { sweep: 1, duration: .35, ease: "power2.in", yoyo: true, repeat: 1 });
    gsap.to(heroText, { opacity: 0, duration: .22, ease: "power1.in", onComplete: () => {
      showHero(to);
      gsap.fromTo(heroText, { opacity: 0 }, { opacity: 1, duration: .4, delay: .08, ease: "power2.out", onComplete: () => { busy = false; } });
    } });
  }
  let heroSeen = true, autoT = 0;
  new IntersectionObserver(([en]) => { heroSeen = en.isIntersecting; }).observe(frame);
  function autoSwap() {
    clearTimeout(autoT);
    autoT = setTimeout(() => {
      if (split.matches && introDone && heroSeen && !document.hidden && !ZJ.modal && !reduce) swapPhone(side === "left" ? "right" : "left");
      autoSwap();
    }, 6500);
  }
  autoSwap();
  frame.addEventListener("click", (e) => {
    if (!split.matches || e.target.closest("a, button, input, select, textarea")) return;
    const r = frame.getBoundingClientRect();
    const splitH = curtain.getBoundingClientRect().height;
    if (e.clientY - r.top > splitH) return;
    swapPhone(side === "left" ? "right" : "left"); autoSwap();
  });
  // keep the layout right when the screen size or orientation changes
  function resetHero() {
    curtain.style.clipPath = desktop.matches ? POLY.left : ""; heroText.style.left = ""; curtainCopy.style.left = "";
    heroText.style.opacity = ""; side = "left"; frame.dataset.side = "left"; ZJ.cx = .25;
    frame.style.setProperty("--gx", "25%"); showHero("left"); busy = false;
  }
  desktop.addEventListener("change", resetHero);
  split.addEventListener("change", resetHero);

  /* =========================================================
     INTRO
     ========================================================= */
  let introDone = false;
  const intro = $("#intro");
  const finishIntro = () => {
    if (introDone) { heroEnter(); return; } introDone = true;
    intro.remove(); document.documentElement.style.overflow = "";
    try { sessionStorage.setItem("zjIntro", "1"); } catch {}
    heroEnter();
  };
  let entered = false;
  function heroEnter() {
    if (entered) return; entered = true;
    $$(".hero__facts [data-count]").forEach(countUp);
    if (!hasGsap || reduce) return;
    gsap.from(".hero__title .ln > span", { yPercent: 110, duration: 1, stagger: .09, ease: "power4.out" });
    gsap.from([".hero__role", ".hero__lead", ".hero__facts", ".hero__actions"], { y: 24, opacity: 0, duration: .8, stagger: .08, delay: .25, ease: "power3.out" });
    gsap.from(".hero__curtain-copy", { y: 40, opacity: 0, duration: 1, delay: .3, ease: "power3.out" });
    gsap.fromTo("#nav", { opacity: 0 }, { opacity: 1, duration: .9, delay: .2, ease: "power2.out", clearProps: "opacity,transform" });
    ZJ.introDone = true;
    if (ZJ.enter) ZJ.enter();
    document.dispatchEvent(new Event("zj:intro-done"));
  }
  async function runIntro() {
    if (reduce || !hasGsap || EMBED) return finishIntro();
    document.documentElement.style.overflow = "hidden";
    const seen = (() => { try { return sessionStorage.getItem("zjIntro"); } catch { return null; } })();
    const svg = $(".intro__logo", intro);
    try {
      const txt = window.ZJ_LOGO.horizontal;
      svg.innerHTML = new DOMParser().parseFromString(txt, "image/svg+xml").documentElement.innerHTML;
    } catch { return finishIntro(); }
    const paths = $$("path", svg);
    paths.forEach((p) => {
      const L = p.getTotalLength ? p.getTotalLength() : 2000;
      p.style.stroke = p.getAttribute("fill"); p.style.strokeDasharray = L; p.style.strokeDashoffset = L;
    });
    const mark = paths.slice(0, 2), word = paths.slice(2);
    // wrap the mark in a group so scaling never touches the paths' own transforms
    const mg = document.createElementNS("http://www.w3.org/2000/svg", "g");
    svg.insertBefore(mg, mark[0]); mark.forEach((p) => mg.append(p));
    const sp = seen ? .4 : .8;
    const fontsReady = (document.fonts && document.fonts.ready) ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2500))]) : Promise.resolve();
    const tl = gsap.timeline({ onComplete: finishIntro });
    tl.to(mark, { strokeDashoffset: 0, duration: 1.3 * sp, ease: "power2.inOut", stagger: .1 })
      .to(word, { strokeDashoffset: 0, duration: 1.1 * sp, ease: "power2.inOut", stagger: .03 }, .25 * sp)
      .to(paths, { fillOpacity: 1, duration: .5 * sp, ease: "power1.out" }, 1.05 * sp)
      .to(paths, { strokeOpacity: 0, duration: .4 * sp }, 1.3 * sp)
      .from(mg, { scale: .85, svgOrigin: "507 965", duration: .9 * sp, ease: "back.out(2)" }, 1.0 * sp)
      .to(".intro__tag span", { opacity: 1, y: 0, duration: .5 * sp, stagger: .15 * sp, ease: "power2.out", startAt: { y: 12 } }, 1.35 * sp)
      .to({}, { duration: .25 * sp })
      .add(() => { tl.pause(); fontsReady.then(() => tl.resume()); })
      .to(".intro__stage", { scale: .92, opacity: 0, duration: .5, ease: "power2.in" })
      .to(".intro__half--a", { xPercent: -100, duration: 1.05, ease: "power4.inOut" }, ">-0.15")
      .to(".intro__half--b", { xPercent: 100, duration: 1.05, ease: "power4.inOut" }, "<")
      .add(() => { intro.classList.add("is-done"); document.documentElement.style.overflow = ""; heroEnter(); introDone = true; }, "<0.35")
      .add(() => { intro.remove(); try { sessionStorage.setItem("zjIntro", "1"); } catch {} });
    const skip = () => { tl.progress(1); };
    $(".intro__skip", intro).addEventListener("click", skip);
    // any click, tap, wheel or swipe skips the intro
    ["pointerdown", "wheel", "touchstart"].forEach((ev) => intro.addEventListener(ev, skip, { passive: true, once: true }));
    addEventListener("keydown", function k(e) { if (e.key === "Escape" || e.key === "Enter") { skip(); removeEventListener("keydown", k); } });
  }
  runIntro();

  /* =========================================================
     SCROLL MOMENTS
     ========================================================= */
  // word-by-word light in the manifesto
  const mt = $("[data-words]");
  mt.innerHTML = mt.textContent.trim().split(/\s+/).map((w) => `<span class="w">${w}</span> `).join("");
  const words = $$(".w", mt);

  // fade-in as things come into view. Only what sits below the screen is hidden,
  // so a reload, a jump to a link or a failed script can never leave content invisible.
  (function reveal() {
    if (reduce || !("IntersectionObserver" in window)) return;
    const SEL = ".sec-head, .filters, .note, .consulting .lead, .manifesto__body, .marquee, .why__intro, .about__copy, .about__portrait, .corporate__copy, .steps, .formats__switch, .formats__panel, .faq__grid > div:first-child, .contact__copy, .booking, .empty, .areas, .footer__big, .footer__grid, .card, .track, .pkg, .why__list li, .qa, .insta, .values li";
    const els = $$(SEL).filter((el) => !el.closest(".hero, dialog"));
    const done = (el) => { el.classList.remove("rv", "in"); el.style.transitionDelay = ""; };
    const show = (el, delay = 0) => {
      if (!el.classList.contains("rv") || el.classList.contains("in")) return;
      el.style.transitionDelay = delay + "s"; el.classList.add("in");
      const end = (e) => { if (e.target === el && e.propertyName === "opacity") { el.removeEventListener("transitionend", end); done(el); } };
      el.addEventListener("transitionend", end);
      setTimeout(() => done(el), 1800 + delay * 1000);
    };
    els.forEach((el) => { if (el.getBoundingClientRect().top > innerHeight * .9) el.classList.add("rv"); });
    const io = new IntersectionObserver((entries) => {
      const coming = entries.filter((en) => en.isIntersecting).map((en) => en.target)
        .sort((x, y) => x.getBoundingClientRect().top - y.getBoundingClientRect().top || x.getBoundingClientRect().left - y.getBoundingClientRect().left);
      coming.forEach((el, i) => { show(el, Math.min(i, 5) * .1); io.unobserve(el); });
      entries.forEach((en) => { if (!en.isIntersecting && en.boundingClientRect.bottom < 0) { show(en.target); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -6% 0px" });
    els.forEach((el) => el.classList.contains("rv") && io.observe(el));
    // anything the page jumped past (a menu link) is shown straight away
    let t = 0;
    addEventListener("scroll", () => {
      if (t) return; t = setTimeout(() => { t = 0; $$(".rv:not(.in)").forEach((el) => { if (el.getBoundingClientRect().bottom < 0) show(el); }); }, 150);
    }, { passive: true });
  })();

  if (hasGsap && window.ScrollTrigger && !reduce) {
    ScrollTrigger.create({ trigger: mt, start: "top 85%", end: "bottom 45%", scrub: true,
      onUpdate: (s) => { const n = Math.round(s.progress * words.length); words.forEach((w, i) => w.classList.toggle("is-lit", i < n)); } });


    // corporate steps progress line
    const stepsLis = $$("li", stepsEl);
    ScrollTrigger.create({ trigger: stepsEl, start: "top 70%", end: "bottom 55%", scrub: true,
      onUpdate: (s) => { stepsEl.style.setProperty("--p", s.progress); const n = Math.ceil(s.progress * stepsLis.length); stepsLis.forEach((li, i) => li.classList.toggle("is-on", i < n)); } });

    gsap.fromTo(".footer__big", { xPercent: 5 }, { xPercent: -5, ease: "none", scrollTrigger: { trigger: ".footer", start: "top bottom", end: "bottom bottom", scrub: true } });

    $$("#stats [data-count]").forEach((el) => ScrollTrigger.create({ trigger: el, start: "top 90%", once: true, onEnter: () => countUp(el) }));
    addEventListener("load", () => ScrollTrigger.refresh());
  } else {
    words.forEach((w) => w.classList.add("is-lit"));
    stepsEl.style.setProperty("--p", 1); $$("li", stepsEl).forEach((li) => li.classList.add("is-on"));
  }
})();
