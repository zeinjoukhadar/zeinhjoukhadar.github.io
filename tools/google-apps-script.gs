/**
 * استقبال طلبات موقع Zein Joukhadar في Google Sheets مع إشعار بالبريد
 * =====================================================================
 * طريقة التركيب (مرة واحدة، 5 دقائق):
 *  1. افتحي https://sheets.new لإنشاء جدول جديد، وسمّيه مثلاً «طلبات الموقع».
 *  2. من القائمة: Extensions ← Apps Script.
 *  3. احذفي الكود الموجود والصقي هذا الملف كاملاً، ثم اضغطي Save.
 *  4. Deploy ← New deployment ← اختاري النوع Web app:
 *       Execute as: Me
 *       Who has access: Anyone
 *     ثم Deploy، ووافقي على الصلاحيات المطلوبة.
 *  5. انسخي رابط Web app (ينتهي بـ /exec) والصقيه في لوحة التحكم:
 *     «التواصل والاستمارات» ← «رابط الاستمارات»، ثم «نشر التحديث على الموقع».
 *
 * بعدها: كل طلب يُحفظ في ورقة باسم نوع الطلب (تسجيل بتدريب، حجز استشارة،
 * طلب تدريب لمؤسسة)، ويصلك بريد إلكتروني على حساب Google نفسه.
 */

// البريد الذي تصله الإشعارات. اتركيه فارغاً ليُرسل إلى صاحب الحساب.
const NOTIFY_EMAIL = "";

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const data = JSON.parse(e.postData.contents || "{}");
    const kind = String(data["نوع الطلب"] || "طلبات").slice(0, 90);
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(kind) || ss.insertSheet(kind);

    // headers: keep existing ones, add any new field at the end
    const keys = Object.keys(data);
    let headers = sheet.getLastRow() ? sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].filter(String) : [];
    if (!headers.length) headers = ["تاريخ الاستلام"];
    keys.forEach(function (k) { if (headers.indexOf(k) === -1) headers.push(k); });
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight("bold");
    sheet.setFrozenRows(1);

    const row = headers.map(function (h) { return h === "تاريخ الاستلام" ? new Date() : (data[h] != null ? String(data[h]) : ""); });
    sheet.appendRow(row);

    const to = NOTIFY_EMAIL || Session.getEffectiveUser().getEmail();
    if (to) {
      const body = keys.map(function (k) { return k + ": " + data[k]; }).join("\n");
      MailApp.sendEmail(to, "طلب جديد من الموقع: " + kind, body + "\n\nكل الطلبات في: " + ss.getUrl());
    }
    return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) })).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return ContentService.createTextOutput("يعمل. هذا الرابط يستقبل طلبات الموقع.");
}
