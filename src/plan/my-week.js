/* صفحة المعلم: «جدولي هذا الأسبوع» بعرض مميز (مفتاح myweek):
   - ينقل الجدول أعلى الصفحة، ويميّز عمود/صف اليوم والحصة الجارية الآن والتالية، ولون لكل مادة.
   - إن كان الأسبوع المعروض غير الحالي يظهر زر «الأسبوع الحالي». عرض فقط — لا يغيّر أي بيانات. */
(function () {
  const A = window.APP, V = window.VIEWS; if (!A || !V) return;
  const { S, $, $$, esc, AR } = A;
  if (!document.getElementById('mywkcss')) { const st = document.createElement('style'); st.id = 'mywkcss'; st.textContent = `
.tgrid.tg-pro{border:0;background:linear-gradient(180deg,#F4F9FE,#fff 140px);box-shadow:0 14px 34px rgba(8,43,90,.10),0 2px 6px rgba(8,43,90,.06);border-radius:18px}
.tgrid.tg-pro>summary{font-size:17px;color:#082B5A;padding-bottom:6px}
.tg-pro .tg thead th{background:#082B5A;color:#fff;border-color:#0E3A73;font-weight:800}.tg-pro .tg thead th:first-child{border-start-start-radius:12px}.tg-pro .tg thead th:last-child{border-start-end-radius:12px}
.tg-pro .tg tbody th{background:#EEF4FB;color:#082B5A}.tg-pro .tg tr.mw-today th{background:#3AB1DB;color:#fff}.tg-pro .tg tr.mw-today th .faint{color:#EAF7FD}
.tg-pro .tg tr.mw-today td{background:#F2FAFE}.tg-pro .tg tr.mw-past td{opacity:.72}
.tg-pro .tg-c{border-inline-start-width:6px;border-inline-start-color:var(--mw,#3AB1DB);box-shadow:0 1px 0 rgba(8,43,90,.05)}
.tg-pro td.mw-now .tg-c{outline:3px solid #2E8B57;outline-offset:1px;background:#F1FAF4}.tg-pro td.mw-next .tg-c{outline:2px dashed #3AB1DB;outline-offset:1px}
.mw-strip{display:flex;gap:10px;flex-wrap:wrap;margin:6px 0 4px}.mw-pill{display:inline-flex;gap:8px;align-items:center;border-radius:12px;padding:7px 12px;font-weight:700;font-size:13.5px}
.mw-pill.now{background:#E8F6EE;color:#1F6B43;border:1.5px solid #9FD3B4}.mw-pill.next{background:#EAF6FC;color:#005499;border:1.5px solid #A9D9EF}.mw-pill.off{background:#F3F5F8;color:#4D6A8F;border:1.5px solid #DCE3EC}
.mw-pill .mw-dot{width:9px;height:9px;border-radius:50%;background:#2E8B57}
@media (prefers-reduced-motion:no-preference){.mw-pill.now .mw-dot{animation:mwP 1.4s ease-in-out infinite}@keyframes mwP{50%{opacity:.3}}}
`; document.head.appendChild(st); }
  const PAL = ['#3AB1DB', '#2E8B57', '#AE95DA', '#E2A33A', '#005499', '#D4682F', '#5E9BD3', '#C0567A', '#6AA84F', '#8E7CC3'];
  const hue = id => { let h = 0; String(id || '').split('').forEach(c => h = (h * 31 + c.charCodeAt(0)) >>> 0); return PAL[h % PAL.length]; };
  const todayIso = () => new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10);
  function weekHasToday(w) { if (!w || !w.start_date) return -1; const s = A.parseDate(w.start_date), t = A.parseDate(todayIso()), d = Math.round((t - s) / 864e5); return d >= 0 && d < 7 ? d : -1; }
  function enhance(root) {
    const g = $('details.tgrid', root); if (!g || g.dataset.mw) return; g.dataset.mw = '1'; g.classList.add('tg-pro'); g.open = true;
    const w = A.week && A.week(), d = weekHasToday(w), sm = g.querySelector('summary b'); if (sm) sm.textContent = d >= 0 ? '📅 جدولي هذا الأسبوع' : '📅 جدولي — ' + (w && w.word ? 'الأسبوع ' + w.word : 'الأسبوع المعروض');
    // لون ثابت لكل مادة
    $$('.tg-c', g).forEach(b => { const sid = (b.dataset.cell || '').split('|')[1]; b.style.setProperty('--mw', hue(sid)); });
    const rows = $$('.tg tbody tr', g); rows.forEach((tr, i) => { if (d >= 0) { tr.classList.toggle('mw-today', i === d); tr.classList.toggle('mw-past', i < d); } });
    // الآن/التالية من الجدول الزمني النشط
    let strip = '';
    if (d >= 0 && rows[d]) {
      const cells = [...rows[d].querySelectorAll('td')], mineCls = [...new Set($$('.tg-c', rows[d]).map(b => (b.dataset.cell || '').split('|')[0]).filter(Boolean))];
      let cur = -1; try { if (A.curPeriod && mineCls.length) cur = Math.max(...mineCls.map(c => A.curPeriod(c))); } catch (_) { }
      const busy = i => cells[i] && cells[i].querySelector('.tg-c');
      const lbl = i => { const b = busy(i); if (!b) return ''; return b.querySelector('b').textContent + ' — ' + (b.querySelector('span') || {}).textContent; };
      let next = -1; for (let i = Math.max(0, cur + 1); i < cells.length; i++) if (busy(i)) { next = i; break; }
      if (cur >= 0 && busy(cur)) cells[cur].classList.add('mw-now'); if (next >= 0) cells[next].classList.add('mw-next');
      strip = `${cur >= 0 && busy(cur) ? `<span class="mw-pill now"><span class="mw-dot" aria-hidden="true"></span>الآن: ${esc(lbl(cur))}</span>` : `<span class="mw-pill off">لا حصة لك الآن</span>`}${next >= 0 ? `<span class="mw-pill next">التالية (${esc((A.PER || [])[next] || AR(next + 1))}): ${esc(lbl(next))}</span>` : `<span class="mw-pill off">لا حصص متبقية اليوم</span>`}`;
    } else if (S.weeks && S.weeks.length) {
      const cw = S.weeks.find(x => weekHasToday(x) >= 0);
      if (cw && w && cw.id !== w.id) strip = `<button class="btn sm" type="button" id="mwCur">عرض الأسبوع الحالي</button>`;
    }
    if (strip) { g.querySelector('summary').insertAdjacentHTML('afterend', `<div class="mw-strip" role="status">${strip}</div>`); const b = $('#mwCur', g); if (b) b.onclick = async () => { const cw = S.weeks.find(x => weekHasToday(x) >= 0); if (!cw) return; S.weekId = cw.id; A.LS.set('week_' + S.sectionId, cw.id); if (A.loadWeek) await A.loadWeek(); V.my(root); }; }
    // أعلى الصفحة (بعد بطاقة الأسبوع إن وُجدت)
    const hero = $('#myHero', root); if (hero) hero.after(g); else if (root.firstElementChild !== g) root.insertBefore(g, root.firstElementChild);
  }
  const v0 = V.my; if (!v0) return;
  V.my = function (root) {
    const r = v0.apply(this, arguments);
    const go = () => { try { if (S.me && A.tfeat && A.tfeat('myweek') && root && root.isConnected) { enhance(root); setTimeout(() => { const g = $('details.tgrid', root), h = $('#myHero', root); if (g && h && h.nextElementSibling !== g) h.after(g); }, 30); } } catch (e) { console.warn('myweek', e); } };
    if (r && typeof r.then === 'function') r.then(go); else setTimeout(go, 0);
    return r;
  };
})();
