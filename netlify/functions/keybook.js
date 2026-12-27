/* ============================================================
   Мини цомог (KEY BOOK) — хэрэглэгчийн зураг хадгалах Function

   Зургууд нийтэд харагдахгүй Netlify Blobs-ийн "zt-keybook" store-д
   хадгалагдана (GitHub руу биш — хүмүүсийн хувийн зураг тул).

   POST /api/keybook
   - action="upload" { draft, index, content }  → нийтэд нээлттэй
       draft   : хэрэглэгчийн browser-т үүссэн санамсаргүй ID (a-z0-9, 16–40)
       index   : 1–12
       content : JPEG зураг, base64 (browser дээр 29×35 харьцаагаар тайрч, шахсан)
   - action="get"   { pin, draft }               → зөвхөн ADMIN_PIN-тэй
       → тухайн захиалгын бүх зургийг data URL-аар буцаана (хэвлэх хуудсанд)
   ============================================================ */

const { getStore } = require("@netlify/blobs");

const json = (status, body) => ({ statusCode: status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }, body: JSON.stringify(body) });
const checkPin = (pin) => typeof process.env.ADMIN_PIN === "string" && process.env.ADMIN_PIN.length > 0 && pin === process.env.ADMIN_PIN;

function store(){
  const siteID = process.env.NETLIFY_SITE_ID, token = process.env.NETLIFY_BLOBS_TOKEN;
  return getStore(siteID && token ? { name: "zt-keybook", siteID, token } : "zt-keybook");
}

const DRAFT_RE = /^[a-z0-9]{16,40}$/;
const MAX_BYTES = 700 * 1024;

exports.handler = async (event) => {
  if(event.httpMethod !== "POST") return json(405, { error: "Method not allowed" });
  let body;
  try{ body = JSON.parse(event.body || "{}"); }catch(e){ return json(400, { error: "Bad JSON" }); }

  try{
    if(body.action === "upload"){
      const draft = String(body.draft || "");
      const index = Number(body.index);
      if(!DRAFT_RE.test(draft)) return json(400, { error: "Bad draft" });
      if(!Number.isInteger(index) || index < 1 || index > 12) return json(400, { error: "Bad index" });
      const buf = Buffer.from(String(body.content || ""), "base64");
      if(buf.length < 1000 || buf.length > MAX_BYTES) return json(400, { error: "Зургийн хэмжээ буруу" });
      if(!(buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff)) return json(400, { error: "Зөвхөн JPEG" });
      await store().set(`${draft}/${index}.jpg`, buf, { metadata: { at: new Date().toISOString() } });
      return json(200, { ok: true });
    }

    if(body.action === "get"){
      if(!checkPin(body.pin)) return json(401, { error: "Invalid PIN" });
      const draft = String(body.draft || "");
      if(!DRAFT_RE.test(draft)) return json(400, { error: "Bad draft" });
      const s = store();
      const photos = [];
      for(let i = 1; i <= 12; i++){
        const data = await s.get(`${draft}/${i}.jpg`, { type: "arrayBuffer" });
        photos.push(data ? "data:image/jpeg;base64," + Buffer.from(data).toString("base64") : null);
      }
      return json(200, { ok: true, photos });
    }

    return json(400, { error: "Unknown action" });
  }catch(e){
    console.error("[keybook]", e.message);
    return json(500, { error: "Server error" });
  }
};
