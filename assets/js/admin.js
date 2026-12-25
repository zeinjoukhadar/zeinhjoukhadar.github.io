/* Zein Joukhadar — dashboard.
   Edits window.SITE (assets/js/data.js) and saves it to GitHub, which rebuilds the site. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage blocked */ } },
    del(k) { try { localStorage.removeItem(k); } catch { /* storage blocked */ } }
  };
  if (!window.SITE) { document.body.innerHTML = "<p style='padding:30px'>لم يُحمَّل ملف المحتوى. حدّثي الصفحة.</p>"; return; }

  const Z = window.ZJP;
  const normalize = (o) => {
    const s = clone(o);
    s.pricing = s.pricing || { currency: "USD", rate: null };
    s.texts = s.texts || {}; s.contact = s.contact || {};
    ["testimonials", "gallery", "partners", "faq", "stats"].forEach((k) => { s[k] = s[k] || []; });
    return s;
  };
  let liveRaw = JSON.stringify(window.SITE);      // what the site had when this page loaded
  let S = normalize(window.SITE);
  let base = JSON.stringify(S);
  const isDirty = () => JSON.stringify(S) !== base;

  /* the address of the site, whether this page is opened as /admin or /admin.html */
  const BASE = location.href.replace(/[#?].*$/, "").replace(/admin(\.html)?\/?$/, "");
  const DRAFT = "zjAdminDraft2", CFG = "zjAdmin";

  /* ---------- state, drafts, messages ---------- */
  let saveT = 0;
  function touched() {
    refreshState();
    clearTimeout(saveT);
    saveT = setTimeout(() => { if (isDirty()) store.set(DRAFT, { base: liveRaw, data: S }); else store.del(DRAFT); }, 300);
  }
  function refreshState() {
    const d = isDirty(), el = $("#state");
    el.classList.toggle("is-dirty", d);
    $("span", el).textContent = d ? "لديكِ تعديلات لم تُنشر" : "كل التعديلات منشورة";
    $("#discardBtn").hidden = !d;
    $("#publishBtn").disabled = !d;
  }
  addEventListener("beforeunload", (e) => { if (isDirty()) { store.set(DRAFT, { base: liveRaw, data: S }); e.preventDefault(); } });

  let toastT = 0;
  function toast(t) { const el = $("#toast"); el.textContent = t; el.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove("on"), 2400); }
  function say(html, kind = "") { const m = $("#msg"); m.hidden = !html; m.className = "msg " + kind; m.innerHTML = html || ""; if (html) scrollTo({ top: 0, behavior: "smooth" }); }
  function copy(t) {
    const manual = () => prompt("انسخي الرابط:", t);
    if (navigator.clipboard && isSecureContext) navigator.clipboard.writeText(t).then(() => toast("تم نسخ الرابط"), manual); else manual();
  }

  /* ---------- binding: every input knows its place in the content ---------- */
  const get = (path) => path.split(".").reduce((o, k) => (o == null ? undefined : o[k]), S);
  function set(path, val) {
    const keys = path.split("."); let o = S;
    keys.slice(0, -1).forEach((k, i) => { if (o[k] == null) o[k] = /^\d+$/.test(keys[i + 1]) ? [] : {}; o = o[k]; });
    o[keys[keys.length - 1]] = val;
  }
  function field(label, path, o = {}) {
    const v = get(path), t = o.type || "text", at = `data-path="${path}" data-type="${t}"`;
    const cls = "f" + (o.wide ? " f--wide" : ""), help = o.help ? `<small>${o.help}</small>` : "";
    if (t === "check") return `<label class="check${o.wide ? " f--wide" : ""}"><input type="checkbox" ${at} ${v ? "checked" : ""}><span>${label}</span></label>`;
    if (t === "select") return `<label class="${cls}">${label}<select ${at}>${o.options.map(([k, l]) => `<option value="${esc(k)}" ${k === v ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>${help}</label>`;
    if (t === "lines" || t === "area") {
      const text = t === "lines" ? (v || []).join("\n") : v ?? "";
      const rows = o.rows || Math.min(14, Math.max(2, t === "lines" ? (v || []).length + 1 : Math.ceil(String(text).length / 75) + 1));
      return `<label class="${cls}">${label}<textarea dir="auto" ${at} rows="${rows}">${esc(text)}</textarea>${help || (t === "lines" ? "<small>كل سطر بند مستقل.</small>" : "")}</label>`;
    }
    const type = t === "num" ? "number" : t === "date" ? "date" : "text";
    return `<label class="${cls}">${label}<input type="${type}" ${at} value="${esc(v ?? "")}" ${type === "number" ? 'min="0" step="any" inputmode="decimal"' : `dir="${o.ltr ? "ltr" : "auto"}"`} placeholder="${esc(o.ph || "")}">${help}</label>`;
  }
  document.addEventListener("input", (e) => {
    const el = e.target.closest("[data-path]"); if (!el) return;
    const t = el.dataset.type, p = el.dataset.path;
    let v = el.value;
    if (t === "check") v = el.checked;
    else if (t === "num") v = el.value === "" ? null : Math.max(0, Number(el.value));
    else if (t === "lines") v = el.value.split("\n").map((x) => x.trim()).filter(Boolean);
    else if (t === "date" || t === "null") v = el.value.trim() || null;
    set(p, v); touched();
    if (/^trainings\.\d+\.ar$/.test(p)) $("#drawerTitle").textContent = v || "تدريب بدون اسم";
    if (p === "pricing.currency") render();
  });

  /* ---------- registration state: one simple choice instead of status + lock ---------- */
  const STATES = [["soon", "قريباً"], ["open", "التسجيل مفتوح"], ["locked", "التسجيل مقفل"], ["full", "اكتمل العدد"], ["request", "حسب الطلب"], ["done", "انتهى"]];
  const stateOf = (t) => (t.locked ? "locked" : t.status || "soon");
  const stateSelect = (t, i) => `<select class="st" data-state="${i}" data-s="${stateOf(t)}" aria-label="حالة ${esc(t.ar)}">${STATES.map(([k, l]) => `<option value="${k}" ${k === stateOf(t) ? "selected" : ""}>${l}</option>`).join("")}</select>`;
  document.addEventListener("change", (e) => {
    const el = e.target.closest("[data-state]"); if (!el) return;
    const i = +el.dataset.state, t = S.trainings[i];
    if (el.value === "locked") t.locked = true; else { t.locked = false; t.status = el.value; }
    el.dataset.s = el.value; touched();
    if (el.value === "open" && !t.date) {
      if (!$("#drawer").open) openDrawer(i);
      const d = $(`[data-path="trainings.${i}.date"]`); if (d) d.focus();
      toast("اختاري تاريخ البداية ليظهر في «التدريبات القادمة»");
    }
  });

  /* ---------- pages ---------- */
  const trackName = (id) => (S.tracks.find((x) => x.id === id) || {}).ar || "";
  const syp = () => S.pricing.currency === "SYP";
  const filter = { q: "", track: "" };
  const head = (t, p, extra = "") => `<div class="head"><div><h1>${t}</h1><p>${p}</p></div>${extra}</div>`;
  const group = (title, body, open) => `<details class="panel" ${open ? "open" : ""}><summary>${title}</summary><div>${body}</div></details>`;
  const V = {};

  V.home = () => {
    const shown = S.trainings.filter((t) => !t.hidden);
    const link = (n, u) => `<div class="link"><b>${n}</b><code>${esc(u)}</code><button class="btn" type="button" data-copy="${esc(u)}">نسخ</button></div>`;
    return head("أهلاً زين", "من هنا تعدّلين محتوى موقعك. عدّلي ما تريدين، عاينيه، ثم انشريه.") +
      (cfg().token ? "" : `<section class="panel"><h2>خطوة أولى قبل النشر</h2><p class="hint">اربطي اللوحة بحسابك على GitHub مرة واحدة على هذا الجهاز، وبعدها يعمل زر «نشر التعديلات».</p><button class="btn btn--main" type="button" data-go="settings">ربط اللوحة</button></section><div style="height:16px"></div>`) +
      `<div class="facts"><div><b>${shown.length}</b><span>تدريباً على الموقع</span></div><div><b>${shown.filter((t) => stateOf(t) === "open").length}</b><span>التسجيل مفتوح</span></div><div><b>${S.testimonials.length}</b><span>آراء متدربين</span></div></div>
      <section class="panel"><h2>روابط للمشاركة</h2><p class="hint">انسخي الرابط وأرسليه، أو ضعيه في البايو على إنستغرام.</p>
        ${link("الموقع", BASE)}${link("صفحة التسجيل", BASE + "register/")}${link("حجز استشارة", BASE + "register/?type=consult")}${link("طلب رأي من متدرب", BASE + "review/")}</section>
      <section class="panel"><h2>تحتاجين مساعدة؟</h2><p class="hint">الدليل يشرح كل مهمة خطوة بخطوة: تغيير سعر، فتح التسجيل، إضافة تدريب أو رأي.</p><button class="btn" type="button" data-go="guide">فتح دليل الاستخدام</button></section>`;
  };

  function rows() {
    const list = S.trainings.map((t, i) => [t, i]).filter(([t]) => (!filter.track || t.track === filter.track) && (!filter.q || `${t.ar} ${t.en}`.toLowerCase().includes(filter.q)));
    if (!list.length) return `<div class="none">لا يوجد تدريب بهذا الاسم. جرّبي كلمة أخرى.</div>`;
    return `<div class="row row--head"><span>التدريب</span><span>سعر المقعد</span><span>سعر الخاص</span><span>حالة التسجيل</span><span style="width:74px"></span></div>` +
      list.map(([t, i]) => `<div class="row ${t.hidden ? "is-hidden" : ""}"><div><b>${esc(t.ar)}</b><small>${t.hidden ? "مخفي عن الموقع" : esc(trackName(t.track))}${t.status === "open" && t.seatsLeft != null ? `، بقي ${t.seatsLeft} من ${t.seatsTotal || 20}` : ""}</small></div><span><bdi>${Z.fmt(t, "group", S)}</bdi></span><span><bdi>${Z.fmt(t, "private", S)}</bdi></span>${stateSelect(t, i)}<button class="btn" type="button" data-edit="${i}">تعديل</button></div>`).join("");
  }
  V.trainings = () => head("التدريبات", "غيّري حالة التسجيل من القائمة مباشرة، واضغطي «تعديل» لتغيير السعر أو الموعد أو النصوص.", `<button class="btn btn--main" type="button" data-add="training">إضافة تدريب</button>`) + `
    <div class="bar"><input type="search" id="q" placeholder="ابحثي عن تدريب" aria-label="ابحثي عن تدريب" value="${esc(filter.q)}">
      <select id="ft" aria-label="المسار"><option value="">كل المسارات</option>${S.tracks.map((x) => `<option value="${esc(x.id)}" ${x.id === filter.track ? "selected" : ""}>${esc(x.ar)}</option>`).join("")}</select></div>
    <div class="list" id="rows">${rows()}</div>
    <div style="height:16px"></div>
    <section class="panel"><h2>عملة الأسعار</h2><p class="hint">تنطبق على كل التدريبات والباقات.</p><div class="grid">
      ${field("العملة", "pricing.currency", { type: "select", options: [["USD", "دولار أمريكي"], ["SYP", "ليرة سورية"]] })}
      ${syp() ? field("سعر الدولار بالليرة", "pricing.rate", { type: "num", help: "اختياري. نحسب به سعر أي تدريب لم تكتبي له سعراً بالليرة." }) : ""}</div></section>
    <section class="panel"><h2>قفل التسجيل دفعة واحدة</h2><p class="hint">مفيد وقت الإجازة. تبقى التدريبات ظاهرة ويتوقف استقبال الطلبات.</p><div class="actions" style="margin-top:0"><button class="btn" type="button" data-lockall="1">قفل كل التدريبات</button><button class="btn" type="button" data-lockall="0">إلغاء القفل عن الكل</button></div></section>`;

  function drawerHTML(i) {
    const t = S.trainings[i], p = `trainings.${i}.`;
    return `
      <section class="panel"><h2>السعر</h2><div class="grid" style="margin-top:12px">
        ${syp() ? field("المقعد الجماعي (ليرة)", p + "groupSyp", { type: "num", ph: S.pricing.rate ? Z.fmt({ group: t.group }, "group", S) : "" }) + field("التدريب الخاص (ليرة)", p + "privateSyp", { type: "num", ph: S.pricing.rate ? Z.fmt({ private: t.private }, "private", S) : "" })
        : field("المقعد الجماعي (دولار)", p + "group", { type: "num" }) + field("التدريب الخاص (دولار)", p + "private", { type: "num" })}</div></section>
      <section class="panel"><h2>التسجيل والموعد</h2><div class="grid" style="margin-top:12px">
        <label class="f">حالة التسجيل${stateSelect(t, i)}</label>
        ${field("تاريخ البداية", p + "date", { type: "date" })}
        ${field("عدد الساعات", p + "hours", { type: "num" })}${field("عدد الجلسات", p + "sessions", { type: "num" })}
        ${field("المقاعد كلها", p + "seatsTotal", { type: "num", ph: "20" })}${field("المقاعد المتبقية", p + "seatsLeft", { type: "num" })}
        <p class="hint f--wide">يظهر عدد المقاعد على الموقع عندما يكون التسجيل مفتوحاً. اتركي «المتبقية» فارغة لإخفائه، واكتبي 0 عند اكتمال العدد.</p></div></section>
      <section class="panel"><h2>النصوص</h2><div class="grid" style="margin-top:12px">
        ${field("الاسم بالعربي", p + "ar")}${field("الاسم بالإنجليزي", p + "en", { ltr: true })}
        ${field("المسار", p + "track", { type: "select", wide: true, options: S.tracks.map((x) => [x.id, x.ar]) })}
        ${field("نبذة", p + "about", { type: "area", wide: true })}${field("لمن هذا التدريب؟", p + "audience", { type: "area", wide: true })}
        ${field("المحاور", p + "topics", { type: "lines", wide: true })}${field("المخرجات", p + "outcomes", { type: "lines", wide: true })}
        ${field("المتطلبات", p + "req", { type: "area", wide: true })}</div></section>
      <section class="panel"><h2>خيارات</h2><div style="display:grid;gap:12px;margin-top:12px">
        ${field("إخفاء التدريب من الموقع", p + "hidden", { type: "check" })}${field("إبراز البطاقة باللون الكحلي", p + "featured", { type: "check" })}</div>
        <div class="actions"><button class="btn" type="button" data-copy="${esc(BASE + "register/?training=" + encodeURIComponent(t.id))}">نسخ رابط التسجيل</button>
          <button class="btn" type="button" data-move="-1" ${i ? "" : "disabled"}>تقديم في الترتيب</button><button class="btn" type="button" data-move="1" ${i < S.trainings.length - 1 ? "" : "disabled"}>تأخير في الترتيب</button>
          <button class="btn" type="button" data-dup>نسخ التدريب</button><button class="btn btn--danger" type="button" data-del="training">حذف التدريب</button></div></section>`;
  }
  let cur = -1;
  function openDrawer(i) {
    cur = i; $("#drawerTitle").textContent = S.trainings[i].ar || "تدريب بدون اسم"; $("#drawerBody").innerHTML = drawerHTML(i);
    const d = $("#drawer"); if (!d.open) d.showModal(); d.scrollTop = 0;
  }
  $("#drawer").addEventListener("close", () => { cur = -1; $("#drawerBody").innerHTML = ""; render(true); });
  $("#drawer").addEventListener("click", (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });

  V.consulting = () => head("الاستشارات والمؤسسات", "باقات الاستشارة ومجالاتها، وتدريبات الشركات.") +
    S.consulting.packages.map((p, i) => group("باقة " + esc(p.id), `<div class="grid">
      ${syp() ? field("السعر (ليرة)", `consulting.packages.${i}.priceSyp`, { type: "num" }) : field("السعر (دولار)", `consulting.packages.${i}.price`, { type: "num" })}
      ${field("الجلسات والمدة", `consulting.packages.${i}.sessions`)}${field("وصف قصير", `consulting.packages.${i}.sub`, { wide: true })}
      ${field("ماذا تشمل الباقة", `consulting.packages.${i}.items`, { type: "lines", wide: true })}
      ${field("إبراز الباقة باللون الأزرق", `consulting.packages.${i}.featured`, { type: "check", wide: true })}</div>`, i === 0)).join("") +
    group("مجالات الاستشارة", `<div class="grid">${field("المجالات", "consulting.areas", { type: "lines", wide: true })}</div>`) +
    group("تدريبات المؤسسات", `<div class="grid">${field("المجالات التدريبية", "corporate.areas", { type: "lines", wide: true })}${field("خطوات العمل بالترتيب", "corporate.steps", { type: "lines", wide: true })}</div>`);

  const GO = [["#programs", "التدريبات"], ["#consulting", "الاستشارات"], ["#corporate", "المؤسسات"], ["#contact", "التسجيل والتواصل"], ["#about", "من أنا"]];
  const hero = (i) => `<div class="grid">${field("العنوان الكبير", `texts.hero.${i}.title`, { type: "lines", rows: 3, wide: true, help: "ثلاثة أسطر قصيرة، كل سطر جملة." })}
    ${field("النص تحت العنوان", `texts.hero.${i}.lead`, { type: "area", wide: true })}${field("السطر الصغير فوق العنوان", `texts.hero.${i}.role`, { wide: true })}
    ${[0, 1, 2].map((k) => field(`الرقم ${k + 1}`, `texts.hero.${i}.facts.${k}.0`) + field("وصفه", `texts.hero.${i}.facts.${k}.1`)).join("")}
    ${[["primary", "الزر الأول"], ["secondary", "الزر الثاني"]].map(([b, l]) => field(l, `texts.hero.${i}.${b}.0`) + field("ينقل إلى", `texts.hero.${i}.${b}.1`, { type: "select", options: GO })).join("")}</div>`;
  V.texts = () => head("نصوص الموقع", "افتحي القسم الذي تريدين تعديله.") +
    group("الواجهة: الرسالة الأولى", hero(0), true) + group("الواجهة: الرسالة الثانية (بعد حركة اللوغو)", hero(1)) +
    group("من أنا", `<div class="grid">${[["aboutBio1", "الفقرة الأولى"], ["aboutBio2", "الفقرة الثانية"], ["aboutQuote", "الاقتباس"], ["vision", "رؤيتي"], ["mission", "رسالتي"]].map(([k, l]) => field(l, "texts." + k, { type: "area", wide: true })).join("")}</div>`) +
    group("المسارات التدريبية", S.tracks.map((t, i) => `<div class="item grid">${field("الاسم بالعربي", `tracks.${i}.ar`)}${field("الاسم بالإنجليزي", `tracks.${i}.en`, { ltr: true })}${field("الوصف", `tracks.${i}.text`, { type: "area", wide: true })}</div>`).join("")) +
    group("الأسئلة الشائعة", S.faq.map((q, i) => `<div class="item"><div class="grid">${field("السؤال", `faq.${i}.0`, { wide: true })}${field("الجواب", `faq.${i}.1`, { type: "area", wide: true })}</div><button class="btn btn--danger" type="button" data-del="faq" data-i="${i}">حذف السؤال</button></div>`).join("") + `<div class="actions"><button class="btn" type="button" data-add="faq">إضافة سؤال</button></div>`) +
    group("نصوص أخرى", `<div class="grid">${field("الجملة الكبيرة تحت الشريط المتحرك", "texts.manifesto", { type: "area", wide: true })}${field("عنوان قسم التواصل", "texts.contactTitle", { wide: true })}${field("الجملة تحته", "texts.contactLead", { wide: true })}</div>`);

  V.proof = () => head("الآراء والأرقام", "ما تتركينه فارغاً لا يظهر على الموقع.") + `
    <section class="panel"><h2>آراء المتدربين</h2><p class="hint">أضيفي آراء حقيقية وافق أصحابها على نشرها. لجمعها أرسلي للمتدربين رابط «طلب رأي» فتصلك على واتساب.</p>
      ${S.testimonials.map((t, i) => `<div class="item"><div class="grid">${field("الاسم", `testimonials.${i}.name`)}${field("التدريب", `testimonials.${i}.training`)}
        ${field("الرأي", `testimonials.${i}.text`, { type: "area", wide: true })}
        <label class="f">التقييم<select data-rate="${i}">${[["", "بدون"], [5, "5 نجوم"], [4, "4 نجوم"], [3, "3 نجوم"], [2, "نجمتان"], [1, "نجمة"]].map(([k, l]) => `<option value="${k}" ${String(t.rating ?? "") === String(k) ? "selected" : ""}>${l}</option>`).join("")}</select></label></div>
        <button class="btn btn--danger" type="button" data-del="tst" data-i="${i}">حذف الرأي</button></div>`).join("")}
      <div class="actions"><button class="btn btn--main" type="button" data-add="tst">إضافة رأي</button><button class="btn" type="button" data-copy="${esc(BASE + "review/")}">نسخ رابط طلب الرأي</button></div></section>
    <section class="panel"><h2>خبرتك بالأرقام</h2><p class="hint">اكتبي أرقاماً فعلية فقط.</p><div class="grid">${S.stats.map((s, i) => field(esc(s.label), `stats.${i}.value`, { type: "num" })).join("")}</div></section>`;
  document.addEventListener("change", (e) => { const el = e.target.closest("[data-rate]"); if (el) { S.testimonials[+el.dataset.rate].rating = el.value ? +el.value : null; touched(); } });

  V.contact = () => head("التواصل والطلبات", "أين يجدك الزوار، وأين تصلك طلباتهم.") + `
    <section class="panel"><h2>حساباتك</h2><p class="hint">الحقل الفارغ لا يظهر على الموقع.</p><div class="grid">
      ${field("رقم واتساب", "contact.whatsapp", { type: "null", ltr: true, help: "مع رمز الدولة، مثل 963955976070." })}${field("البريد الإلكتروني", "contact.email", { type: "null", ltr: true })}
      ${field("حساب إنستغرام", "contact.instagram", { type: "null", ltr: true, help: "الاسم فقط بدون @." })}${field("رابط LinkedIn", "contact.linkedin", { type: "null", ltr: true, ph: "https://www.linkedin.com/in/" })}</div></section>
    <section class="panel"><h2>استقبال الطلبات</h2><p class="hint">عندما يملأ الزائر الاستمارة، يُفتح التطبيق الذي تختارينه ومعه نص الطلب، ثم يضغط الزائر «إرسال».</p><div class="grid">
      ${field("تصلني الطلبات عبر", "contact.sendVia", { type: "select", options: [["whatsapp", "واتساب"], ["instagram", "إنستغرام"], ["email", "البريد"]] })}</div></section>
    ${group("حفظ الطلبات في جدول Google تلقائياً (اختياري)", `<p class="hint" style="margin-bottom:14px">بهذه الطريقة يُحفظ كل طلب في جدول ويصلك بريد، دون أي خطوة إضافية من الزائر. خطوات الإعداد مكتوبة في ملف <a href="https://github.com/${esc(cfg().owner)}/${esc(cfg().repo)}/blob/${esc(cfg().branch)}/tools/google-apps-script.gs" target="_blank" rel="noopener">google-apps-script.gs</a>.</p><div class="grid">${field("رابط الاستقبال", "contact.formEndpoint", { type: "null", ltr: true, wide: true, ph: "https://script.google.com/macros/s/.../exec" })}</div>`)}`;

  /* ---------- GitHub connection ---------- */
  function cfg() {
    const saved = store.get(CFG) || {}, gh = location.hostname.endsWith(".github.io");
    return { owner: saved.owner || (gh ? location.hostname.split(".")[0] : "zeinjoukhadar"), repo: saved.repo || (gh ? BASE.split("/")[3] || location.hostname : "zeinhjoukhadar.github.io"), branch: saved.branch || "main", token: saved.token || "" };
  }
  V.settings = () => {
    const c = cfg();
    return head("ربط النشر", "تُضبط مرة واحدة على كل جهاز تستخدمينه.") + `
    <section class="panel"><h2>مفتاح النشر</h2><p class="hint">المفتاح يسمح لهذه اللوحة بتحديث موقعك. يُحفظ في هذا المتصفح فقط، فلا تربطي اللوحة على جهاز عام.</p>
      <div class="grid"><label class="f f--wide">المفتاح<input id="cToken" type="password" dir="ltr" autocomplete="off" value="${esc(c.token)}" placeholder="github_pat_..."><small>لا تعرفين كيف تنشئينه؟ الخطوة الأولى في <a href="#guide" data-go="guide">دليل الاستخدام</a> تشرح ذلك.</small></label></div>
      <div class="actions"><button class="btn btn--main" type="button" id="saveCfg">حفظ واختبار الربط</button>${c.token ? `<button class="btn btn--danger" type="button" id="forget">حذف المفتاح من هذا الجهاز</button>` : ""}</div></section>
    ${group("إعدادات متقدمة", `<div class="grid grid--3"><label class="f">اسم الحساب<input id="cOwner" dir="ltr" value="${esc(c.owner)}"></label><label class="f">اسم المستودع<input id="cRepo" dir="ltr" value="${esc(c.repo)}"></label><label class="f">الفرع<input id="cBranch" dir="ltr" value="${esc(c.branch)}"></label></div>
      <div class="actions"><button class="btn" type="button" id="download">تنزيل نسخة احتياطية من المحتوى</button></div>`)}`;
  };

  V.guide = () => head("دليل الاستخدام", "كل ما تحتاجينه لإدارة موقعك. القاعدة دائماً: عدّلي، عايني، ثم انشري.", `<button class="btn" type="button" id="printGuide">طباعة الدليل</button>`) + `
    <ol class="guide">
      <li><h2>اربطي اللوحة بحسابك (مرة واحدة)</h2><p>تحتاجين مفتاحاً من GitHub ليعمل زر النشر.</p><ol>
        <li>سجّلي الدخول إلى GitHub بحسابك <bdi>zeinjoukhadar</bdi>، ثم افتحي <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">صفحة إنشاء المفتاح</a>.</li>
        <li>في <bdi>Token name</bdi> اكتبي أي اسم، مثل <bdi>website</bdi>. وفي <bdi>Expiration</bdi> اختاري مدة طويلة.</li>
        <li>في <bdi>Repository access</bdi> اختاري <bdi>Only select repositories</bdi>، ثم مستودع الموقع.</li>
        <li>في <bdi>Permissions</bdi> أضيفي <bdi>Contents</bdi> واجعليها <bdi>Read and write</bdi>.</li>
        <li>اضغطي <bdi>Generate token</bdi>، وانسخي المفتاح، والصقيه في صفحة «ربط النشر».</li></ol><button class="btn" type="button" data-go="settings">فتح ربط النشر</button></li>
      <li><h2>غيّري سعر تدريب أو موعده</h2><ol><li>من «التدريبات» اضغطي «تعديل» بجانب التدريب.</li><li>غيّري السعر أو التاريخ، ثم اضغطي «تم».</li></ol><button class="btn" type="button" data-go="trainings">فتح التدريبات</button></li>
      <li><h2>افتحي التسجيل أو اقفليه</h2><p>من قائمة «حالة التسجيل» بجانب كل تدريب:</p><ul>
        <li><b>التسجيل مفتوح:</b> أضيفي تاريخ البداية وعدد المقاعد المتبقية، فيظهر في «التدريبات القادمة».</li>
        <li><b>التسجيل مقفل:</b> يبقى التدريب ظاهراً ولا يستقبل طلبات.</li><li><b>قريباً:</b> يستطيع الزائر تسجيل اهتمامه فقط.</li></ul>
        <p style="margin-top:8px">كلما حُجز مقعد، حدّثي «المقاعد المتبقية» بنفسك ثم انشري.</p></li>
      <li><h2>أضيفي تدريباً جديداً</h2><ol><li>من «التدريبات» اضغطي «إضافة تدريب» واملئي الاسم والسعر والنصوص.</li><li>يكون التدريب مخفياً في البداية. عندما يجهز، أزيلي علامة «إخفاء التدريب من الموقع» من «خيارات».</li></ol></li>
      <li><h2>أضيفي رأي متدرب</h2><ol><li>انسخي «رابط طلب الرأي» وأرسليه للمتدرب.</li><li>يصلك رأيه على واتساب. إذا وافق على النشر، اضغطي «إضافة رأي» وانسخيه.</li></ol><button class="btn" type="button" data-go="proof">فتح الآراء</button></li>
      <li><h2>عايني ثم انشري</h2><ol><li>اضغطي «معاينة» في الأعلى لتري الموقع بتعديلاتك على الجوال والكمبيوتر.</li><li>اضغطي «نشر التعديلات». يظهر التحديث للجميع خلال دقيقتين تقريباً.</li></ol><p style="margin-top:8px">تعديلاتك محفوظة على جهازك حتى لو أغلقتِ الصفحة، لكنها لا تظهر للزوار قبل النشر.</p></li>
    </ol>
    <div style="height:16px"></div>
    <section class="panel"><h2 style="margin-bottom:14px">أسئلة سريعة</h2><dl class="qa">
      <dt>نشرت ولم يتغير الموقع؟</dt><dd>انتظري دقيقتين ثم حدّثي صفحة الموقع.</dd>
      <dt>ظهرت رسالة أن المفتاح غير صالح؟</dt><dd>انتهت مدته. أنشئي مفتاحاً جديداً كما في الخطوة الأولى.</dd>
      <dt>أخطأت في تعديل؟</dt><dd>قبل النشر اضغطي «تجاهل التعديلات» لتعودي إلى آخر نسخة منشورة.</dd>
      <dt>كيف أغيّر النصوص الإنجليزية؟</dt><dd>هذه اللوحة تعدّل العربية فقط. النصوص الإنجليزية في ملف data-en.js ويعدّلها من يدير الموقع تقنياً. الأسعار والمواعيد والحالات مشتركة بين اللغتين.</dd></dl></section>`;

  /* ---------- navigation ---------- */
  const I = { home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', trainings: '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M4 10h16M9 10v9"/>', consulting: '<path d="M4 5h16v11H11l-4 4v-4H4z"/>', texts: '<path d="M5 6h14M5 11h14M5 16h8"/>', proof: '<path d="M12 4l2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.8-5 2.8 1.1-5.5L4 9.7 9.600 9z"/>', contact: '<rect x="4" y="6" width="16" height="12" rx="2"/><path d="M4 8l8 5 8-5"/>', guide: '<path d="M12 6c-2-1.500-5-1.500-8-1v13c3-.5 6-.5 8 1 2-1.500 5-1.500 8-1V5c-3-.5-6-.5-8 1zM12 6v13"/>', settings: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>' };
  const TABS = [["home", "الرئيسية"], ["trainings", "التدريبات"], ["consulting", "الاستشارات والمؤسسات"], ["texts", "نصوص الموقع"], ["proof", "الآراء والأرقام"], ["contact", "التواصل والطلبات"], null, ["guide", "دليل الاستخدام"], ["settings", "ربط النشر"]];
  let tab = V[location.hash.slice(1)] ? location.hash.slice(1) : "home";
  function render(keep) {
    const y = scrollY, opened = keep ? $$("#view details").map((d) => d.open) : null;
    $("#side").innerHTML = TABS.map((t) => (t ? `<button type="button" data-go="${t[0]}" ${t[0] === tab ? 'aria-current="page"' : ""}><svg viewBox="0 0 24 24" aria-hidden="true">${I[t[0]]}</svg>${t[1]}</button>` : "<hr>")).join("");
    const side = $("#side"), on = $("[aria-current]", side);
    if (on && side.scrollWidth > side.clientWidth) side.scrollLeft += on.getBoundingClientRect().left + on.offsetWidth / 2 - innerWidth / 2;
    $("#view").innerHTML = V[tab]();
    if (opened) $$("#view details").forEach((d, i) => { if (opened[i] != null) d.open = opened[i]; });
    refreshState();
    scrollTo(0, keep ? y : 0);
  }
  function go(t) { tab = t; history.replaceState(null, "", "#" + t); say(""); render(); }

  /* ---------- actions ---------- */
  document.addEventListener("input", (e) => {
    if (e.target.id === "q") { filter.q = e.target.value.trim().toLowerCase(); $("#rows").innerHTML = rows(); }
    if (e.target.id === "ft") { filter.track = e.target.value; $("#rows").innerHTML = rows(); }
  });
  document.addEventListener("click", (e) => {
    const hit = (s) => e.target.closest(s); let b;
    if ((b = hit("[data-go]"))) { e.preventDefault(); go(b.dataset.go); }
    else if ((b = hit("[data-copy]"))) copy(b.dataset.copy);
    else if ((b = hit("[data-edit]"))) openDrawer(+b.dataset.edit);
    else if (hit("[data-close-drawer]")) $("#drawer").close();
    else if ((b = hit("[data-lockall]"))) { const v = b.dataset.lockall === "1"; S.trainings.forEach((t) => { t.locked = v; }); touched(); render(true); toast(v ? "قُفل التسجيل في كل التدريبات" : "أُلغي القفل عن كل التدريبات"); }
    else if ((b = hit("[data-move]"))) { const j = cur + +b.dataset.move; [S.trainings[cur], S.trainings[j]] = [S.trainings[j], S.trainings[cur]]; touched(); cur = j; $("#drawerBody").innerHTML = drawerHTML(j); toast("تغيّر الترتيب"); }
    else if (hit("[data-dup]")) { const c = clone(S.trainings[cur]); c.id = "training-" + Date.now().toString(36); c.ar += " (نسخة)"; c.hidden = true; S.trainings.splice(cur + 1, 0, c); touched(); openDrawer(cur + 1); toast("هذه نسخة مخفية من التدريب"); }
    else if ((b = hit("[data-add]"))) {
      if (b.dataset.add === "training") { filter.q = filter.track = ""; S.trainings.push({ id: "training-" + Date.now().toString(36), track: S.tracks[0].id, ar: "تدريب جديد", en: "New training", about: "", audience: "", topics: [], outcomes: [], req: "", hours: 3, sessions: 1, group: 0, private: 0, status: "soon", date: null, hidden: true }); touched(); openDrawer(S.trainings.length - 1); return; }
      if (b.dataset.add === "faq") S.faq.push(["", ""]);
      if (b.dataset.add === "tst") S.testimonials.push({ name: "", training: "", text: "", rating: null });
      touched(); render(true);
    } else if ((b = hit("[data-del]"))) {
      const k = b.dataset.del, i = +b.dataset.i;
      if (k === "training") { if (confirm(`حذف «${S.trainings[cur].ar}»؟ يمكنك إخفاؤه بدلاً من حذفه.`)) { S.trainings.splice(cur, 1); touched(); $("#drawer").close(); toast("حُذف التدريب"); } return; }
      if (!confirm(k === "faq" ? "حذف هذا السؤال؟" : "حذف هذا الرأي؟")) return;
      (k === "faq" ? S.faq : S.testimonials).splice(i, 1); touched(); render(true);
    } else if (hit("#restoreOld")) { S = normalize(pendingDraft); say(""); touched(); render(); toast("استرجعتِ تعديلاتك"); }
    else if (hit("#dropOld")) { store.del(DRAFT); store.del("zjAdminDraft"); say(""); }
    else if (hit("#printGuide")) print();
    else if (hit("#saveCfg")) saveAndTest();
    else if (hit("#forget")) { const c = store.get(CFG) || {}; delete c.token; store.set(CFG, c); render(); toast("حُذف المفتاح من هذا الجهاز"); }
    else if (hit("#download")) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([fileText()], { type: "text/javascript" })); a.download = "data.js"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
  });
  $("#discardBtn").addEventListener("click", () => { if (!confirm("تجاهل كل التعديلات غير المنشورة؟")) return; S = JSON.parse(base); store.del(DRAFT); render(); toast("عدتِ إلى آخر نسخة منشورة"); });

  /* ---------- preview ---------- */
  const pv = $("#pv"); let mode = "phone";
  function fitPreview() {
    const [w, h] = mode === "phone" ? [390, 844] : [1440, 900], st = $(".pv__stage"), f = $("#pvFrame");
    const k = Math.min(1, (st.clientHeight - 24) / h, (st.clientWidth - 24) / w);
    f.style.cssText = `width:${w}px;height:${h}px;transform:scale(${k})`;
    $(".pv__shell").style.cssText = `width:${w * k}px;height:${h * k}px`;
    $$("[data-pv]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.pv === mode)));
  }
  $("#previewBtn").addEventListener("click", () => { store.set("zjDraft", cleaned()); pv.showModal(); fitPreview(); $("#pvFrame").src = "index.html?preview=1&embed=1&lang=ar"; });
  $$("[data-pv]").forEach((b) => b.addEventListener("click", () => { mode = b.dataset.pv; fitPreview(); }));
  $("[data-close-pv]").addEventListener("click", () => pv.close());
  pv.addEventListener("close", () => { $("#pvFrame").src = "about:blank"; });
  addEventListener("resize", () => { if (pv.open) fitPreview(); });

  /* ---------- checks before publishing ---------- */
  function cleaned() {
    const s = clone(S), c = s.contact;
    if (c.whatsapp) { let n = String(c.whatsapp).replace(/\D/g, "").replace(/^00/, ""); if (/^09\d{8}$/.test(n)) n = "963" + n.slice(1); c.whatsapp = n || null; }
    if (c.instagram) c.instagram = String(c.instagram).replace(/^.*instagram\.com\//, "").replace(/[@/\s]/g, "") || null;
    if (c.linkedin && !/^https?:\/\//.test(c.linkedin)) c.linkedin = "https://" + c.linkedin;
    s.testimonials = s.testimonials.filter((t) => t.name || t.text);
    s.faq = s.faq.filter((q) => q[0] || q[1]);
    return s;
  }
  function problems(s) {
    const out = [];
    s.trainings.filter((t) => !t.hidden).forEach((t) => {
      const n = t.ar && t.ar.trim();
      if (!n) { out.push("يوجد تدريب بدون اسم."); return; }
      if (!t.hours || !t.sessions) out.push(`«${n}»: اكتبي عدد الساعات والجلسات.`);
      if (!Z.value(t, "group", s).n || !Z.value(t, "private", s).n) out.push(`«${n}»: اكتبي سعر المقعد وسعر التدريب الخاص.`);
      if (stateOf(t) === "open" && !t.date) out.push(`«${n}»: التسجيل مفتوح، فاختاري تاريخ البداية.`);
      if (t.seatsLeft != null && t.seatsLeft > (t.seatsTotal || 20)) out.push(`«${n}»: المقاعد المتبقية أكثر من المقاعد كلها.`);
    });
    s.testimonials.forEach((t) => { if (!t.name || !t.text) out.push("يوجد رأي ينقصه الاسم أو النص."); });
    return [...new Set(out)].map(esc);
  }

  /* ---------- publishing ---------- */
  const fileText = () => `/* محتوى الموقع. يُعدَّل من لوحة التحكم admin.html */\nwindow.SITE = ${JSON.stringify(cleaned(), null, 2)};\n`;
  const toB64 = (str) => { let bin = ""; new TextEncoder().encode(str).forEach((b) => { bin += String.fromCharCode(b); }); return btoa(bin); };
  const fromB64 = (b) => new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\s/g, "")), (c) => c.charCodeAt(0)));
  const api = () => {
    const c = cfg();
    return { branch: c.branch, repo: `https://api.github.com/repos/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}`, headers: { Authorization: `Bearer ${c.token}`, Accept: "application/vnd.github+json" } };
  };
  const why = (s) => ({ 401: "المفتاح غير صالح أو انتهت مدته. أنشئي مفتاحاً جديداً من الخطوة الأولى في الدليل.", 403: "المفتاح لا يملك صلاحية الكتابة. اجعلي Contents على Read and write.", 404: "لم نجد مستودع الموقع. تأكدي أن المفتاح يشمل هذا المستودع، ومن اسم الحساب والمستودع في «إعدادات متقدمة».", 409: "تغيّر الموقع أثناء النشر. اضغطي «نشر التعديلات» مرة أخرى." }[s] || (typeof s === "number" ? `لم يقبل GitHub الطلب (رمز ${s}). حاولي بعد قليل.` : "لا يوجد اتصال بـ GitHub. تأكدي من الإنترنت وحاولي مرة أخرى."));
  const readLive = async (g) => {
    const r = await fetch(`${g.repo}/contents/assets/js/data.js?ref=${encodeURIComponent(g.branch)}`, { headers: g.headers, cache: "no-store" });
    if (!r.ok) throw r.status;
    return r.json();
  };

  async function saveAndTest() {
    const v = (id) => $(id).value.trim();
    store.set(CFG, { owner: v("#cOwner"), repo: v("#cRepo"), branch: v("#cBranch") || "main", token: v("#cToken") });
    if (!cfg().token) return say("الصقي المفتاح أولاً.", "bad");
    const b = $("#saveCfg"); b.disabled = true; b.textContent = "جارٍ الاختبار…";
    try { await readLive(api()); render(); say("تم الربط. يمكنك النشر من هذا الجهاز الآن.", "ok"); }
    catch (s) { render(); say(why(s), "bad"); }
  }

  async function publish() {
    const next = cleaned(), bad = problems(next);
    if (bad.length) return say(`أكملي ما يلي ثم انشري:<ul>${bad.map((x) => `<li>${x}</li>`).join("")}</ul>`, "bad");
    if (!cfg().token) { go("settings"); return say("اربطي اللوحة أولاً، ثم اضغطي «نشر التعديلات». تعديلاتك محفوظة."); }
    const btn = $("#publishBtn"); btn.disabled = true; btn.textContent = "جارٍ النشر…";
    try {
      const g = api(), live = await readLive(g), box = {};
      try { new Function("window", fromB64(live.content))(box); } catch { /* unreadable file: publishing repairs it */ }
      if (box.SITE && JSON.stringify(box.SITE) !== liveRaw && !confirm("نُشرت نسخة أحدث من الموقع من جهاز آخر أو قبل قليل. إذا تابعتِ ستحلّ نسختك مكانها. متابعة النشر؟")) return;
      const r = await fetch(`${g.repo}/contents/assets/js/data.js`, { method: "PUT", headers: { ...g.headers, "Content-Type": "application/json" }, body: JSON.stringify({ message: "تحديث المحتوى من لوحة التحكم", content: toB64(fileText()), branch: g.branch, sha: live.sha }) });
      if (!r.ok) throw r.status;
      liveRaw = JSON.stringify(next); S = normalize(next); base = JSON.stringify(S);
      clearTimeout(saveT); store.del(DRAFT); store.del("zjAdminDraft"); render(true);
      say("نُشرت التعديلات. تظهر على الموقع خلال دقيقتين تقريباً.", "ok");
    } catch (s) { say(why(s), "bad"); }
    finally { btn.textContent = "نشر التعديلات"; refreshState(); }
  }
  $("#publishBtn").addEventListener("click", publish);

  /* ---------- start: bring back unpublished edits ---------- */
  let pendingDraft = null;
  const d = store.get(DRAFT), old = store.get("zjAdminDraft");
  if (d && d.data && d.base === liveRaw) S = normalize(d.data);
  else if ((d && d.data) || (old && old.trainings)) pendingDraft = (d && d.data) || old;
  render();
  if (pendingDraft && JSON.stringify(normalize(pendingDraft)) !== base) say(`لديكِ تعديلات قديمة لم تُنشر، وقد تغيّر الموقع بعدها.<br><button class="btn" type="button" id="restoreOld">استرجاعها</button> <button class="btn" type="button" id="dropOld">حذفها</button>`);
})();
