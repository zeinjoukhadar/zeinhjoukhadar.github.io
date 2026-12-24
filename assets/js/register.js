/* Registration page: fills the forms from data.js and sends requests
   the same way as the main site (form link > WhatsApp / Instagram / email). */
(() => {
  "use strict";
  const S = window.SITE || {};
  const C = S.contact || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const visible = (S.trainings || []).filter((t) => !t.hidden);
  const waUrl = C.whatsapp ? `https://wa.me/${String(C.whatsapp).replace(/\D/g, "")}` : null;
  const igUrl = C.instagram ? `https://www.instagram.com/${C.instagram}/` : null;

  /* contact links */
  const ICON = {
    wa: '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="15" fill="#25D366"/><path d="M16 7a9 9 0 0 0-7.7 13.6L7 25l4.5-1.2A9 9 0 1 0 16 7z" fill="#fff"/></svg>',
    ig: '<svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="rig" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#F58529"/><stop offset=".5" stop-color="#DD2A7B"/><stop offset="1" stop-color="#8134AF"/></linearGradient></defs><rect x="2" y="2" width="20" height="20" rx="6" fill="url(#rig)"/><circle cx="12" cy="12" r="4.4" fill="none" stroke="#fff" stroke-width="1.8"/></svg>',
    mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="6" fill="#1164FD"/><path d="M5 8l7 5 7-5M5 8h14v9H5z" stroke="#fff" stroke-width="1.6" fill="none" stroke-linejoin="round"/></svg>'
  };
  const links = [];
  if (waUrl) links.push([waUrl, ICON.wa, "واتساب", "+" + String(C.whatsapp).replace(/\D/g, "")]);
  if (igUrl) links.push([igUrl, ICON.ig, "Instagram", "@" + C.instagram]);
  if (C.email) links.push(["mailto:" + C.email, ICON.mail, "البريد الإلكتروني", C.email]);
  $("#regLinks").innerHTML = links.map(([u, i, t, s]) => `<li><a href="${esc(u)}" ${u.startsWith("http") ? 'target="_blank" rel="noopener"' : ""}>${i}<div><b>${esc(t)}</b><span>${esc(s)}</span></div></a></li>`).join("");

  /* selects */
  const trainingSelect = $("[data-trainings]");
  trainingSelect.innerHTML = `<option value="">اختر التدريب</option>` + (S.tracks || []).map((t) =>
    `<optgroup label="${esc(t.ar)}">${visible.filter((x) => x.track === t.id).map((x) => `<option value="${esc(x.ar)}" data-id="${x.id}"${x.locked ? " disabled" : ""}>${esc(x.ar)}${x.locked ? " — التسجيل مغلق" : ""}</option>`).join("")}</optgroup>`).join("");
  $("[data-areas]").innerHTML = `<option value="">اختر المجال</option>` + ((S.consulting || {}).areas || []).map((a) => `<option>${esc(a)}</option>`).join("");
  $("[data-packages]").innerHTML = `<option value="">اختر الباقة</option>` + ((S.consulting || {}).packages || []).map((p) => `<option value="${esc(p.id)}">${esc(p.id)} — ${esc(p.sub)} (${window.ZJP.fmt(p, "price")})</option>`).join("");
  $("[data-corp]").innerHTML = `<option value="">اختر المجال</option>` + ((S.corporate || {}).areas || []).map((a) => `<option>${esc(a)}</option>`).join("");

  /* tabs */
  const btns = $$(".booking__tabs [role=tab]");
  function select(kind, focus) {
    btns.forEach((b) => { const on = b.dataset.form === kind; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); });
    $$(".booking .form").forEach((f) => (f.hidden = f.id !== "form-" + kind));
  }
  btns.forEach((b, i) => {
    b.addEventListener("click", () => select(b.dataset.form));
    b.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") { e.preventDefault(); select(btns[(i + 1) % btns.length].dataset.form, true); }
      if (e.key === "ArrowRight") { e.preventDefault(); select(btns[(i - 1 + btns.length) % btns.length].dataset.form, true); }
    });
  });

  /* links that open a ready form: register/?type=consult&package=BUILD  or  register/?training=tot&mode=خاص */
  const q = new URLSearchParams(location.search);
  const type = q.get("type");
  if (["training", "consult", "corporate"].includes(type)) select(type);
  if (q.get("training")) {
    const t = visible.find((x) => x.id === q.get("training"));
    if (t) {
      select("training");
      if (t.locked) { const m = $("#form-training .form__msg"); m.className = "form__msg bad"; m.textContent = `التسجيل في «${t.ar}» مغلق حالياً. يمكنك اختيار تدريب آخر أو التواصل عبر واتساب.`; }
      else trainingSelect.value = t.ar;
    }
  }
  if (q.get("mode")) { const r = $(`#form-training input[name="النمط"][value="${CSS.escape(q.get("mode"))}"]`); if (r) r.checked = true; }
  if (q.get("package")) { select("consult"); $("[data-packages]").value = q.get("package"); }

  /* Instagram dialog */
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
    const st = $("#sentCopied");
    copyText(text).then((ok) => { st.textContent = ok ? "تم نسخ نص الطلب." : "اضغط «نسخ الطلب» قبل فتح المحادثة."; st.classList.toggle("bad", !ok); });
    sent.dataset.form = form.id;
    if (typeof sent.showModal === "function") sent.showModal(); else sent.setAttribute("open", "");
  }
  $("#sentCopy").addEventListener("click", () => copyText($("#sentText").textContent).then((ok) => {
    const st = $("#sentCopied"); st.textContent = ok ? "تم نسخ نص الطلب." : "لم يُنسخ تلقائياً. حدّد النص وانسخه يدوياً."; st.classList.toggle("bad", !ok);
  }));
  $("#sentGo").addEventListener("click", () => {
    const f = document.getElementById(sent.dataset.form); const m = f && $(".form__msg", f);
    if (m) { m.className = "form__msg ok"; m.textContent = "الصق نص الطلب في محادثة إنستغرام واضغط إرسال. سنتواصل معك لتأكيد التفاصيل."; }
    setTimeout(() => sent.close(), 300);
  });
  $$("[data-close-sent]").forEach((b) => b.addEventListener("click", () => sent.close()));
  sent.addEventListener("click", (e) => { if (e.target === sent) sent.close(); });

  /* submit */
  $$(".booking .form").forEach((form) => {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const msg = $(".form__msg", form); msg.className = "form__msg"; msg.textContent = "";
      $$(".err", form).forEach((x) => x.remove()); $$(".is-bad", form).forEach((x) => x.classList.remove("is-bad"));
      let firstBad = null;
      $$("input, select, textarea", form).forEach((el) => {
        if (el.checkValidity()) return;
        const wrap = el.closest(".f, .check"); wrap.classList.add("is-bad");
        if (wrap.classList.contains("f")) { const m = document.createElement("span"); m.className = "err"; m.textContent = el.validity.typeMismatch ? "اكتب بريداً إلكترونياً صحيحاً." : "هذا الحقل مطلوب."; wrap.append(m); }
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
            : { method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json" }, body: JSON.stringify(data) });
          if (!r.ok) throw new Error(r.status);
          form.reset(); msg.className = "form__msg ok";
          msg.textContent = "شكراً لك. تم استلام طلبك، وسيتم التواصل معك لتأكيد التفاصيل والمواعيد وآلية الدفع.";
        } catch { msg.className = "form__msg bad"; msg.textContent = "لم يصل الطلب بسبب مشكلة في الاتصال. حاول مرة أخرى أو تواصل عبر واتساب."; }
        finally { btn.disabled = false; btn.textContent = label; }
        return;
      }
      const via = C.sendVia || "whatsapp";
      const channel = [via, "whatsapp", "instagram", "email"].find((v) => (v === "whatsapp" && waUrl) || (v === "instagram" && igUrl) || (v === "email" && C.email));
      if (channel === "whatsapp") {
        window.open(`${waUrl}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
        msg.className = "form__msg ok"; msg.textContent = "فتحنا واتساب ومعه نص طلبك. اضغط إرسال هناك لإتمام الطلب.";
      } else if (channel === "email") {
        location.href = `mailto:${C.email}?subject=${encodeURIComponent(form.dataset.kind)}&body=${encodeURIComponent(text)}`;
        msg.className = "form__msg ok"; msg.textContent = "فتحنا بريدك ومعه نص طلبك. اضغط إرسال لإتمام الطلب.";
      } else if (channel === "instagram") openSent(text, form);
    });
  });
})();
