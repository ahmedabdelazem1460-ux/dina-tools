// إرسال إشعارات الجوال (Web Push). تُستدعى من مشغّل جدول notifications فقط (برأس x-push-secret). sql/143
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });
const SUBJECT = "https://madarisera.com";

async function config() {
  const get = async () => (await db.from("push_config").select("*").eq("id", 1).maybeSingle()).data;
  let c = await get();
  if (!c) { // أول تشغيل: تولّد الدالة مفاتيحها وتحفظها في جدول لا تقرؤه إلا هي
    const k = webpush.generateVAPIDKeys();
    await db.from("push_config").insert({ id: 1, url: Deno.env.get("SUPABASE_URL"), public_key: k.publicKey, private_key: k.privateKey, secret: crypto.randomUUID() + crypto.randomUUID() });
    c = await get();
  }
  return c;
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const body = await req.json().catch(() => ({}));
  const c = await config();
  if (!c) return json({ error: "config" }, 500);
  if (body.op === "init") return json({ ok: true });
  if (req.headers.get("x-push-secret") !== c.secret) return json({ error: "auth" }, 401);
  const options = { TTL: 3600, urgency: "high" as const, vapidDetails: { subject: SUBJECT, publicKey: c.public_key, privateKey: c.private_key } };
  if (body.op === "selftest") { // يتأكد أن التشفير والتوقيع يعملان دون إرسال شيء
    const r = new Uint8Array(16); crypto.getRandomValues(r);
    const d = webpush.generateRequestDetails({ endpoint: "https://fcm.googleapis.com/fcm/send/x", keys: { p256dh: webpush.generateVAPIDKeys().publicKey, auth: btoa(String.fromCharCode(...r)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") } }, "{}", options);
    return json({ ok: true, bytes: d.body?.length ?? 0 });
  }
  const { data: n } = await db.from("notifications").select("id, staff_id, kind, title, body, link, read_at").eq("id", body.id).maybeSingle();
  if (!n || n.read_at) return json({ sent: 0 });
  const { data: subs } = await db.from("push_subs").select("endpoint, p256dh, auth").eq("staff_id", n.staff_id);
  const payload = JSON.stringify({ id: n.id, kind: n.kind, title: n.title, body: String(n.body ?? "").slice(0, 300), link: n.link ?? "" });
  let sent = 0, gone = 0;
  await Promise.all((subs ?? []).map(async (s) => {
    try {
      const d = webpush.generateRequestDetails({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, options);
      const res = await fetch(d.endpoint, { method: "POST", headers: d.headers as Record<string, string>, body: d.body as BodyInit });
      if (res.status === 404 || res.status === 410) { gone++; await db.from("push_subs").delete().eq("endpoint", s.endpoint); }
      else if (res.ok) sent++; else console.log("push", res.status, await res.text());
    } catch (e) { console.log("push error", String(e)); }
  }));
  return json({ sent, gone });
});
