/* ============================================================
   Нэгдсэн захиалга — бүх сайтын захиалгыг нэг жагсаалтад

   Админ (ADMIN_PIN) энэ Function-оор дамжуулан:
   - zuvhuntuund.com-ийн өөрийн захиалгууд
   - bouquet.zuvhuntuund.com (Сонин баглаа)
   - openwhen.zuvhuntuund.com (Open when)
   - Бидний он (wrapped)
   - kidsbook.zuvhuntuund.com (Хүүхдийн ном) — PIN нь KIDSBOOK_ADMIN_PIN, байхгүй бол ADMIN_PIN
   -ын захиалгыг нэгэн зэрэг уншиж, төлөв, төлбөрийг өөрчилнө.

   Дэд сайтуудын нууц үг (тус бүрийн ADMIN_PASS) энд Environment variables-д:
   - BOUQUET_ADMIN_PASS, OPENWHEN_ADMIN_PASS, WRAPPED_ADMIN_PASS
   - бүгд ижил бол зөвхөн SUBSITE_ADMIN_PASS тохируулахад хангалттай
   Хаягуудыг солих бол: BOUQUET_URL, OPENWHEN_URL, WRAPPED_URL
   ============================================================ */

const { readDoc, writeDoc } = require("./_data.js");
const ordersFn = require("./orders.js");

const json = (status, body) => ({ statusCode: status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }, body: JSON.stringify(body) });
const checkPin = (pin) => typeof process.env.ADMIN_PIN === "string" && process.env.ADMIN_PIN.length > 0 && pin === process.env.ADMIN_PIN;
const env = (k) => process.env[k] || "";

const SITES = {
  zt: { name: "Зөвхөн түүнд", statuses: { new: "Шинэ", confirmed: "Баталгаажсан", done: "Дууссан", cancelled: "Цуцалсан" }, closed: ["done", "cancelled"] },
  bouquet: { name: "Сонин баглаа", url: () => env("BOUQUET_URL") || "https://bouquet.zuvhuntuund.com", pass: () => env("BOUQUET_ADMIN_PASS") || env("SUBSITE_ADMIN_PASS"), admin: (u, id) => `${u}/admin.html#${id}`, statuses: { new: "Шинэ", printed: "Хэвлэсэн", done: "Дууссан" }, closed: ["done"] },
  openwhen: { name: "Open when", url: () => env("OPENWHEN_URL") || "https://openwhen.zuvhuntuund.com", pass: () => env("OPENWHEN_ADMIN_PASS") || env("SUBSITE_ADMIN_PASS"), admin: (u, id) => `${u}/admin.html#${id}`, statuses: { new: "Шинэ", printed: "Хэвлэсэн", delivered: "Хүргэсэн" }, closed: ["delivered"] },
  kidsbook: { name: "Хүүхдийн ном", url: () => env("KIDSBOOK_URL") || "https://kidsbook.zuvhuntuund.com", pass: () => env("KIDSBOOK_ADMIN_PIN") || env("ADMIN_PIN"), header: "x-admin-pin", admin: (u) => `${u}/admin`, statuses: { new: "Шинэ", paid: "Төлсөн", completed: "Дууссан", cancelled: "Цуцалсан" }, closed: ["completed", "cancelled"] },
  wrapped: { name: "Бидний он", url: () => env("WRAPPED_URL") || "https://zt-wrapped.netlify.app", pass: () => env("WRAPPED_ADMIN_PASS") || env("SUBSITE_ADMIN_PASS"), admin: (u, id) => `${u}/admin#${id}`, statuses: { new: "Шинэ", printed: "Хэвлэсэн", done: "Дууссан", cancelled: "Цуцалсан" }, closed: ["done", "cancelled"] },
};

async function sub(site, path, opts = {}) {
  const S = SITES[site];
  if (!S.pass()) { const e = new Error("Нууц үг тохируулаагүй"); e.code = "nopass"; throw e; }
  const r = await fetch(S.url() + path, {
    method: opts.method || "GET",
    headers: { [S.header || "x-admin-pass"]: S.pass(), ...(opts.body ? { "content-type": "application/json" } : {}) },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    signal: AbortSignal.timeout(9000),
  });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401) { const e = new Error("Нууц үг таарахгүй байна"); e.code = "badpass"; throw e; }
  if (!r.ok) throw new Error(j.error || `Алдаа (${r.status})`);
  return j;
}

