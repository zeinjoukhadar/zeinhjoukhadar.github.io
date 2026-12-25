/* Review page: a past trainee writes feedback; it is sent to Zein the same way as
   registration requests (form link, WhatsApp or email). She adds it to the site from the dashboard. */
(() => {
  "use strict";
  const S = window.SITE || {}, C = S.contact || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const EN = !!(window.ZJ_I18N && window.ZJ_I18N.EN);
  const waUrl = C.whatsapp ? `https://wa.me/${String(C.whatsapp).replace(/\D/g, "")}` : null;

  $("[data-trainings]").innerHTML = `<option value="">${EN ? "Choose a training" : "اختر التدريب"}</option>` +
    (S.trainings || []).filter((t) => !t.hidden).map((t) => `<option>${esc(t.ar)}</option>`).join("") +
    `<option>${EN ? "Consulting session" : "جلسة استشارية"}</option><option>${EN ? "Corporate training" : "تدريب لمؤسسة"}</option>`;

  const form = $("#form-review");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg = $(".form__msg", form); msg.className = "form__msg"; msg.textContent = "";
    $$(".err", form).forEach((x) => x.remove()); $$(".is-bad", form).forEach((x) => x.classList.remove("is-bad"));
    let bad = null;
    $$("input, select, textarea", form).forEach((el) => {
      if (el.checkValidity()) return;
      const wrap = el.closest(".f, .check"); if (!wrap || wrap.classList.contains("is-bad")) { bad = bad || el; return; }
      wrap.classList.add("is-bad");
      const m = document.createElement("span"); m.className = "err"; m.textContent = "هذا الحقل مطلوب."; wrap.append(m);
      bad = bad || el;
    });
    if (bad) { bad.focus(); msg.className = "form__msg bad"; msg.textContent = "أكمل الحقول المحددة بالأحمر."; return; }

    const data = Object.fromEntries(new FormData(form).entries());
    if (!data["الموافقة على النشر"]) data["الموافقة على النشر"] = "لا";
    data["نوع الطلب"] = "رأي متدرب";
    const text = "رأي متدرب\n" + Object.entries(data).filter(([k, v]) => v && k !== "نوع الطلب").map(([k, v]) => `${k}: ${k === "التقييم" ? "★".repeat(+v) + ` (${v}/5)` : v}`).join("\n");

    if (C.formEndpoint) {
      try {
        const gas = /script\.google(usercontent)?\.com/.test(C.formEndpoint);
        const r = await fetch(C.formEndpoint, gas ? { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(data) }
          : { method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json" }, body: JSON.stringify(data) });
        if (!r.ok) throw 0;
        form.reset(); msg.className = "form__msg ok"; msg.textContent = EN ? "Thank you! Your feedback was received." : "شكراً لك! وصلني رأيك.";
      } catch { msg.className = "form__msg bad"; msg.textContent = EN ? "It didn't go through. Please try again." : "لم يصل الرأي. حاول مرة أخرى."; }
      return;
    }
    if (waUrl) {
      window.open(`${waUrl}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
      msg.className = "form__msg ok"; msg.textContent = EN ? "We opened WhatsApp with your feedback. Press send there to finish. Thank you!" : "فتحنا واتساب ومعه رأيك. اضغط إرسال هناك. شكراً لك!";
    } else if (C.email) {
      location.href = `mailto:${C.email}?subject=${encodeURIComponent("رأي متدرب")}&body=${encodeURIComponent(text)}`;
    }
  });
})();
