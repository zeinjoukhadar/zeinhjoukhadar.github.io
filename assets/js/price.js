/* Price display: US dollars or Syrian pounds, chosen in the dashboard (SITE.pricing).
   For Syrian pounds each item uses its own pound price (groupSyp, privateSyp, priceSyp);
   if that is empty and an exchange rate is set, the dollar price × rate is used,
   rounded to the nearest 1,000. With neither, the dollar price is shown. */
window.ZJP = (() => {
  const pricing = (site) => ((site || window.SITE || {}).pricing) || {};
  function value(obj, key, site) {
    const p = pricing(site);
    if (p.currency === "SYP") {
      const own = obj[key + "Syp"];
      if (own != null && own !== "" && +own > 0) return { n: +own, unit: "SYP" };
      if (+p.rate > 0 && +obj[key] >= 0) return { n: Math.round((+obj[key] * +p.rate) / 1000) * 1000, unit: "SYP" };
    }
    return { n: +obj[key] || 0, unit: "USD" };
  }
  const num = (n, unit) => (unit === "SYP" ? Math.round(n).toLocaleString("en-US") + " ل.س" : "$" + Math.round(n));
  const fmt = (obj, key, site) => { const v = value(obj, key, site); return num(v.n, v.unit); };
  const isSyp = (site) => pricing(site).currency === "SYP";
  const note = (site) => isSyp(site) ? "جميع الأسعار بالليرة السورية وتشمل كامل مدة التدريب." : "جميع الأسعار بالدولار الأمريكي وتشمل كامل مدة التدريب.";
  return { value, num, fmt, isSyp, note };
})();