// Сайт бүрийн захиалгыг нэг хэлбэрт оруулна
const row = (site, o) => {
  const S = SITES[site];
  return { site, siteName: S.name, statuses: S.statuses, closed: S.closed.includes(o.status), ...o, statusLabel: S.statuses[o.status] || o.status || "—" };
};
const loaders = {
  async zt() {
    const doc = await readDoc();
    return (doc.orders || []).map((o) => row("zt", {
      id: o.id, number: o.orderNumber || "", createdAt: o.createdAt, name: o.customerName || "", phone: o.customerPhone || "",
      title: [o.container?.name, ...(o.items || []).map((i) => i.name)].filter(Boolean).slice(0, 3).join(", ") || (o.note || "").slice(0, 60),
      total: Number(o.total) || 0, paid: o.status === "confirmed" || o.status === "done", paidNote: o.customerConfirmedPaid ? "Шилжүүлсэн гэж мэдэгдсэн" : "",
      delivery: o.deliveryMethod === "pickup" ? "Очиж авна" : "Хүргэлт", status: o.status || "new", link: "",
    }));
  },
  async bouquet() {
    const { orders } = await sub("bouquet", "/api/orders");
    const u = SITES.bouquet.url();
    return orders.map((o) => row("bouquet", {
      id: o.id, number: o.id, createdAt: o.createdAt, name: o.contact?.name || "", phone: o.contact?.phone || "",
      title: `Сонин баглаа${o.name ? ` · ${o.name}` : ""}`, total: o.total || 0, paid: !!o.paid, paidNote: o.payMethod === "bank" && !o.paid ? "Дансаар" : "",
      delivery: o.delivery === "pickup" ? "Очиж авна" : "Хүргэлт", status: o.status || "new", link: SITES.bouquet.admin(u, o.id),
    }));
  },
  async openwhen() {
    const { orders } = await sub("openwhen", "/api/orders");
    const u = SITES.openwhen.url();
    return orders.map((o) => row("openwhen", {
      id: o.id, number: o.id, createdAt: o.createdAt, name: o.name || "", phone: o.phone || "",
      title: `Open when · ${o.count || 0} захидал${o.to ? ` · ${o.to}-д` : ""}`, total: o.total || 0, paid: !!o.paid, paidNote: "",
      delivery: o.delivery === "pickup" ? "Очиж авна" : "Хүргэлт", status: o.status || "new", link: SITES.openwhen.admin(u, o.id),
    }));
  },
  async kidsbook() {
    const { orders } = await sub("kidsbook", "/.netlify/functions/list-orders");
    const u = SITES.kidsbook.url();
    return orders.map((o) => row("kidsbook", {
      id: o.id, number: o.orderNumber || o.id, createdAt: o.createdAt, name: o.customerEmail || "", phone: o.contactPhone || "",
      title: `Хүүхдийн ном · ${o.childName || "нэргүй"}${o.totalPages ? ` · ${o.pageCount || 0}/${o.totalPages} хуудас` : ""}`,
      total: Number(o.price) || 0, paid: o.status === "paid" || o.status === "completed", paidNote: o.paymentClaimedAt ? "Төлсөн гэж мэдэгдсэн" : "",
      delivery: o.contactAddress ? "Хүргэлт" : "", status: o.status || "new", link: SITES.kidsbook.admin(u),
    }));
  },
  async wrapped() {
    const { orders } = await sub("wrapped", "/api/orders");
    const u = SITES.wrapped.url();
    return orders.map((o) => row("wrapped", {
      id: o.id, number: o.id, createdAt: o.createdAt, name: o.contact?.name || "", phone: o.contact?.phone || "",
      title: `Бидний он · ${o.names || ""}${o.kind && o.kind !== "news" ? " · баглаатай" : ""}`, total: o.total || 0, paid: !!o.paid, paidNote: "",
      delivery: o.delivery === "pickup" ? "Очиж авна" : "Хүргэлт", status: o.status || "new", link: SITES.wrapped.admin(u, o.id), print: `${u}/?print=${o.id}`,
    }));
  },
};

