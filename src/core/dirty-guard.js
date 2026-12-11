/* الحفظ الواضح في كل صفحات المنصة: عند تعديل حقل داخل صندوق فيه زر «حفظ» يظهر شريط ثابت «تغييرات لم تُحفظ» بزر «حفظ الآن»
   (يضغط زر الصندوق نفسه) وزر «تجاهل»، ويُطلب التأكيد قبل الانتقال لصفحة أخرى أو إغلاق المتصفح بتغييرات غير محفوظة.
   الحقول التي تحفظ نفسها فوراً لا تتأثر (يظهر لها «✓ تم الحفظ» من save-status.js). استثناء حقل: data-nodirty. */
(function () {
  const A = window.APP; if (!A || A.__dirtyGuard) return; A.__dirtyGuard = true;
  const SAVE = /^\s*(💾|✓|✔)?\s*(حفظ|احفظ|اعتماد وحفظ)(\s|$|\s*[—\-–:(])/;
  const NOT = /(كقالب|كمسودة|نسخة|PDF|Excel|صورة|تنزيل|طباعة)/;
  const BOX = '.pc-box,.ga-card,.sg-grp,.modal,[role=dialog],.ovl,form,.card,section';
  const visible = el => !!(el && (el.offsetWidth || el.offsetHeight || el.getClientRects().length));
  const isSave = b => b && b.tagName === 'BUTTON' && !b.disabled && visible(b) && (b.hasAttribute('data-save') || (SAVE.test((b.textContent || '').trim()) && !NOT.test(b.textContent || '')));
  const saveIn = box => { const L = [...box.querySelectorAll('button')].filter(isSave); return L.find(b => /\b(ok|primary)\b/.test(b.className) && /^\s*(💾)?\s*حفظ\s*$/.test(b.textContent)) || L.find(b => /\b(ok|primary)\b/.test(b.className)) || L[0] || null; };
  const skip = t => !t || !t.closest || !t.closest('#main, .modal, [role=dialog], .ovl') || t.closest('[data-nodirty], .gk, .gk-sheet, .login, #saveSt, #dirtyBar')
    || ['search', 'file', 'button', 'submit'].includes(t.type) || /بحث|search|تصفية/i.test((t.placeholder || '') + ' ' + (t.getAttribute('aria-label') || '') + ' ' + (t.id || ''));
  const dirty = new Map(); // box → زر الحفظ
  let bar = null;
  function find(t) {
    let el = t.parentElement, guard = 0;
    while (el && el !== document.body && guard++ < 25) {
      if (el.matches && el.matches(BOX)) { const b = saveIn(el); if (b) return [el, b]; }
      if (el.id === 'main') break; el = el.parentElement;
    }
    return null;
  }
  const label = box => { const h = box.querySelector('h2,h3,h4,legend,summary b,.ga-card h3'); return h ? (h.textContent || '').trim().slice(0, 50) : ''; };
  function prune() { [...dirty.keys()].forEach(k => { if (!k.isConnected || !dirty.get(k).isConnected) dirty.delete(k); }); }
  function draw() {
    prune();
    if (!dirty.size) { if (bar) bar.classList.add('gone'); return; }
    if (!bar || !document.body.contains(bar)) {
      bar = document.createElement('div'); bar.id = 'dirtyBar'; bar.setAttribute('role', 'status'); bar.setAttribute('aria-live', 'polite'); document.body.appendChild(bar);
      bar.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.dg === 'save') { [...dirty.values()].forEach(x => { if (x.isConnected) x.click(); }); }
        if (b.dataset.dg === 'skip') { dirty.clear(); draw(); }
        if (b.dataset.dg === 'go') { const [k] = dirty.keys(); if (k) { k.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' }); const s = dirty.get(k); if (s) s.focus(); } }
      });
    }
    const names = [...dirty.keys()].map(label).filter(Boolean);
    bar.className = 'dg-bar';
    // الأزرار تُبنى مرة واحدة ولا تُستبدل (استبدالها أثناء الضغط يُضيع الضغطة)، ويتغير النص فقط
    if (!bar.querySelector('.dg-s')) bar.innerHTML = '<span class="dg-dot" aria-hidden="true"></span><span class="dg-t"></span><button type="button" data-dg="save" class="dg-s">💾 حفظ الآن</button><button type="button" data-dg="go" class="dg-g">أين؟</button><button type="button" data-dg="skip" class="dg-g">تجاهل</button>';
    const t = 'تغييرات لم تُحفظ' + (names.length ? ` في «${names[0]}»${names.length > 1 ? ` و${A.AR ? A.AR(names.length - 1) : names.length - 1} غيرها` : ''}` : '');
    const el = bar.querySelector('.dg-t'); if (el.textContent !== t) el.textContent = t;
  }
  const mark = e => { const t = e.target; if (skip(t)) return; const f = find(t); if (!f) return; dirty.set(f[0], f[1]); draw(); };
  document.addEventListener('input', mark, true);
  document.addEventListener('change', mark, true);
  // الضغط على زر حفظ في الصندوق يزيل علامته (ويُظهر save-status «تم الحفظ» أو «تعذّر»)
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('button'); if (!b || b.closest('#dirtyBar')) return;
    if (isSave(b)) { [...dirty.entries()].forEach(([k, v]) => { if (v === b || k.contains(b)) dirty.delete(k); }); setTimeout(draw, 50); }
  }, true);
  // الانتقال لصفحة أخرى بتغييرات غير محفوظة
  document.addEventListener('click', async e => {
    const a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a || e.defaultPrevented) return;
    prune(); if (!dirty.size || a.closest('#main') && a.getAttribute('href') === location.hash) return;
    e.preventDefault(); e.stopPropagation();
    const go = A.confirmBox ? await A.confirmBox('<p>لديك <b>تغييرات لم تُحفظ</b> في هذه الصفحة.</p><p class="small muted">اضغط «حفظ الآن» في الشريط أسفل الصفحة قبل المغادرة، أو غادر دون حفظ.</p>', 'المغادرة دون حفظ', true) : true;
    if (go) { dirty.clear(); draw(); location.hash = a.getAttribute('href'); }
  }, true);
  window.addEventListener('beforeunload', e => { prune(); if (dirty.size) { e.preventDefault(); e.returnValue = ''; } });
  window.addEventListener('hashchange', () => { setTimeout(() => { dirty.clear(); draw(); }, 0); });
  A.dirtyClear = () => { dirty.clear(); draw(); };
  if (!document.getElementById('dgcss')) { const st = document.createElement('style'); st.id = 'dgcss'; st.textContent = `
.dg-bar{position:fixed;left:50%;transform:translateX(-50%);bottom:14px;z-index:9997;display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:center;max-width:min(94vw,640px);padding:8px 10px 8px 14px;border-radius:16px;background:#082B5A;color:#fff;box-shadow:0 12px 30px rgba(8,43,90,.35);font-weight:700;font-size:14px;transition:opacity .25s ease}
.dg-bar.gone{opacity:0;pointer-events:none}.dg-bar .dg-dot{width:10px;height:10px;border-radius:50%;background:#FFB547;flex:none}.dg-bar .dg-t{flex:1 1 180px;min-width:0}
.dg-bar button{font:inherit;border:0;border-radius:12px;padding:8px 14px;min-height:44px;cursor:pointer;font-weight:800}.dg-bar .dg-s{background:#2E8B57;color:#fff}.dg-bar .dg-g{background:rgba(255,255,255,.14);color:#fff}
.dg-bar button:focus-visible{outline:3px solid #3AB1DB;outline-offset:2px}
@media (max-width:760px){.dg-bar{bottom:calc(74px + env(safe-area-inset-bottom,0px))}}
@media (prefers-reduced-motion:reduce){.dg-bar{transition:none}}
`; document.head.appendChild(st); }
})();
