/* صفحة المعلم مرتّبة (مفتاح mylayout — لا تظهر لغير المالك إلا بتفعيله من «تخصيص صفحة المعلم»):
   - شريط تنقّل ثابت أعلى الصفحة بأقسامها الفعلية (جدولي، حصص الأسبوع، المهام، الملاحظات…) يُبنى من الصفحة نفسها،
     ويُظهر القسم الذي تقرؤه الآن، والضغط ينقلك إليه.
   - رأس الصفحة في بطاقة واحدة واضحة، والتنبيهات مجمّعة تحته، ومسافات منتظمة بين الأقسام.
   عرض وترتيب فقط — لا يغيّر أي بيانات ولا يحذف أي جزء من الصفحة. */
(function () {
  const A = window.APP, V = window.VIEWS; if (!A || !V) return;
  const { S, $$, esc } = A;
  const ON = () => !!(A.tfeat && A.tfeat('mylayout'));
  if (!document.getElementById('mylaycss')) { const st = document.createElement('style'); st.id = 'mylaycss'; st.textContent = `
.my-lay>.head{background:linear-gradient(135deg,#082B5A,#0E4D8C);color:#fff;border-radius:18px;padding:16px 18px;box-shadow:0 12px 30px rgba(8,43,90,.18);gap:10px;flex-wrap:wrap}
.my-lay>.head h2,.my-lay>.head .sub{color:#fff}.my-lay>.head .sub{opacity:.85}
.my-lay>.head .btn.ghost{background:rgba(255,255,255,.12);color:#fff;border-color:rgba(255,255,255,.35)}
.my-lay>.head .tabs button{color:#DDEBFA}.my-lay>.head .tabs button.on{background:#fff;color:#082B5A;border-radius:10px}
.my-jump{position:sticky;top:0;z-index:6;display:flex;gap:8px;overflow-x:auto;padding:10px 4px;margin:10px 0 4px;background:rgba(244,248,252,.92);backdrop-filter:blur(6px);border-radius:14px;scrollbar-width:thin}
.my-jump button{flex:0 0 auto;border:1.5px solid #DCE6F2;background:#fff;color:#082B5A;border-radius:999px;padding:7px 14px;font:inherit;font-weight:800;font-size:13.5px;cursor:pointer;min-height:40px}
.my-jump button.on{background:#082B5A;color:#fff;border-color:#082B5A}.my-jump button:focus-visible{outline:3px solid #3AB1DB;outline-offset:2px}
.my-lay>.notice{margin:8px 0}.my-lay [data-myj]{scroll-margin-top:72px}.my-lay>details,.my-lay>.card,.my-lay>section{margin-top:14px}
@media (max-width:600px){.my-lay>.head{padding:12px}.my-jump button{padding:6px 11px;font-size:12.5px}}
`; document.head.appendChild(st); }

  const titleOf = el => { const h = el.querySelector('summary b, summary, h2, h3, .tq-t, b'); return ((h && h.textContent) || '').replace(/\s+/g, ' ').trim().slice(0, 32); };
  const KNOWN = [['details.tgrid', '📅 جدولي'], ['#days', '📝 حصصي وتحضيرها'], ['#myHero', '🏠 أسبوعي'], ['#notesCard', '🗒 ملاحظاتي'], ['#xpCard', '⭐ إنجازي']];
  let io = null;
  function apply(root) {
    if (!ON() || !root || !root.isConnected) return;
    root.classList.add('my-lay');
    const items = []; const seen = new Set();
    KNOWN.forEach(([sel, l]) => { const el = root.querySelector(sel); if (el && el.parentElement === root && !seen.has(el)) { seen.add(el); items.push([el, l]); } });
    [...root.children].forEach(el => { if (seen.has(el) || el.classList.contains('head') || el.classList.contains('notice') || el.classList.contains('sticky-foot') || el.classList.contains('my-jump') || el.id === 'prBar') return;
      if (!(el.matches('.card, details, section') && el.offsetHeight > 60)) return; const t = titleOf(el); if (!t) return; seen.add(el); items.push([el, t]); });
    items.sort((a, b) => (a[0].compareDocumentPosition(b[0]) & Node.DOCUMENT_POSITION_FOLLOWING) ? -1 : 1);
    let bar = root.querySelector(':scope > .my-jump');
    if (items.length < 2) { if (bar) bar.remove(); return; }
    if (!bar) { bar = document.createElement('nav'); bar.className = 'my-jump'; bar.setAttribute('aria-label', 'أقسام صفحتي'); const head = root.querySelector(':scope > .head'); (head ? head : root.firstElementChild).insertAdjacentElement(head ? 'afterend' : 'beforebegin', bar); }
    const sig = items.map(x => x[1]).join('|'); if (bar.dataset.sig === sig) return; bar.dataset.sig = sig;
    items.forEach(([el], i) => el.setAttribute('data-myj', i));
    bar.innerHTML = items.map(([, l], i) => `<button type="button" data-mj="${i}">${esc(l)}</button>`).join('');
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    $$('[data-mj]', bar).forEach(b => b.onclick = () => { const el = root.querySelector(`[data-myj="${b.dataset.mj}"]`); if (!el) return; if (el.tagName === 'DETAILS') el.open = true; el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); });
    if (io) io.disconnect();
    if ('IntersectionObserver' in window) { io = new IntersectionObserver(es => { es.forEach(e => { if (e.isIntersecting) { $$('[data-mj]', bar).forEach(b => b.classList.toggle('on', b.dataset.mj === e.target.getAttribute('data-myj'))); } }); }, { rootMargin: '-30% 0px -60% 0px' }); items.forEach(([el]) => io.observe(el)); }
  }
  const my0 = V.my;
  if (my0) V.my = function (root) {
    const r = my0.apply(this, arguments);
    if (ON()) { [60, 400, 1200, 2500].forEach(t => setTimeout(() => { try { apply(root); } catch (_) { } }, t)); }
    return r;
  };
})();
