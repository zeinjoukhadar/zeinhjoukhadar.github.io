/* Arabic / English switch.
   Arabic is the page as written. In English the site content comes from data-en.js,
   and interface text is translated in place from the dictionary below. */
(() => {
  "use strict";
  const lang = window.ZJ_LANG || "ar";
  const EN = lang === "en";
  window.ZJ_I18N = { lang, EN };

  /* ---------- language buttons ---------- */
  function setLang(l) {
    try { localStorage.setItem("zjLang", l); } catch {}
    const u = new URL(location.href); u.searchParams.delete("lang"); if (l === "en") u.searchParams.set("lang", "en");
    location.href = u.toString();
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-lang]"); if (!b) return;
    e.preventDefault(); setLang(EN ? "ar" : "en");
  });
  const labelButtons = () => document.querySelectorAll("[data-lang]").forEach((b) => {
    b.textContent = EN ? "عربي" : "EN";
    b.setAttribute("lang", EN ? "ar" : "en");
    b.setAttribute("aria-label", EN ? "التبديل إلى العربية" : "Switch to English");
  });
  if (document.readyState !== "loading") labelButtons(); else document.addEventListener("DOMContentLoaded", labelButtons);

  if (!EN) return;

  /* ---------- English content ---------- */
  const S = window.SITE, E = window.SITE_EN;
  if (S && E) {
    S.texts = S.texts || {};
    Object.keys(E.texts || {}).forEach((k) => { S.texts[k] = E.texts[k]; });
    (S.stats || []).forEach((s, i) => { if (E.stats && E.stats[i]) s.label = E.stats[i]; });
    (S.tracks || []).forEach((t) => { t.ar = t.en || t.ar; if (E.tracks && E.tracks[t.id]) t.text = E.tracks[t.id]; });
    (S.trainings || []).forEach((t) => { t.ar = t.en || t.ar; const e = E.trainings && E.trainings[t.id]; if (e) Object.assign(t, e); });
    const byIndex = (arr, en) => (arr || []).map((x, i) => (en && en[i] != null ? en[i] : x));
    if (S.consulting) {
      S.consulting.areas = byIndex(S.consulting.areas, E.consulting && E.consulting.areas);
      (S.consulting.packages || []).forEach((p) => { const e = E.consulting && E.consulting.packages && E.consulting.packages[p.id]; if (e) Object.assign(p, e); });
    }
    if (S.corporate) {
      S.corporate.areas = byIndex(S.corporate.areas, E.corporate && E.corporate.areas);
      S.corporate.steps = byIndex(S.corporate.steps, E.corporate && E.corporate.steps);
    }
    S.faq = byIndex(S.faq, E.faq);
  }

  /* ---------- interface dictionary ---------- */
  const MAP = {
    "تخطَّ إلى المحتوى": "Skip to content", "تخطي": "Skip", "القائمة الرئيسية": "Main menu", "قائمة الجوال": "Mobile menu",
    "فتح القائمة": "Open menu", "إغلاق القائمة": "Close menu", "Zein Joukhadar — الرئيسية": "Zein Joukhadar — Home",
    "التدريبات": "Trainings", "الاستشارات": "Consulting", "المؤسسات": "Organizations", "من أنا": "About", "الأسئلة": "FAQ",
    "التدريبات القادمة": "Upcoming workshops", "تدريبات المؤسسات": "Corporate training", "الأسئلة الشائعة": "FAQ",
    "التواصل": "Contact", "التواصل والتسجيل": "Contact & booking", "صفحة التسجيل": "Registration page", "الرئيسية": "Home",
    "احجز مقعدك": "Book your seat", "تصفح التدريبات": "Browse trainings", "احجز استشارتك": "Book a consultation", "تواصل معي": "Contact me",
    "حرّك المؤشر للتبديل": "Move your cursor to switch", "بالأرقام": "In numbers", "زين جوخه دار": "Zein Joukhadar",
    "أربعة مسارات تدريبية": "Four training tracks", "اختر المسار الأقرب لهدفك، وتصفّح تدريباته.": "Pick the track closest to your goal and browse its trainings.",
    "عرض التدريبات": "View trainings", "تدريبات": "trainings", "تدريب": "training", "تدريباً": "trainings", "مسارات": "tracks", "أو مجموعات": "or groups",
    "جميع التدريبات": "All trainings", "الكل": "All", "تصفية حسب المسار": "Filter by track", "ابحث عن تدريب": "Search trainings",
    "ابحث: تسعير، LinkedIn، مقابلات…": "Search: pricing, LinkedIn, interviews…", "عرض الأسعار": "Price view",
    "سعر المقعد الجماعي": "Group seat price", "سعر التدريب الخاص": "Private training price", "ترتيب": "Sort",
    "الترتيب الافتراضي": "Default order", "السعر: الأقل أولاً": "Price: low to high", "السعر: الأعلى أولاً": "Price: high to low",
    "الساعات: الأقصر أولاً": "Hours: shortest first", "الساعات: الأطول أولاً": "Hours: longest first", "طريقة العرض": "View",
    "بطاقات": "Cards", "جدول الأسعار": "Price table", "جميع الأسعار بالدولار الأمريكي وتشمل كامل مدة التدريب.": "All prices are in US dollars and cover the whole training.",
    "جميع الأسعار بالليرة السورية وتشمل كامل مدة التدريب.": "All prices are in Syrian pounds and cover the whole training.",
    "التفاصيل": "Details", "/ مقعد": "/ seat", "قريباً": "Coming soon", "التسجيل مفتوح": "Registration open", "اكتمل العدد": "Fully booked",
    "انتهى التدريب": "Completed", "متاح حسب الطلب": "On request", "التسجيل مغلق": "Registration closed", "التسجيل مغلق حالياً": "Registration is closed for now", "مغلق": "Closed",
    "جلسة واحدة": "1 session", "جلستان": "2 sessions", "التدريب": "Training", "المسار": "Track", "الساعات": "Hours", "جماعي للفرد": "Group, per person",
    "لا يوجد تدريب يطابق بحثك. جرّب كلمة أخرى أو اختر «الكل».": "No training matches your search. Try another word or choose “All”.", "عرض كل التدريبات": "Show all trainings",
    "ساعة تدريبية": "training hours", "جلسات": "sessions", "جلسة": "session", "المقعد الجماعي للفرد": "Group seat, per person", "التدريب الخاص كاملاً": "Full private training",
    "نبذة عن التدريب": "About this training", "الفئة المستهدفة": "Who it's for", "المحاور التدريبية": "Topics", "المخرجات التدريبية": "Outcomes",
    "المتطلبات المسبقة": "Prerequisites", "الحالة:": "Status:", "· الموعد:": "· Date:", "يُحدد لاحقاً": "To be announced",
    "النمط: حضوري أو أونلاين · المجموعة: من 15 إلى 20 متدرباً · التدريب الخاص: بالتنسيق مع المدربة": "Format: in person or online · Group: 15 to 20 trainees · Private: arranged with the trainer",
    "المتابعة بعد التدريب: عبر واتساب، وفق المدة المحددة للتدريب.": "Follow-up: on WhatsApp, for the period set for the training.",
    "سجّل اهتمامك": "Register interest", "اطلب تدريباً خاصاً": "Request private training", "إغلاق": "Close",
    "نعمل حالياً على تجهيز تدريباتنا القادمة. سجّل اهتمامك ليصلك إشعار عند فتح التسجيل.": "We're preparing our next trainings. Register your interest and we'll let you know when registration opens.",
    "Upcoming Workshops": "Upcoming Workshops",
    "أنماط التدريب": "Training formats", "اختر النمط": "Choose a format", "التدريب الجماعي": "Group training", "التدريب الخاص": "Private training", "المخصص للمؤسسات": "Custom & corporate",
    "تجربة تفاعلية ضمن مجموعة من 15 إلى 20 متدرباً، تجمع بين تبادل الخبرات والنقاشات والأنشطة الجماعية والتطبيق العملي، مع متابعة عبر واتساب بعد انتهاء التدريب.": "An interactive experience in a group of 15 to 20 trainees, combining shared experience, discussion, group activities and practice, with WhatsApp follow-up after the training.",
    "تجربة فردية مصممة وفق احتياجاتك وأهدافك ومستواك المهني، مع مرونة في المواعيد وتطبيقات عملية مخصصة وتغذية راجعة مباشرة ومتابعة شخصية.": "A one-to-one experience designed around your needs, goals and level, with flexible scheduling, tailored practice, direct feedback and personal follow-up.",
    "برامج مخصصة للمجموعات وفرق العمل والشركات والمؤسسات، يتحدد محتواها ومدتها وتكلفتها وفق الاحتياجات والأهداف التدريبية.": "Custom programs for groups, teams, companies and organizations, with content, length and cost set by their needs and goals.",
    "عدد المتدربين": "Trainees", "المواعيد": "Schedule", "المحتوى": "Content", "التطبيق": "Practice", "التغذية الراجعة": "Feedback", "المتابعة": "Follow-up",
    "طريقة التدريب": "Delivery", "التكلفة": "Cost", "من 15 إلى 20": "15 to 20", "شخص واحد": "One person", "محددة مسبقاً": "Set in advance",
    "بالتنسيق مع المتدرب": "Arranged with you", "منهج موحد": "Standard curriculum", "قابل للتخصيص": "Customizable", "فردي وجماعي": "Individual and group",
    "فردي ومخصص": "Individual and tailored", "ضمن المجموعة": "Within the group", "شخصية ومفصلة": "Personal and detailed", "مجموعة واتساب": "WhatsApp group",
    "واتساب خاص": "Private WhatsApp", "حضوري أو أونلاين": "In person or online", "حسب المجموعة": "Depends on the group", "بالاتفاق مع الجهة": "Agreed with the organization",
    "مصمم لأهداف الجهة": "Designed for the organization's goals", "عرض سعر مخصص": "Custom quote", "اطلب عرض سعر": "Request a quote",
    "لماذا تتدرب معي؟": "Why train with me?", "تجربة تدريبية تقوم على المشاركة والتطبيق، وتستمر بعد آخر جلسة.": "Training built on participation and practice that continues after the last session.",
    "التدريب التفاعلي": "Interactive training", "مشاركة ونقاش بعيداً عن التلقين التقليدي.": "Participation and discussion, not lecturing.",
    "التطبيق العملي": "Hands-on practice", "تمارين وأنشطة مرتبطة بواقع سوق العمل.": "Exercises and activities tied to the real job market.",
    "المتابعة بعد التدريب": "Follow-up after training", "دعم ومتابعة عبر واتساب.": "Support and follow-up on WhatsApp.",
    "مخرجات واضحة": "Clear outcomes", "مهارات قابلة للتطبيق والاستخدام.": "Skills you can apply and use.",
    "تطوير الأداء من خلال الملاحظات والتقييم.": "Improving through notes and evaluation.", "المرونة": "Flexibility", "اختيار بين التدريب الخاص والجماعي.": "Choose private or group training.",
    "رؤيتي": "My vision", "رسالتي": "My mission", "قيم العمل": "Core values", "الاحترافية": "Professionalism", "التعلم المستمر": "Continuous learning",
    "التفاعل والمشاركة": "Engagement", "الالتزام": "Commitment", "التطوير المستدام": "Sustainable growth", "جهات تعاونت معها": "Organizations I've worked with",
    "الاستشارات الفردية": "One-to-one consulting", "جلسات تساعدك على تحليل وضعك المهني الحالي، وتحديد التحديات التي تواجهك، ووضع خطة عملية تتناسب مع مهاراتك وأهدافك.": "Sessions that help you review your current situation, define your challenges and build a practical plan that fits your skills and goals.",
    "اطلب استشارة": "Request a consultation", "مجالات الاستشارات": "Consulting areas",
    "تدريبات الشركات والمؤسسات": "Corporate & organizational training", "برامج تدريبية مخصصة لتطوير مهارات الموظفين وفرق العمل، يتم تصميمها وفق احتياجات المؤسسة وأهدافها.": "Custom training programs to develop employees and teams, designed around each organization's needs and goals.",
    "تتحدد التكلفة حسب عدد المشاركين، وعدد الساعات، والمحتوى المطلوب، ومكان التدريب، وطريقة التنفيذ.": "Cost depends on the number of participants, hours, content, location and delivery format.",
    "اطلب عرض سعر مخصص": "Request a custom quote", "آلية العمل": "How it works",
    "من داخل التدريبات": "Inside the trainings", "لحظات من الجلسات، والأنشطة، والتطبيقات العملية": "Moments from sessions, activities and practice",
    "أشارك يوميات التدريبات والمحتوى المهني على إنستغرام.": "I share training days and professional content on Instagram.", "تابع على إنستغرام": "Follow on Instagram",
    "آراء المتدربين": "What trainees say", "لم تجد جوابك؟": "Didn't find your answer?", "اسألني مباشرة": "Ask me directly",
    "جاهز للخطوة القادمة؟": "Ready for your next step?", "خلينا نشتغل سوا على تطوير مهاراتك وبناء مسارك المهني.": "Let's work together on your skills and your career path.",
    "تواصل عبر واتساب": "Message on WhatsApp", "البريد الإلكتروني": "Email", "راسلني على إنستغرام": "Message me on Instagram",
    "نوع الطلب": "Request type", "تسجيل بتدريب": "Training registration", "حجز استشارة": "Book a consultation", "طلب لمؤسسة": "For an organization",
    "الاسم الكامل": "Full name", "العمر": "Age", "اختياري": "optional", "الدولة والمدينة": "Country and city", "رقم واتساب مع رمز الدولة": "WhatsApp number with country code",
    "الوضع المهني الحالي": "Current situation", "طالب، موظف، فريلانسر…": "Student, employee, freelancer…", "التدريب المطلوب": "Training", "اختر التدريب": "Choose a training",
    "نمط التدريب": "Training type", "جماعي": "Group", "خاص": "Private", "أونلاين": "Online", "حضوري": "In person", "مدمج": "Blended",
    "مستوى الخبرة الحالي": "Experience level", "اختر": "Choose", "مبتدئ": "Beginner", "متوسط": "Intermediate", "متقدم": "Advanced",
    "المواعيد المناسبة": "Preferred times", "مثلاً: مساءً، أيام السبت": "e.g. evenings, Saturdays", "الهدف من التسجيل": "Your goal", "ملاحظات إضافية": "Notes",
    "أوافق على استخدام بياناتي للتواصل بخصوص هذا الطلب فقط.": "I agree to my details being used only to contact me about this request.",
    "إرسال طلب التسجيل": "Send registration", "الدولة": "Country", "رقم واتساب": "WhatsApp number", "مجال الاستشارة": "Consulting area", "اختر المجال": "Choose an area",
    "الباقة المطلوبة": "Package", "اختر الباقة": "Choose a package", "المشكلة أو التحدي الرئيسي": "Main challenge", "الهدف من الاستشارة": "Goal of the consultation",
    "الموعد المناسب": "Preferred time", "إرسال طلب الاستشارة": "Send consultation request", "اسم المؤسسة": "Organization", "اسم الشخص المسؤول": "Contact person",
    "المسمى الوظيفي": "Job title", "رقم التواصل": "Phone", "المجال التدريبي المطلوب": "Training topic", "عدد المشاركين": "Participants", "الفئة المستهدفة ": "Target group",
    "عدد الساعات المتوقع": "Expected hours", "الموعد المقترح": "Proposed date", "الأهداف التدريبية": "Training goals", "الميزانية المتوقعة": "Expected budget", "طلب عرض سعر": "Request a quote",
    "هذا الحقل مطلوب.": "This field is required.", "اكتب بريداً إلكترونياً صحيحاً.": "Enter a valid email address.", "أكمل الحقول المحددة بالأحمر.": "Complete the fields marked in red.",
    "جارٍ الإرسال…": "Sending…", "فتحنا واتساب ومعه نص طلبك. اضغط إرسال هناك لإتمام الطلب.": "We opened WhatsApp with your request. Press send there to finish.",
    "فتحنا بريدك ومعه نص طلبك. اضغط إرسال لإتمام الطلب.": "We opened your email with your request. Press send to finish.",
    "شكراً لاهتمامك بتدريباتنا. تم استلام طلبك، وسيتم التواصل معك لتأكيد التفاصيل والمواعيد وآلية الدفع.": "Thanks for your interest. Your request was received, and we'll contact you to confirm details, dates and payment.",
    "تم استلام طلبك، وسيتم التواصل معك قريباً.": "Your request was received. We'll be in touch soon.",
    "لم يصل الطلب بسبب مشكلة في الاتصال. حاول مرة أخرى أو تواصل عبر إنستغرام.": "The request didn't go through because of a connection problem. Try again or message on Instagram.",
    "طلبك جاهز للإرسال": "Your request is ready to send", "جارٍ نسخ نص الطلب…": "Copying your request…", "تم نسخ نص الطلب.": "Request copied.",
    "اضغط «نسخ الطلب» قبل فتح المحادثة.": "Press “Copy request” before opening the chat.", "اضغط «فتح محادثة إنستغرام».": "Press “Open Instagram chat”.",
    "الصق النص في خانة الرسالة (ضغطة مطوّلة ثم «لصق»).": "Paste the text into the message box (long-press, then “Paste”).", "اضغط إرسال، وسنتواصل معك لتأكيد التفاصيل.": "Press send, and we'll contact you to confirm the details.",
    "فتح محادثة إنستغرام": "Open Instagram chat", "نسخ الطلب": "Copy request", "لم يُنسخ تلقائياً. حدّد النص وانسخه يدوياً.": "It wasn't copied automatically. Select the text and copy it.",
    "الصق نص الطلب في محادثة إنستغرام واضغط إرسال. سنتواصل معك لتأكيد التفاصيل.": "Paste your request into the Instagram chat and press send. We'll contact you to confirm the details.",
    "روابط مختصرة": "Quick links", "سياسة الخصوصية والشروط والأحكام وسياسة الإلغاء والاسترداد تُنشر بعد اعتمادها.": "Privacy, terms and cancellation policies will be published once approved.",
    "شاركنا رأيك": "Share your feedback", "مجالاً": "areas",
    "التسجيل مع زين جوخه دار": "Register with Zein Joukhadar",
    "رأيك يساعد غيرك على اختيار التدريب المناسب، ويساعدني على تطوير التدريبات. يستغرق دقيقة واحدة.": "Your feedback helps others choose the right training and helps me improve. It takes one minute.",
    "الاسم": "Name", "التدريب الذي حضرته": "Training you attended", "تقييمك للتدريب": "Your rating", "التقييم من 5": "Rating out of 5",
    "رأيك بالتدريب": "Your feedback", "ما الذي استفدته؟ وكيف ساعدك التدريب؟": "What did you gain? How did the training help you?",
    "أوافق على نشر رأيي مع اسمي على موقع زين.": "I agree to my feedback being published with my name on Zein's site.", "إرسال رأيي": "Send my feedback", "Feedback": "Feedback", "Registration": "Registration",
    "اختر نوع الطلب واملأ معلوماتك. يصلني طلبك مباشرة، وأتواصل معك لتأكيد التفاصيل والمواعيد وآلية الدفع.": "Choose a request type and fill in your details. Your request comes straight to me, and I'll contact you to confirm details, dates and payment.",
    "الموقع الرئيسي": "Main site", "واتساب": "WhatsApp", "Zein Joukhadar — الموقع الرئيسي": "Zein Joukhadar — Main site",
    "شكراً لك. تم استلام طلبك، وسيتم التواصل معك لتأكيد التفاصيل والمواعيد وآلية الدفع.": "Thank you. Your request was received, and we'll contact you to confirm details, dates and payment.",
    "لم يصل الطلب بسبب مشكلة في الاتصال. حاول مرة أخرى أو تواصل عبر واتساب.": "The request didn't go through because of a connection problem. Try again or message on WhatsApp.",
    "شاهد الموقع على الجوال": "See the site on a phone", "معاينة الموقع على الجوال": "Phone preview", "حجم الشاشة": "Screen size",
    "جوال": "Phone", "جوال صغير": "Small phone", "تابلت": "Tablet",
    /* quiz */
    "أي تدريب يناسبني؟": "Which training suits me?", "خمسة أسئلة سريعة، وتحصل على التدريب الأنسب لوضعك وهدفك.": "Five quick questions to find the training that fits your situation and goal.",
    "ابدأ الاختبار": "Start the quiz", "دقيقة واحدة": "1 minute",
    /* seats */
    "اكتمل العدد في هذا التدريب": "This training is fully booked",
    /* testimonials */
    "كنت من متدربي زين؟": "Trained with Zein?", "شاركنا تجربتك": "Share your experience"
  };
  const PATTERNS = [
    [/^(\d+) ساعات$/, "$1 hours"], [/^(\d+) ساعة$/, "$1 hours"], [/^(\d+) جلسات$/, "$1 sessions"],
    [/^(\d+) من (\d+) تدريباً$/, "$1 of $2 trainings"], [/^(\d+) مجالاً$/, "$1 areas"],
    [/^([\d,]+) ل\.س$/, "$1 SYP"], [/^(.*) — التسجيل مغلق$/, "$1 — registration closed"], [/^(.*) — اكتمل العدد$/, "$1 — fully booked"],
    [/^المقاعد المتبقية: (\d+) من (\d+)$/, "Seats left: $1 of $2"], [/^بقي (\d+) فقط$/, "Only $1 left"],
    [/^السؤال (\d+) من (\d+)$/, "Question $1 of $2"],
    [/^تفاصيل (.*)$/, "Details: $1"], [/^التسجيل في «(.*)» مغلق حالياً\. يمكنك اختيار تدريب آخر أو التواصل عبر واتساب\.$/, "Registration for “$1” is closed for now. You can choose another training or message on WhatsApp."], [/^(\d) من 5$/, "$1 out of 5"]
  ];
  const AR = /[\u0600-\u06FF]/;
  function tr(text) {
    const k = text.trim().replace(/\s+/g, " ");
    if (!k || !AR.test(k)) return null;
    if (MAP[k] != null) return text.replace(text.trim(), MAP[k]);
    for (const [re, rep] of PATTERNS) if (re.test(k)) return k.replace(re, rep);
    return null;
  }
  const ATTRS = ["placeholder", "aria-label", "title", "label"];
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { const r = tr(root.nodeValue); if (r != null) root.nodeValue = r; return; }
    if (root.nodeType !== 1 || root.closest("script, style, [data-no-tr]")) return;
    const els = [root, ...root.querySelectorAll("*")];
    els.forEach((el) => ATTRS.forEach((a) => { const v = el.getAttribute && el.getAttribute(a); if (v) { const r = tr(v); if (r != null) el.setAttribute(a, r); } }));
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
    nodes.forEach((n) => { if (n.parentElement && n.parentElement.closest("script, style, [data-no-tr]")) return; const r = tr(n.nodeValue); if (r != null) n.nodeValue = r; });
  }
  window.ZJ_I18N.t = (s) => { const r = tr(s); return r == null ? s : r.trim(); };
  function start() {
    document.title = "Zein Joukhadar | Professional Trainer & Freelance Consultant";
    walk(document.body);
    new MutationObserver((muts) => muts.forEach((m) => {
      if (m.type === "characterData") walk(m.target);
      else m.addedNodes.forEach(walk);
    })).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
