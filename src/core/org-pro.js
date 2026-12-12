/* منصة دينا / مدارسيرا — التنظيم الاحترافي ٢ (2026-12-11)
   - الرئيسية: «وصول سريع» (المثبّت بالنجمة + الأكثر استخداماً)، تبديل العرض «بطاقات / مختصر»، وطيّ الأقسام — لكل مستخدم على جهازه.
   - الترويسة في الجوال: شريحة سياق واحدة (القسم · الأسبوع) تفتح قوائم القسم والمرحلة والفصل والأسبوع بدل ثلاث قوائم تأخذ ثلث الشاشة.
   - لا تحذف أي صفحة ولا تغيّر رابطاً أو صلاحية: تغلّف V.home بعد رسمها فقط. */
(function () {
  const A = window.APP, V = window.VIEWS;
  if (!A || !V || !V.home) return;
  const { S, $, $$, esc, AR } = A;
  const uid = () => ((S.realMe || S.me || {}).id || '');
  const get = (k, d) => { try { const v = localStorage.getItem(k + '_' + uid()); return v == null ? d : JSON.parse(v); } catch (_) { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k + '_' + uid(), JSON.stringify(v)); } catch (_) { } };
  const STAR = on => `<svg viewBox="0 0 24 24" fill="${on ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>`;
  const CHEV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';

  const css = document.createElement('style'); css.id = 'orgpro-css';
  css.textContent = `
  .hm-cw{position:relative;display:flex;min-width:0}.hm-cw>.hm-card{flex:1;min-width:0}
  .hm-pin{position:absolute;top:8px;inset-inline-end:8px;z-index:2;width:30px;height:30px;border-radius:10px;border:0;background:transparent;color:#9aa9bc;display:grid;place-items:center;cursor:pointer;opacity:0;transition:opacity .18s,background .18s,color .18s}
  .hm-pin svg{width:17px;height:17px}
  .hm-cw:hover .hm-pin,.hm-pin:focus-visible,.hm-pin[aria-pressed=true]{opacity:1}
  .hm-pin:hover{background:var(--pale,#eef5fb);color:#C98A12}.hm-pin[aria-pressed=true]{color:#E0A100}
  .hm-pin:focus-visible{outline:3px solid var(--sky,#3AB1DB);outline-offset:1px}
  @media (hover:none){.hm-pin{opacity:.85}}
  .hm-cw .hm-go{top:auto;bottom:12px}
  .hm-tools{flex-wrap:wrap}
  .hm-view{display:inline-flex;margin-inline-start:auto;border:1px solid var(--border,#e3eaf3);border-radius:12px;padding:3px;background:var(--card,#fff)}
  .hm-view button{all:unset;cursor:pointer;font-weight:800;font-size:13px;padding:7px 12px;border-radius:9px;color:var(--muted,#5b6b82)}
  .hm-view button[aria-pressed=true]{background:var(--navy,#082B5A);color:#fff}
  .hm-view button:focus-visible{outline:3px solid var(--sky,#3AB1DB)}
  .hm-quick{margin:4px 0 18px}.hm-quick h2{font-size:15px;margin:0 0 8px;color:var(--muted,#5b6b82);display:flex;align-items:center;gap:6px}
  .hm-quick h2 svg{width:16px;height:16px;color:#E0A100}
  .hm-quick .hm-fav-in{display:flex;flex-wrap:wrap;gap:8px}
  .hm-quick .hm-chip.pinned{border-color:#F2C66D}
  .hm-quick .hm-hint{font-size:13px;color:var(--muted,#5b6b82)}
  .hm-grp>h2{cursor:pointer;user-select:none}
  .hm-fold{all:unset;cursor:pointer;margin-inline-start:auto;width:30px;height:30px;border-radius:10px;display:grid;place-items:center;color:var(--muted,#5b6b82)}
  .hm-fold:hover{background:var(--pale,#eef5fb)}.hm-fold:focus-visible{outline:3px solid var(--sky,#3AB1DB)}
  .hm-fold svg{width:18px;height:18px;transition:transform .25s cubic-bezier(.2,.8,.2,1)}
  .hm-grp.folded .hm-fold svg{transform:rotate(90deg)}[dir=rtl] .hm-grp.folded .hm-fold svg{transform:rotate(-90deg)}
  .hm-grp.folded>.hm-grid{display:none}
  #hmG.hm-compact .hm-grid{grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px}
  #hmG.hm-compact .hm-card{flex-direction:row;align-items:center;gap:10px;padding:10px 40px 10px 12px;border-top-width:0;border-inline-start:3px solid var(--ga,#3AB1DB)}
  [dir=rtl] #hmG.hm-compact .hm-card{padding:10px 12px 10px 40px}
  #hmG.hm-compact .hm-card b{font-size:14px}
  #hmG.hm-compact .hm-d,#hmG.hm-compact .hm-go{display:none}
  #hmG.hm-compact .hm-ic{width:34px;height:34px;flex:none}
  #hmG.hm-compact .hm-pin{top:50%;transform:translateY(-50%)}
  #hmG.hm-compact .hm-grp{margin-bottom:14px}
  @media (max-width:600px){.hm-view{margin-inline-start:0}#hmG.hm-compact .hm-grid{grid-template-columns:1fr 1fr}#hmG.hm-compact .hm-card{flex-direction:column;text-align:center;padding:12px 8px}}
  @media (prefers-reduced-motion:reduce){.hm-fold svg,.hm-pin{transition:none}}
  body.no-motion .hm-fold svg,body.no-motion .hm-pin{transition:none}
  /* الترويسة في الجوال */
  /* أسماء أقسام القائمة كاملة (كانت تُقصّ بنقاط) */
  .nav .ng-h .ng-l{white-space:normal;overflow:visible;text-overflow:clip;line-height:1.35}
  .ctx-chip{display:none}
  @media (max-width:1180px){
    header.top .top-in>.pick{display:none}
    body.ctx-open header.top .top-in>.pick{display:flex;flex:1 1 100%}
    .ctx-chip{display:inline-flex;align-items:center;gap:6px;order:5;flex:1 1 100%;justify-content:space-between;min-height:40px;padding:8px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#fff;font:inherit;font-weight:800;font-size:13px;cursor:pointer;text-align:start}
    .ctx-chip span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .ctx-chip svg{width:18px;height:18px;flex:none;transition:transform .2s}
    body.ctx-open .ctx-chip svg{transform:rotate(180deg)}
    .ctx-chip:focus-visible{outline:3px solid #3AB1DB;outline-offset:2px}
  }
  .st-tabgrp{display:flex;align-items:flex-start;gap:10px;margin-top:10px}.st-tabgrp .st-tl{flex:none;min-width:118px;padding-top:9px;font-size:12px;font-weight:800;color:var(--muted,#5b6b82)}
  .st-tabgrp .st-steps{flex:1;min-width:0}.st-tools button{padding:7px 12px;font-size:13px}
  @media (max-width:700px){.st-tabgrp{flex-direction:column;gap:4px}.st-tabgrp .st-tl{padding-top:0}}
  @media (min-width:901px){.login .art>.small{padding-inline-start:120px}}`;
  document.head.appendChild(css);

  // ---------- الرئيسية ----------
  const prevHome = V.home;
  V.home = function (root) {
    const r = prevHome.apply(this, arguments);
    try { enhance(root); } catch (e) { console.warn('org-pro home', e); }
    return r;
  };

  function enhance(root) {
    const G = $('#hmG', root); if (!G || G.dataset.org) return; G.dataset.org = 1;
    const cards = $$('.hm-card', G); if (!cards.length) return;
    const names = {}; cards.forEach(a => { const k = a.dataset.k; if (k && !names[k]) names[k] = (a.querySelector('b') || {}).textContent || k; });
    let pins = get('hm_pins', []).filter(k => names[k]);
    // النجمة لكل بطاقة (زر بجوار الرابط لا داخله)
    cards.forEach(a => {
      const k = a.dataset.k; if (!k) return;
      const w = document.createElement('div'); w.className = 'hm-cw'; a.before(w); w.appendChild(a);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'hm-pin'; b.dataset.pin = k;
      w.appendChild(b); paintPin(b, pins.includes(k));
    });
    function paintPin(b, on) { b.setAttribute('aria-pressed', on ? 'true' : 'false'); const n = names[b.dataset.pin]; b.setAttribute('aria-label', (on ? 'إلغاء تثبيت ' : 'تثبيت ') + n + ' في الوصول السريع'); b.title = on ? 'إلغاء التثبيت' : 'تثبيت في الوصول السريع'; b.innerHTML = STAR(on); }
    G.addEventListener('click', e => {
      const b = e.target.closest('.hm-pin'); if (!b) return; e.preventDefault(); e.stopPropagation();
      const k = b.dataset.pin; pins = pins.includes(k) ? pins.filter(x => x !== k) : [...pins, k].slice(-12); put('hm_pins', pins);
      $$(`.hm-pin[data-pin="${k}"]`, G).forEach(x => paintPin(x, pins.includes(k))); quick();
    });

    // الوصول السريع: المثبّت ثم الأكثر استخداماً
    const old = $('.hm-fav', root); if (old) old.remove();
    const q = document.createElement('section'); q.className = 'hm-quick'; q.setAttribute('aria-label', 'وصول سريع');
    G.before(q);
    const ico = k => (A.HOME_ICO ? A.HOME_ICO(k) : '');
    function quick() {
      const f = A.navFreq ? A.navFreq() : {};
      const freq = Object.keys(f).filter(k => names[k] && !pins.includes(k) && f[k] >= 2).sort((a, b) => f[b] - f[a]).slice(0, Math.max(0, 8 - pins.length));
      const list = [...pins.map(k => [k, 1]), ...freq.map(k => [k, 0])];
      const many = Object.keys(names).length > 8;
      if (!list.length && !many) { q.hidden = true; return; }
      q.hidden = false;
      q.innerHTML = `<h2>${STAR(true)}وصول سريع</h2>${list.length ? `<div class="hm-fav-in">${list.map(([k, p]) => `<a href="#/${k}" class="hm-chip${p ? ' pinned' : ''}"><span class="hm-ci">${ico(k)}</span>${esc(names[k])}</a>`).join('')}</div>` : '<p class="hm-hint">اضغط النجمة على أي بطاقة لتثبيتها هنا، وتظهر بجوارها الصفحات التي تفتحها كثيراً.</p>'}`;
      $$('a[href^="#/"]', q).forEach(a => { const k = a.getAttribute('href').slice(2), act = A.HOME_ACT && A.HOME_ACT[k]; if (act) a.onclick = e => { e.preventDefault(); act[2](); }; });
    }
    quick();

    // العرض: بطاقات / مختصر (المختصر افتراضي عند كثرة البنود)
    const tools = $('.hm-tools', root);
    let view = get('hm_view', cards.length > 24 ? 'compact' : 'cards');
    if (tools) {
      const vw = document.createElement('div'); vw.className = 'hm-view'; vw.setAttribute('role', 'group'); vw.setAttribute('aria-label', 'طريقة العرض');
      vw.innerHTML = '<button type="button" data-v="cards">بطاقات</button><button type="button" data-v="compact">مختصر</button>';
      tools.appendChild(vw);
      const paint = () => { G.classList.toggle('hm-compact', view === 'compact'); $$('button', vw).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === view ? 'true' : 'false')); };
      vw.onclick = e => { const b = e.target.closest('button'); if (!b) return; view = b.dataset.v; put('hm_view', view); paint(); };
      paint();
    }

    // طيّ الأقسام
    let fold = new Set(get('hm_fold', []));
    $$('.hm-grp', G).forEach((sec, i) => {
      const h = sec.querySelector(':scope > h2'); if (!h) return;
      const key = (h.childNodes[1] && h.childNodes[1].nodeType === 3 ? h.childNodes[1].nodeValue : h.textContent).trim();
      sec.dataset.fk = key; const grid = sec.querySelector(':scope > .hm-grid'); const id = 'hmg-' + i; if (grid) grid.id = id;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'hm-fold'; b.setAttribute('aria-controls', id); b.innerHTML = CHEV;
      h.appendChild(b);
      const set = f => { sec.classList.toggle('folded', f); b.setAttribute('aria-expanded', f ? 'false' : 'true'); b.setAttribute('aria-label', (f ? 'إظهار ' : 'طيّ ') + key); };
      set(fold.has(key));
      h.onclick = e => { if (e.target.closest('a')) return; const f = !sec.classList.contains('folded'); f ? fold.add(key) : fold.delete(key); put('hm_fold', [...fold]); set(f); };
    });

    // البحث يراعي الغلاف ويفتح الأقسام المطوية أثناء البحث
    const qi = $('#hmQ', root), n = $('#hmN', root);
    if (qi) qi.oninput = () => {
      const t = A.normKey(qi.value || ''); let c = 0;
      $$('.hm-cw', G).forEach(w => { const a = w.querySelector('.hm-card'); const ok = !t || A.normKey(a.dataset.s || '').includes(t); w.hidden = !ok; if (ok) c++; });
      $$('.hm-grp', G).forEach(s => { s.hidden = !$$('.hm-cw:not([hidden])', s).length; s.classList.toggle('searching', !!t); if (t) s.classList.remove('folded'); else s.classList.toggle('folded', fold.has(s.dataset.fk)); });
      if (n) n.textContent = t ? `${AR(c)} نتيجة` : '';
    };
  }

  // ---------- شريحة السياق في الجوال ----------
  function ctxChip() {
    const tin = document.querySelector('header.top .top-in'); if (!tin || tin.querySelector('.ctx-chip')) return;
    const picks = [...tin.querySelectorAll(':scope > .pick')]; if (!picks.length) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'ctx-chip'; b.setAttribute('aria-expanded', 'false');
    const label = () => picks.map(p => { const s = p.querySelector('select'); return s && s.selectedOptions[0] ? s.selectedOptions[0].textContent.replace(/\s*·.*$/, '').trim() : ''; }).filter(Boolean).join(' · ');
    b.innerHTML = `<span>${esc(label())}</span>${CHEV}`;
    b.setAttribute('aria-label', 'تغيير القسم والأسبوع: ' + label());
    b.onclick = () => { const o = !document.body.classList.contains('ctx-open'); document.body.classList.toggle('ctx-open', o); b.setAttribute('aria-expanded', o ? 'true' : 'false'); };
    picks[0].before(b);
  }
  const after0 = window.APP_AFTER_SHELL;
  window.APP_AFTER_SHELL = () => { if (after0) after0(); document.body.classList.remove('ctx-open'); try { ctxChip(); } catch (_) { } };
  if (document.querySelector('header.top')) ctxChip();
})();
