// Баярын амралтын сануулга — 2027.01.04 болмогц автоматаар алга болно
(function () {
  try {
    var today = new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10); // Улаанбаатар
    if (today >= "2027-01-04") return;
    var el = document.createElement("div");
    el.setAttribute("role", "status");
    el.style.cssText = "background:#fff3e0;border-bottom:1px solid #f0c987;color:#5a3b00;font:500 14px/1.45 system-ui,-apple-system,sans-serif;padding:9px 14px;text-align:center;position:relative;z-index:50";
    el.innerHTML = "🎄 <b>1-р сарын 1–3</b> амарна. Энэ хугацаанд захиалсан захиалга <b>1-р сарын 4-нд</b> очно.";
    var add = function () { document.body.insertBefore(el, document.body.firstChild); };
    if (document.body) add(); else document.addEventListener("DOMContentLoaded", add);
  } catch (e) {}
})();
