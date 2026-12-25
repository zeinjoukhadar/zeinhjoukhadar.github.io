/* Zein Joukhadar — admin panel
   Edits window.SITE (assets/js/data.js) and publishes it to GitHub,
   which rebuilds the GitHub Pages site automatically. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const clone = (o) => JSON.parse(JSON.stringify(o));

  if (!window.SITE) { document.body.innerHTML = "<p style='padding:30px'>تعذّر تحميل ملف البيانات assets/js/data.js.</p>"; return; }
  let S = clone(window.SITE);
  S.pricing = S.pricing || { currency: "USD", rate: null };
  const Z = window.ZJP;
  const CUR = () => (S.pricing.currency === "SYP" ? "ل.س" : "$");
  S.texts = S.texts || {};
  let dirty = false;

  const STATUS = [["soon", "قريباً"], ["open", "التسجيل مفتوح"], ["full", "اكتمل العدد"], ["done", "انتهى التدريب"], ["request", "متاح حسب الطلب"]];

  /* ---------- path helpers ---------- */
  const get = (path) => path.split(".").reduce((o, k) => (o == null ? undefined : o[k]), S);
  function set(path, val) {
    const keys = path.split("."); let o = S;
    keys.slice(0, -1).forEach((k, i) => { if (o[k] == null) o[k] = /^\d+$/.test(keys[i + 1]) ? [] : {}; o = o[k]; });
    o[keys.at(-1)] = val;
    markDirty();
  }
  let saveT = 0;
  function markDirty() {
    dirty = true; $("#dirty").classList.add("on");
    clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem("zjAdminDraft", JSON.stringify(S)); } catch {} }, 400);
  }
  function clearDraft() { try { localStorage.removeItem("zjAdminDraft"); } catch {} }
  function toast(t) { const el = $("#toast"); el.textContent = t; el.classList.add("on"); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove("on"), 2200); }
  function copy(t) {
    const done = () => toast("تم النسخ");
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(done, () => prompt("انسخي الرابط:", t));
    else prompt("انسخي الرابط:", t);
  }
  // site address, worked out from where this page is open
  const BASE = location.href.replace(/[#?].*$/, "").replace(/admin\.html$/, "");
  const regLink = (q = "") => BASE + "register/" + (q ? "?" + q : "");
  addEventListener("beforeunload", (e) => { if (dirty) { e.preventDefault(); e.returnValue = ""; } });

  /* ---------- field builder ---------- */
  function field(label, path, opt = {}) {
    const t = opt.type || "text";
    let v = get(path);
    const cls = "f" + (opt.wide ? " wide" : "");
    const help = opt.help ? `<small>${opt.help}</small>` : "";
    const attrs = `data-path="${path}" data-type="${t}"`;
    if (t === "check") return `<label class="check"><input type="checkbox" ${attrs} ${v ? "checked" : ""}> ${label}</label>`;
    if (t === "select") return `<label class="${cls}">${label}<select ${attrs}>${opt.options.map(([k, l]) => `<option value="${esc(k)}" ${k === v ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>${help}</label>`;
    if (t === "lines") return `<label class="${cls}">${label}<textarea ${attrs} dir="auto" rows="${opt.rows || 5}">${esc((v || []).join("\n"))}</textarea>${help || "<small>كل سطر عنصر مستقل.</small>"}</label>`;
    if (t === "textarea") return `<label class="${cls}">${label}<textarea ${attrs} dir="auto" rows="${opt.rows || 3}">${esc(v)}</textarea>${help}</label>`;
    const type = t === "number" || t === "nnumber" ? "number" : t === "date" ? "date" : "text";
    return `<label class="${cls}">${label}<input type="${type}" ${attrs} value="${esc(v ?? "")}" ${type === "number" ? 'min="0" step="1" inputmode="numeric"' : ""} ${opt.ltr ? 'dir="ltr"' : 'dir="auto"'} placeholder="${esc(opt.ph || "")}">${help}</label>`;
  }
  document.addEventListener("input", (e) => {
    const el = e.target.closest("[data-path]"); if (!el) return;
    const t = el.dataset.type; let v;
    if (t === "check") v = el.checked;
    else if (t === "number") v = el.value === "" ? 0 : Number(el.value);
    else if (t === "nnumber") v = el.value === "" ? null : Number(el.value);
    else if (t === "lines") v = el.value.split("\n").map((x) => x.trim()).filter(Boolean);
    else if (t === "date" || t === "nullable") v = el.value || null;
    else v = el.value;
    set(el.dataset.path, v);
    if (el.dataset.path === "pricing.currency") { render(); toast(v === "SYP" ? "الأسعار بالليرة السورية" : "الأسعار بالدولار"); return; }
    const row = el.closest(".row"); if (row && el.dataset.path.endsWith(".ar")) { const b = $("b", row); if (b) b.textContent = el.value; }
  });
  document.addEventListener("change", (e) => { if (e.target.matches('input[type="checkbox"][data-path], select[data-path]')) e.target.dispatchEvent(new Event("input", { bubbles: true })); });

  /* ---------- messages ---------- */
  function say(text, kind = "info") { const m = $("#msg"); m.className = "msg on " + kind; m.innerHTML = text; m.scrollIntoView({ block: "nearest", behavior: "smooth" }); }

  /* ---------- views ---------- */
  const V = {};

  V.overview = () => {
    const tr = S.trainings || [];
    const shown = tr.filter((t) => !t.hidden);
    const open = shown.filter((t) => t.status === "open").length;
    const prices = shown.map((t) => Z.value(t, "group", S).n).filter((x) => x >= 0);
    const unit = shown.length ? Z.value(shown[0], "group", S).unit : "USD";
    const locked = shown.filter((t) => t.locked).length;
    const C = S.contact || {};
    let draft = null; try { draft = localStorage.getItem("zjAdminDraft"); } catch {}
    const hasDraft = draft && draft !== JSON.stringify(window.SITE) && !dirty;
    const via = { instagram: "رسائل إنستغرام", whatsapp: "واتساب", email: "البريد" }[C.sendVia || "whatsapp"];
    return `
    ${hasDraft ? `<section class="box"><div class="draft"><b>لديكِ تعديلات محفوظة لم تُنشر بعد.</b><span class="sp"></span>
      <button class="btn btn--blue btn--sm" type="button" id="restoreDraft">استرجاع التعديلات</button>
      <button class="btn btn--ghost btn--sm" type="button" id="dropDraft">تجاهلها</button></div></section>` : ""}
    <section class="kpis">
      <div class="kpi blue"><b>${shown.length}</b><span>تدريباً ظاهراً على الموقع</span></div>
      <div class="kpi"><b>${shown.length - locked}</b><span>مفتوح للتسجيل</span></div>
      <div class="kpi"><b>${locked}</b><span>تدريب مقفل</span></div>
      <div class="kpi"><b dir="ltr" style="font-size:22px">${prices.length ? Z.num(Math.min(...prices), unit) + " – " + Z.num(Math.max(...prices), unit) : "-"}</b><span>أسعار المقعد الجماعي</span></div>
    </section>
    <section class="box"><h2>روابط للمشاركة</h2><p class="help">انسخي الرابط وأرسليه للمتدربين أو ضعيه في البايو على إنستغرام.</p>
      <div class="links">
        <div class="linkrow"><b>الموقع</b><code>${esc(BASE)}</code><button class="btn btn--ghost btn--sm" type="button" data-copy="${esc(BASE)}">نسخ</button><a class="btn btn--ghost btn--sm" href="./" target="_blank" rel="noopener">فتح</a></div>
        <div class="linkrow"><b>صفحة التسجيل</b><code>${esc(regLink())}</code><button class="btn btn--blue btn--sm" type="button" data-copy="${esc(regLink())}">نسخ</button><a class="btn btn--ghost btn--sm" href="register/" target="_blank" rel="noopener">فتح</a></div>
        <div class="linkrow"><b>حجز استشارة</b><code>${esc(regLink("type=consult"))}</code><button class="btn btn--ghost btn--sm" type="button" data-copy="${esc(regLink("type=consult"))}">نسخ</button></div>
        <div class="linkrow"><b>طلب رأي من متدرب</b><code>${esc(BASE + "review/")}</code><button class="btn btn--ghost btn--sm" type="button" data-copy="${esc(BASE + "review/")}">نسخ</button></div>
        <div class="linkrow"><b>طلب لمؤسسة</b><code>${esc(regLink("type=corporate"))}</code><button class="btn btn--ghost btn--sm" type="button" data-copy="${esc(regLink("type=corporate"))}">نسخ</button></div>
      </div>
      <p class="help" style="margin-top:12px">ولكل تدريب رابط تسجيل خاص يفتح الاستمارة والتدريب مختار مسبقاً: من «التدريبات والأسعار» ← زر 🔗.</p>
    </section>
    <section class="box"><h2>استقبال الطلبات</h2>
      <p class="help">${C.formEndpoint ? "الطلبات تُحفظ في Google Sheets ويصلك بريد عند كل طلب." : `الطلبات تصلك عبر <b>${via}</b>${C.sendVia === "whatsapp" || !C.sendVia ? ` على الرقم <code>+${esc(C.whatsapp || "")}</code>` : ""}.`} يمكن تغيير ذلك من «التواصل والاستمارات».</p>
    </section>
    <section class="box"><h2>خطوات سريعة</h2><ol class="steps">
      <li>عدّلي ما تريدين من القائمة الجانبية. تُحفظ تعديلاتك تلقائياً على هذا الجهاز حتى تنشريها.</li>
      <li>اضغطي «معاينة التعديلات» لرؤيتها على الموقع قبل النشر.</li>
      <li>اضغطي «نشر التحديث على الموقع». يظهر التحديث خلال دقيقة إلى دقيقتين.</li></ol></section>`;
  };

  V.trainings = () => `
    <section class="box">
      <h2>التدريبات والأسعار</h2>
      <p class="help">عدّلي الأرقام مباشرة. اكتبي تاريخاً وحالة «التسجيل مفتوح» ليظهر التدريب في قسم «التدريبات القادمة». اضغطي «تعديل النصوص» لتغيير الوصف والمحاور.</p>
      <div class="row" style="margin-bottom:16px">
        <div class="row__head"><b>العملة والتسجيل</b></div>
        <div class="grid">
          ${field("عملة عرض الأسعار على الموقع", "pricing.currency", { type: "select", options: [["USD", "دولار أمريكي ($)"], ["SYP", "ليرة سورية (ل.س)"]] })}
          ${S.pricing.currency === "SYP" ? field("سعر الدولار بالليرة (اختياري)", "pricing.rate", { type: "nnumber", ph: "مثال: 13000", help: "يُستخدم لحساب السعر بالليرة لأي تدريب لم يُكتب له سعر بالليرة." }) : ""}
        </div>
        <div class="actions">
          <button class="btn btn--ghost btn--sm" type="button" data-lock-all="1">🔒 قفل التسجيل في كل التدريبات</button>
          <button class="btn btn--ghost btn--sm" type="button" data-lock-all="0">🔓 فتح التسجيل في كل التدريبات</button>
        </div>
      </div>
      <div class="toolbar">
        <input type="search" id="tSearch" placeholder="ابحثي عن تدريب…" value="${esc(tFilter.q)}">
        <select id="tTrack"><option value="">كل المسارات</option>${S.tracks.map((x) => `<option value="${x.id}" ${tFilter.track === x.id ? "selected" : ""}>${esc(x.ar)}</option>`).join("")}</select>
      </div>
      ${S.trainings.map((t, i) => `
        <div class="row" data-i="${i}" data-track="${esc(t.track)}" data-name="${esc((t.ar + " " + t.en).toLowerCase())}">
          <div class="row__head">
            <b>${esc(t.ar)}</b>
            <span class="price">${Z.fmt(t, "group", S)} / ${Z.fmt(t, "private", S)}</span>
            <button class="lockbtn ${t.locked ? "is-locked" : ""}" type="button" data-lock="${i}" aria-pressed="${!!t.locked}">${t.locked ? "🔒 التسجيل مقفل" : "🔓 التسجيل مفتوح"}</button>
            <span class="tag ${t.hidden ? "off" : ""}">${t.hidden ? "مخفي" : (S.tracks.find((x) => x.id === t.track) || {}).ar || ""}</span>
            <button class="icon-btn" type="button" title="نسخ رابط التسجيل لهذا التدريب" aria-label="نسخ رابط التسجيل" data-copy="${esc(regLink("training=" + encodeURIComponent(t.id)))}">🔗</button>
            <button class="icon-btn" type="button" title="تحريك للأعلى" aria-label="تحريك للأعلى" data-move="${i}" data-dir="-1" ${i === 0 ? "disabled" : ""}>↑</button>
            <button class="icon-btn" type="button" title="تحريك للأسفل" aria-label="تحريك للأسفل" data-move="${i}" data-dir="1" ${i === S.trainings.length - 1 ? "disabled" : ""}>↓</button>
            <button class="icon-btn" type="button" title="نسخ التدريب" aria-label="نسخ التدريب" data-dup="${i}">⧉</button>
            <button class="btn btn--ghost btn--sm" type="button" data-toggle>تعديل النصوص</button>
            <button class="btn btn--danger btn--sm" type="button" data-del-training="${i}">حذف</button>
          </div>
          <div class="quick">
            ${S.pricing.currency === "SYP"
              ? field("سعر المقعد الجماعي (ل.س)", `trainings.${i}.groupSyp`, { type: "nnumber", ph: +S.pricing.rate > 0 ? Z.fmt({ group: t.group }, "group", S) : "اكتبي السعر" }) +
                field("سعر التدريب الخاص (ل.س)", `trainings.${i}.privateSyp`, { type: "nnumber", ph: +S.pricing.rate > 0 ? Z.fmt({ private: t.private }, "private", S) : "اكتبي السعر" })
              : field("سعر المقعد الجماعي ($)", `trainings.${i}.group`, { type: "number" }) +
                field("سعر التدريب الخاص ($)", `trainings.${i}.private`, { type: "number" })}
            ${field("عدد الساعات", `trainings.${i}.hours`, { type: "number" })}
            ${field("عدد الجلسات", `trainings.${i}.sessions`, { type: "number" })}
            ${field("الحالة", `trainings.${i}.status`, { type: "select", options: STATUS })}
            ${field("موعد البداية", `trainings.${i}.date`, { type: "date" })}
            ${field("عدد المقاعد الكلي", `trainings.${i}.seatsTotal`, { type: "nnumber", ph: "20" })}
            ${field("المقاعد المتبقية", `trainings.${i}.seatsLeft`, { type: "nnumber", ph: "اتركيه فارغاً لإخفاء العدّاد", help: "يظهر العدّاد فقط عندما تكون الحالة «التسجيل مفتوح». صفر يعني اكتمل العدد." })}
          </div>
          <div class="actions">${field("إخفاء هذا التدريب من الموقع", `trainings.${i}.hidden`, { type: "check" })} ${field("إبراز البطاقة باللون الكحلي", `trainings.${i}.featured`, { type: "check" })}</div>
          <div class="more grid">
            ${field("الاسم بالعربي", `trainings.${i}.ar`)}
            ${field("الاسم بالإنجليزي", `trainings.${i}.en`, { ltr: true })}
            ${field("المسار", `trainings.${i}.track`, { type: "select", options: S.tracks.map((x) => [x.id, x.ar]) })}
            ${field("نبذة عن التدريب", `trainings.${i}.about`, { type: "textarea", wide: true })}
            ${field("الفئة المستهدفة", `trainings.${i}.audience`, { type: "textarea", wide: true, rows: 2 })}
            ${field("المحاور التدريبية", `trainings.${i}.topics`, { type: "lines", wide: true, rows: 8 })}
            ${field("المخرجات التدريبية", `trainings.${i}.outcomes`, { type: "lines", wide: true, rows: 4 })}
            ${field("المتطلبات المسبقة", `trainings.${i}.req`, { type: "textarea", wide: true, rows: 2 })}
          </div>
        </div>`).join("")}
      <p style="margin-top:16px"><button class="btn btn--blue" type="button" data-add-training>+ إضافة تدريب جديد</button></p>
    </section>`;

  V.consulting = () => `
    <section class="box">
      <h2>باقات الاستشارات</h2>
      <p class="help">الأسعار والبنود التي تظهر في قسم «الاستشارات الفردية».</p>
      ${S.consulting.packages.map((p, i) => `
        <div class="row"><div class="row__head"><b>${esc(p.id)}</b></div>
          <div class="grid">
            ${field("اسم الباقة", `consulting.packages.${i}.id`, { ltr: true })}
            ${field("الوصف القصير", `consulting.packages.${i}.sub`)}
            ${S.pricing.currency === "SYP" ? field("السعر (ل.س)", `consulting.packages.${i}.priceSyp`, { type: "nnumber", ph: "اكتبي السعر بالليرة" }) : field("السعر ($)", `consulting.packages.${i}.price`, { type: "number" })}
            ${field("الجلسات والمدة", `consulting.packages.${i}.sessions`)}
            ${field("بنود الباقة", `consulting.packages.${i}.items`, { type: "lines", wide: true })}
            ${field("إبراز الباقة باللون الأزرق", `consulting.packages.${i}.featured`, { type: "check" })}
          </div></div>`).join("")}
    </section>
    <section class="box"><h2>مجالات الاستشارات</h2><div class="grid">${field("المجالات", "consulting.areas", { type: "lines", wide: true, rows: 10 })}</div></section>
    <section class="box"><h2>تدريبات المؤسسات</h2><div class="grid">
      ${field("المجالات التدريبية", "corporate.areas", { type: "lines", wide: true, rows: 8 })}
      ${field("خطوات آلية العمل (بالترتيب)", "corporate.steps", { type: "lines", wide: true, rows: 7 })}
    </div></section>`;

  const heroBox = (i, name) => `
    <div class="row"><div class="row__head"><b>${name}</b></div>
      <div class="grid">
        ${field("السطر الصغير فوق العنوان", `texts.hero.${i}.role`)}
        ${field("العنوان الكبير", `texts.hero.${i}.title`, { type: "lines", rows: 3, help: "كل سطر يظهر في سطر مستقل." })}
        ${field("النص التعريفي", `texts.hero.${i}.lead`, { type: "textarea", wide: true })}
        ${[0, 1, 2].map((k) => field(`الرقم ${k + 1}`, `texts.hero.${i}.facts.${k}.0`) + field(`وصف الرقم ${k + 1}`, `texts.hero.${i}.facts.${k}.1`)).join("")}
        ${field("الزر الأول", `texts.hero.${i}.primary.0`)}
        ${field("رابط الزر الأول", `texts.hero.${i}.primary.1`, { ltr: true, help: "مثل #programs أو #consulting أو #contact" })}
        ${field("الزر الثاني", `texts.hero.${i}.secondary.0`)}
        ${field("رابط الزر الثاني", `texts.hero.${i}.secondary.1`, { ltr: true })}
      </div></div>`;
  V.texts = () => `
    <section class="box">
      <h2>الواجهة الأولى</h2>
      <p class="help">للواجهة رسالتان: الأولى تظهر واللوغو على اليسار، والثانية تظهر عندما ينتقل اللوغو إلى اليمين. على الجوال تظهر الأولى فقط.</p>
      ${heroBox(0, "الرسالة الأولى (اللوغو على اليسار)")}
      <div style="height:10px"></div>
      ${heroBox(1, "الرسالة الثانية (اللوغو على اليمين)")}
    </section>
    <section class="box"><h2>نصوص الأقسام</h2><div class="grid">
      ${field("الجملة الكبيرة تحت الشريط المتحرك", "texts.manifesto", { type: "textarea", wide: true })}
      ${field("من أنا: الفقرة الأولى", "texts.aboutBio1", { type: "textarea", wide: true })}
      ${field("من أنا: الفقرة الثانية", "texts.aboutBio2", { type: "textarea", wide: true })}
      ${field("الاقتباس", "texts.aboutQuote", { type: "textarea", wide: true })}
      ${field("رؤيتي", "texts.vision", { type: "textarea", wide: true, rows: 2 })}
      ${field("رسالتي", "texts.mission", { type: "textarea", wide: true, rows: 2 })}
      ${field("عنوان قسم التواصل", "texts.contactTitle")}
      ${field("جملة قسم التواصل", "texts.contactLead", { wide: true })}
    </div></section>`;

  V.tracks = () => `
    <section class="box"><h2>المسارات التدريبية</h2><p class="help">أسماء المسارات الأربعة ووصفها.</p>
      ${S.tracks.map((t, i) => `<div class="row"><div class="grid">
        ${field("الاسم بالعربي", `tracks.${i}.ar`)}${field("الاسم بالإنجليزي", `tracks.${i}.en`, { ltr: true })}
        ${field("الوصف", `tracks.${i}.text`, { type: "textarea", wide: true })}</div></div>`).join("")}
    </section>`;

  V.faq = () => `
    <section class="box"><h2>الأسئلة الشائعة</h2>
      ${S.faq.map((q, i) => `<div class="row"><div class="grid">
        ${field("السؤال", `faq.${i}.0`, { wide: true })}${field("الجواب", `faq.${i}.1`, { type: "textarea", wide: true, rows: 2 })}</div>
        <div class="actions"><button class="btn btn--danger btn--sm" type="button" data-del-faq="${i}">حذف السؤال</button></div></div>`).join("")}
      <p style="margin-top:16px"><button class="btn btn--blue" type="button" data-add-faq>+ إضافة سؤال</button></p>
    </section>`;

  V.extras = () => `
    <section class="box"><h2>الخبرة بالأرقام</h2><p class="help">اتركي الرقم فارغاً ليبقى مخفياً عن الموقع. تظهر الأرقام فقط بعد كتابتها.</p>
      <div class="grid">${S.stats.map((s, i) => field(s.label, `stats.${i}.value`, { type: "nnumber", ph: "مخفي" })).join("")}</div>
    </section>
    <section class="box"><h2>آراء المتدربين</h2><p class="help">أضيفي آراء حقيقية فقط وبعد موافقة أصحابها. القسم يبقى مخفياً حتى تضيفي أول رأي. لجمع الآراء أرسلي للمتدربين رابط «طلب رأي من متدرب» من «نظرة عامة»، فتصلك آراؤهم على واتساب وتنسخينها هنا.</p>
      ${S.testimonials.map((t, i) => `<div class="row"><div class="grid">
        ${field("اسم المتدرب", `testimonials.${i}.name`)}${field("اسم التدريب", `testimonials.${i}.training`)}
        ${field("التقييم من 5 (اختياري)", `testimonials.${i}.rating`, { type: "nnumber" })}
        ${field("الرأي", `testimonials.${i}.text`, { type: "textarea", wide: true })}</div>
        <div class="actions"><button class="btn btn--danger btn--sm" type="button" data-del-tst="${i}">حذف</button></div></div>`).join("")}
      <p style="margin-top:16px"><button class="btn btn--blue" type="button" data-add-tst>+ إضافة رأي</button></p>
    </section>`;

  V.contact = () => `
    <section class="box"><h2>وسائل التواصل</h2><p class="help">ما يُكتب هنا يظهر في قسم التواصل وزر التواصل العائم. الحقول الفارغة لا تظهر.</p>
      <div class="grid">
        ${field("رقم واتساب", "contact.whatsapp", { type: "nullable", ltr: true, ph: "9639XXXXXXXX", help: "مع رمز الدولة، بدون + أو مسافات." })}
        ${field("حساب إنستغرام", "contact.instagram", { type: "nullable", ltr: true, ph: "zeinjokhadar_ba" })}
        ${field("رابط LinkedIn", "contact.linkedin", { type: "nullable", ltr: true, ph: "https://www.linkedin.com/in/..." })}
        ${field("البريد الإلكتروني", "contact.email", { type: "nullable", ltr: true, ph: "name@example.com" })}
      </div>
    </section>
    <section class="box"><h2>أين تذهب طلبات التسجيل؟</h2>
      <p class="help">عندما يملأ أحد استمارة التسجيل أو الاستشارة أو المؤسسات، يذهب الطلب إلى أول خيار متوفر بهذا الترتيب:</p>
      <ol class="steps">
        <li><b>رابط الاستمارات</b> (الأفضل): يُحفظ كل طلب في جدول Google Sheets ويصلك بريد إلكتروني فوراً. طريقة إنشاء الرابط في ملف <code>tools/google-apps-script.gs</code>.</li>
        <li><b>واتساب</b>: إذا لم يوجد رابط، تُفتح محادثة واتساب معك ومعها نص الطلب جاهزاً، ويضغط الزائر «إرسال».</li>
        <li><b>البريد</b>: إذا لم يوجد واتساب، يُفتح بريد الزائر ومعه نص الطلب.</li>
        <li><b>إنستغرام</b>: إذا لم يوجد شيء مما سبق، يُنسخ نص الطلب وتُفتح رسائل إنستغرام ليلصقه الزائر.</li>
      </ol>
      <div class="grid" style="margin-top:14px">${field("إرسال الطلبات عبر", "contact.sendVia", { type: "select", options: [["instagram", "رسائل إنستغرام"], ["whatsapp", "واتساب"], ["email", "البريد الإلكتروني"]], help: "يُستخدم عندما لا يوجد رابط استمارات." })}</div>
      <div class="grid" style="margin-top:14px">${field("رابط الاستمارات (Google Apps Script أو Formspree)", "contact.formEndpoint", { type: "nullable", wide: true, ltr: true, ph: "https://script.google.com/macros/s/.../exec" })}</div>
    </section>`;

  const cfg = () => { try { return JSON.parse(localStorage.getItem("zjAdmin") || "{}"); } catch { return {}; } };
  V.settings = () => {
    const c = cfg();
    const guess = location.hostname.endsWith("github.io") ? { owner: location.hostname.split(".")[0], repo: location.pathname.split("/").filter(Boolean)[0] || location.hostname } : {};
    return `
    <section class="box"><h2>ربط لوحة التحكم بـ GitHub</h2>
      <p class="help">يُضبط هذا مرة واحدة على كل جهاز. يُحفظ المفتاح في هذا المتصفح فقط ولا يُرسل إلا إلى GitHub.</p>
      <ol class="steps">
        <li>ادخلي إلى GitHub ثم: Settings ← Developer settings ← Personal access tokens ← <b>Fine-grained tokens</b> ← Generate new token.</li>
        <li>في <b>Repository access</b> اختاري <b>Only select repositories</b> ثم مستودع الموقع.</li>
        <li>في <b>Permissions</b> ← Repository permissions ← <b>Contents</b> اختاري <b>Read and write</b>.</li>
        <li>انسخي المفتاح والصقيه هنا، ثم اضغطي «حفظ الإعدادات».</li>
      </ol>
      <div class="grid" style="margin-top:16px">
        <label class="f">اسم حساب GitHub<input id="cOwner" dir="ltr" value="${esc(c.owner || guess.owner || "")}" placeholder="username"></label>
        <label class="f">اسم المستودع<input id="cRepo" dir="ltr" value="${esc(c.repo || guess.repo || "")}" placeholder="zein-joukhadar"></label>
        <label class="f">الفرع<input id="cBranch" dir="ltr" value="${esc(c.branch || "main")}"></label>
        <label class="f">مفتاح GitHub (Token)<input id="cToken" type="password" dir="ltr" value="${esc(c.token || "")}" placeholder="github_pat_..." autocomplete="off"></label>
      </div>
      <div class="actions" style="margin-top:16px">
        <button class="btn btn--blue" type="button" id="saveCfg">حفظ الإعدادات</button>
        <button class="btn btn--ghost" type="button" id="testCfg">اختبار الاتصال</button>
        <button class="btn btn--ghost" type="button" id="pullBtn">تحميل آخر نسخة منشورة</button>
        <button class="btn btn--danger" type="button" id="forgetCfg">حذف المفتاح من هذا الجهاز</button>
      </div>
    </section>
    <section class="box"><h2>نسخة احتياطية</h2><p class="help">تنزيل ملف البيانات الحالي لرفعه يدوياً على GitHub إذا احتجتِ ذلك.</p>
      <button class="btn btn--ghost" type="button" id="downloadBtn">تنزيل data.js</button></section>`;
  };

  /* ---------- tabs ---------- */
  let tab = "overview";
  const tFilter = { q: "", track: "" };
  function applyFilter() {
    $$(".row[data-name]").forEach((r) => r.classList.toggle("is-filtered", !!((tFilter.track && r.dataset.track !== tFilter.track) || (tFilter.q && !r.dataset.name.includes(tFilter.q.toLowerCase())))));
  }
  function render() { $("#view").innerHTML = V[tab](); if (tab === "trainings") applyFilter(); }
  document.addEventListener("input", (e) => {
    if (e.target.id === "tSearch") { tFilter.q = e.target.value.trim(); applyFilter(); }
    if (e.target.id === "tTrack") { tFilter.track = e.target.value; applyFilter(); }
  });
  $(".side").addEventListener("click", (e) => {
    const b = e.target.closest("[data-tab]"); if (!b) return;
    tab = b.dataset.tab; $$(".side [data-tab]").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
    render(); scrollTo({ top: 0 });
  });

  /* ---------- list actions ---------- */
  document.addEventListener("click", (e) => {
    const t = e.target;
    if (t.closest("[data-toggle]")) { const r = t.closest(".row"); r.classList.toggle("open"); t.textContent = r.classList.contains("open") ? "إخفاء النصوص" : "تعديل النصوص"; }
    if (t.closest("[data-add-training]")) {
      S.trainings.push({ id: "training-" + Date.now(), track: S.tracks[0].id, ar: "تدريب جديد", en: "New Training", about: "", audience: "", topics: [], outcomes: [], req: "", hours: 3, sessions: 1, group: 15, private: 45, status: "soon", date: null });
      markDirty(); render(); const rows = $$(".row"); const last = rows.at(-1); last.classList.add("open"); last.scrollIntoView({ behavior: "smooth" });
    }
    const dt = t.closest("[data-del-training]");
    if (dt) { const i = +dt.dataset.delTraining; if (confirm(`حذف «${S.trainings[i].ar}» نهائياً؟ يمكنك بدلاً من ذلك إخفاؤه.`)) { S.trainings.splice(i, 1); markDirty(); render(); } }
    if (t.closest("[data-add-faq]")) { S.faq.push(["سؤال جديد", ""]); markDirty(); render(); }
    const df = t.closest("[data-del-faq]"); if (df) { S.faq.splice(+df.dataset.delFaq, 1); markDirty(); render(); }
    if (t.closest("[data-add-tst]")) { S.testimonials.push({ name: "", training: "", text: "", rating: null }); markDirty(); render(); }
    const dts = t.closest("[data-del-tst]"); if (dts) { S.testimonials.splice(+dts.dataset.delTst, 1); markDirty(); render(); }

    const cp = t.closest("[data-copy]"); if (cp) copy(cp.dataset.copy);
    const lk = t.closest("[data-lock]");
    if (lk) { const tr = S.trainings[+lk.dataset.lock]; tr.locked = !tr.locked; markDirty(); render(); toast(tr.locked ? `أُقفل التسجيل في «${tr.ar}»` : `فُتح التسجيل في «${tr.ar}»`); }
    const la = t.closest("[data-lock-all]");
    if (la) { const v = la.dataset.lockAll === "1"; S.trainings.forEach((x) => (x.locked = v)); markDirty(); render(); toast(v ? "أُقفل التسجيل في كل التدريبات" : "فُتح التسجيل في كل التدريبات"); }
    const mv = t.closest("[data-move]");
    if (mv) { const i = +mv.dataset.move, j = i + +mv.dataset.dir; [S.trainings[i], S.trainings[j]] = [S.trainings[j], S.trainings[i]]; markDirty(); render(); }
    const dp = t.closest("[data-dup]");
    if (dp) { const i = +dp.dataset.dup; const c2 = clone(S.trainings[i]); c2.id = c2.id + "-" + Date.now().toString(36); c2.ar += " (نسخة)"; c2.hidden = true; S.trainings.splice(i + 1, 0, c2); markDirty(); render(); toast("تمت إضافة نسخة مخفية تحت التدريب"); }
    if (t.id === "restoreDraft") { try { S = JSON.parse(localStorage.getItem("zjAdminDraft")); S.texts = S.texts || {}; dirty = true; $("#dirty").classList.add("on"); render(); toast("تم استرجاع التعديلات"); } catch {} }
    if (t.id === "dropDraft") { clearDraft(); render(); }
    if (t.id === "saveCfg") { saveCfg(); say("تم حفظ الإعدادات على هذا الجهاز.", "ok"); }
    if (t.id === "forgetCfg") { const c = cfg(); delete c.token; localStorage.setItem("zjAdmin", JSON.stringify(c)); render(); say("حُذف المفتاح من هذا الجهاز.", "ok"); }
    if (t.id === "testCfg") { saveCfg(); testConnection(); }
    if (t.id === "pullBtn") { saveCfg(); pull(); }
    if (t.id === "downloadBtn") download();
  });
  function saveCfg() {
    const c = { owner: $("#cOwner").value.trim(), repo: $("#cRepo").value.trim(), branch: $("#cBranch").value.trim() || "main", token: $("#cToken").value.trim() };
    localStorage.setItem("zjAdmin", JSON.stringify(c));
  }

  /* ---------- validation ---------- */
  function validate() {
    const bad = [];
    S.trainings.forEach((t) => {
      if (!t.ar || !t.ar.trim()) bad.push("تدريب بدون اسم");
      ["group", "private", "hours", "sessions"].forEach((k) => { if (!(Number(t[k]) >= 0)) bad.push(`«${t.ar}»: قيمة غير صحيحة`); });
      if (t.status === "open" && !t.date) bad.push(`«${t.ar}»: حالة «التسجيل مفتوح» تحتاج تاريخ بداية`);
    });
    return [...new Set(bad)];
  }

  /* ---------- file text ---------- */
  function fileText() {
    const stamp = new Date().toLocaleString("ar-SY-u-nu-latn");
    return `/* =====================================================================\n   محتوى الموقع — يُعدَّل من لوحة التحكم admin.html\n   آخر تحديث: ${stamp}\n   ===================================================================== */\n\nwindow.SITE = ${JSON.stringify(S, null, 2)};\n`;
  }
  const toB64 = (str) => { const bytes = new TextEncoder().encode(str); let bin = ""; bytes.forEach((b) => (bin += String.fromCharCode(b))); return btoa(bin); };
  const fromB64 = (b64) => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\n/g, "")), (ch) => ch.charCodeAt(0)));

  /* ---------- GitHub ---------- */
  const PATH = "assets/js/data.js";
  function gh() {
    const c = cfg();
    if (!c.owner || !c.repo || !c.token) return null;
    return { c, url: `https://api.github.com/repos/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}/contents/${PATH}`,
      headers: { Authorization: `Bearer ${c.token}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" } };
  }
  const ghError = (status) => status === 401 ? "المفتاح غير صحيح أو منتهي الصلاحية."
    : status === 403 ? "المفتاح لا يملك صلاحية الكتابة. فعّلي Contents: Read and write."
    : status === 404 ? "لم يُعثر على المستودع أو الملف. تأكدي من اسم الحساب والمستودع والفرع."
    : status === 409 ? "تغيّر الملف على GitHub أثناء التعديل. اضغطي «نشر» مرة أخرى."
    : `خطأ من GitHub (رمز ${status}).`;

  async function testConnection() {
    const g = gh(); if (!g) return say("أكملي اسم الحساب والمستودع والمفتاح أولاً.", "bad");
    say("جارٍ الاختبار…");
    try {
      const r = await fetch(`${g.url}?ref=${encodeURIComponent(g.c.branch)}`, { headers: g.headers });
      if (r.ok) say("الاتصال يعمل. يمكنك النشر الآن.", "ok"); else say(ghError(r.status), "bad");
    } catch { say("تعذّر الوصول إلى GitHub. تحققي من الاتصال بالإنترنت.", "bad"); }
  }

  async function pull() {
    const g = gh(); if (!g) return say("أكملي إعدادات GitHub أولاً.", "bad");
    if (dirty && !confirm("سيتم استبدال التعديلات غير المنشورة بآخر نسخة منشورة. متابعة؟")) return;
    try {
      const r = await fetch(`${g.url}?ref=${encodeURIComponent(g.c.branch)}&t=${Date.now()}`, { headers: g.headers });
      if (!r.ok) return say(ghError(r.status), "bad");
      const text = fromB64((await r.json()).content);
      const prev = window.SITE; new Function(text)(); S = clone(window.SITE); window.SITE = prev; S.texts = S.texts || {};
      dirty = false; $("#dirty").classList.remove("on"); render(); say("تم تحميل آخر نسخة منشورة.", "ok");
    } catch { say("تعذّر قراءة الملف من GitHub.", "bad"); }
  }

  async function publish() {
    const problems = validate();
    if (problems.length) return say("صحّحي ما يلي قبل النشر:<br>• " + problems.map(esc).join("<br>• "), "bad");
    const g = gh();
    if (!g) { tab = "settings"; $$(".side [data-tab]").forEach((x) => x.setAttribute("aria-selected", String(x.dataset.tab === "settings"))); render(); return say("اربطي لوحة التحكم بحساب GitHub أولاً (مرة واحدة فقط).", "info"); }
    const btn = $("#publishBtn"); btn.disabled = true; btn.textContent = "جارٍ النشر…";
    try {
      const cur = await fetch(`${g.url}?ref=${encodeURIComponent(g.c.branch)}&t=${Date.now()}`, { headers: g.headers });
      if (!cur.ok && cur.status !== 404) throw cur.status;
      const sha = cur.ok ? (await cur.json()).sha : undefined;
      const r = await fetch(g.url, { method: "PUT", headers: { ...g.headers, "Content-Type": "application/json" },
        body: JSON.stringify({ message: "تحديث المحتوى من لوحة التحكم", content: toB64(fileText()), branch: g.c.branch, sha }) });
      if (!r.ok) throw r.status;
      dirty = false; $("#dirty").classList.remove("on"); clearDraft(); window.SITE = clone(S);
      say("تم النشر بنجاح. يظهر التحديث على الموقع خلال دقيقة إلى دقيقتين، ثم حدّثي صفحة الموقع.", "ok");
    } catch (status) {
      say(typeof status === "number" ? ghError(status) : "تعذّر الوصول إلى GitHub. تحققي من الاتصال بالإنترنت.", "bad");
    } finally { btn.disabled = false; btn.textContent = "نشر التحديث على الموقع"; }
  }

  function download() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([fileText()], { type: "text/javascript" }));
    a.download = "data.js"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  $("#publishBtn").addEventListener("click", publish);
  $("#previewBtn").addEventListener("click", () => {
    try { localStorage.setItem("zjDraft", JSON.stringify(S)); } catch {}
    window.open("index.html?preview=1", "_blank");
  });

  render();
})();