async function ztStatus(pin, id, status) {
  const r = await ordersFn.handler({ httpMethod: "POST", body: JSON.stringify({ action: "updateStatus", pin, id, status }) });
  if (r.statusCode !== 200) throw new Error("Төлөв өөрчилж чадсангүй");
}

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return json(405, { error: "Method not allowed" });
  let body;
  try { body = JSON.parse(event.body || "{}"); } catch { return json(400, { error: "Bad JSON" }); }
  if (!checkPin(body.pin)) return json(401, { error: "Invalid PIN" });

  try {
    if (body.action === "list") {
      const names = Object.keys(loaders);
      const res = await Promise.allSettled(names.map((n) => loaders[n]()));
      const orders = [], errors = [];
      res.forEach((r, i) => {
        if (r.status === "fulfilled") orders.push(...r.value);
        else errors.push({ site: names[i], siteName: SITES[names[i]].name, error: r.reason?.message || "Холбогдож чадсангүй", code: r.reason?.code || "" });
      });
      orders.sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
      // Бидний он: хэдэн хос түүхээ хийсэн бэ
      const stats = {};
      try { const w = await sub("wrapped", "/api/stats"); stats.wrapped = { total: w.total, today: w.today, week: w.week, paidOrders: w.paidOrders }; } catch (e) {}
      return json(200, { ok: true, orders, errors, stats });
    }

    // Олон захиалгыг нэг дор хаах. Зөвхөн түүнд-ийн захиалгад имэйл явуулахгүй (чимээгүй)
    if (body.action === "bulk") {
      const items = (Array.isArray(body.items) ? body.items : []).slice(0, 500);
      const done = [], failed = [];
      const zt = items.filter((x) => x.site === "zt" && SITES.zt.statuses[x.status]);
      if (zt.length) {
        const doc = await readDoc();
        for (const x of zt) {
          const o = (doc.orders || []).find((y) => y.id === x.id);
          if (o) { o.status = x.status; o.statusUpdatedAt = new Date().toISOString(); done.push(x.id); } else failed.push({ id: x.id, error: "Олдсонгүй" });
        }
        await writeDoc(doc);
      }
      for (const x of items.filter((y) => y.site !== "zt")) {
        try {
          if (!SITES[x.site] || !SITES[x.site].statuses[x.status]) throw new Error("Төлөв буруу");
          const enc = encodeURIComponent(String(x.id));
          if (x.site === "kidsbook") await sub("kidsbook", "/.netlify/functions/update-order-status", { method: "POST", body: { id: x.id, status: x.status } });
          else if (x.site === "bouquet") { const full = await sub("bouquet", `/api/orders/${enc}`); await sub("bouquet", `/api/orders/${enc}`, { method: "PUT", body: { ...full, status: x.status } }); }
          else await sub(x.site, `/api/orders/${enc}`, { method: "PUT", body: { status: x.status } });
          done.push(x.id);
        } catch (e) { failed.push({ id: x.id, error: e.message }); }
      }
      return json(200, { ok: true, done: done.length, failed });
    }

    const site = body.site, id = String(body.id || "");
    if (!SITES[site] || !id) return json(400, { error: "Сайт эсвэл дугаар буруу" });
    const enc = encodeURIComponent(id);

    if (body.action === "setStatus") {
      const status = String(body.status || "");
      if (!SITES[site].statuses[status]) return json(400, { error: "Төлөв буруу" });
      if (site === "zt") await ztStatus(body.pin, id, status);
      else if (site === "kidsbook") await sub("kidsbook", "/.netlify/functions/update-order-status", { method: "POST", body: { id, status } });
      else if (site === "bouquet") {
        // Сонин баглааны PUT бүтэн захиалгыг хүлээж авдаг тул эхлээд уншаад төлвийг нь солино
        const full = await sub("bouquet", `/api/orders/${enc}`);
        await sub("bouquet", `/api/orders/${enc}`, { method: "PUT", body: { ...full, status } });
      } else await sub(site, `/api/orders/${enc}`, { method: "PUT", body: { status } });
      return json(200, { ok: true });
    }

    if (body.action === "markPaid") {
      if (site === "zt") await ztStatus(body.pin, id, "confirmed");
      else if (site === "kidsbook") await sub("kidsbook", "/.netlify/functions/update-order-status", { method: "POST", body: { id, status: "paid" } });
      else if (site === "bouquet") {
        const full = await sub("bouquet", `/api/orders/${enc}`);
        await sub("bouquet", `/api/orders/${enc}`, { method: "PUT", body: { ...full, markPaid: true } });
      } else await sub(site, `/api/orders/${enc}`, { method: "PUT", body: { paid: true } });
      return json(200, { ok: true });
    }

    return json(400, { error: "Unknown action" });
  } catch (e) {
    console.error("[hub]", e);
    return json(502, { error: e.message || "Алдаа гарлаа" });
  }
};
