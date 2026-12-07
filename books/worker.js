// يقدّم ملفات الكتب كما هي (بلا تحويل روابط .html، لأن عامل خدمة الكتاب لا يقبل استجابة محوَّلة)
export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    const get = path => { const t = new URL(u); t.pathname = path; return env.ASSETS.fetch(new Request(t, req)); };
    if (u.pathname.endsWith('/')) return get(u.pathname + 'index.html');
    const dir = await env.ASSETS.fetch(new Request(new URL(u.pathname + '/index.html', u), { method: 'HEAD' }));
    if (dir.ok) return Response.redirect(u.origin + u.pathname + '/' + u.search, 301);
    return new Response('غير موجود', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  }
};
