/* منصة دينا — محرك كروكي اللجان ثلاثي الأبعاد (مشترك: المنصة + lijan.html)
   window.DinaLijan:
   - map(rooms, opts)  → SVG متساوي القياس للمباني والأدوار واللجان (الباب على واجهة الممر يميناً أو يساراً)
   - room(room, opts)  → SVG متساوي القياس للجنة من الداخل بهيئة الفصل الحقيقي (جدران بيضاء، بلاط بيج، سبورة منزلقة وشاشة، نوافذ بزجاج مصنفر، باب أزرق، مكتب المعلم، طاولات وكراسي)، المقاعد مرقّمة وملوّنة بالصف الدراسي
   - seats(room)       → مواقع المقاعد بترتيب الترقيم [{r,c,x,y}]
   - top(rooms, opts)  → مخطط علوي ثنائي الأبعاد للدور (للتحرير بالسحب)
   تعريف الغرفة: {name, w, d, x, y, f (الدور), b (المبنى), door 'r'|'l' (اللجنة يمين الداخل أو يساره),
     board 'near'|'far' (السبورة بجانب الباب أو مقابلها), rows, cols, from 'door'|'far', snake, color,
     nm 'row'|'col' (الترقيم بالصفوف أو بالأعمدة), cd 'board'|'back' (اتجاه العمود)، rp (خطة الخطوط)، off [مقاعد معطّلة بصيغة 'صف-عمود' مثل '2-1']}
   كل النصوص تُهرَّب؛ لا يعتمد على المنصة. */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const C30 = Math.cos(Math.PI / 6), FONT = "GE SS Two, Tajawal, Arial, sans-serif";
  const PAL = ['#005499', '#3AB1DB', '#2E8B57', '#C9A44C', '#7E62C2', '#E0675A', '#0E7C86', '#5B6B7D'];
  const DEF = { w: 4, d: 3, x: 0, y: 0, f: 0, b: 0, door: 'r', board: 'near', rows: 5, cols: 4, from: 'door', snake: false };
  const norm = r => { const o = Object.assign({}, DEF); Object.entries(r || {}).forEach(([k, v]) => { if (v != null && v !== '') o[k] = v; }); ['w', 'd', 'x', 'y', 'f', 'b', 'rows', 'cols'].forEach(k => o[k] = +o[k] || (k === 'w' || k === 'd' || k === 'rows' || k === 'cols' ? DEF[k] : 0)); return o; };

  function shade(hex, k) { // k>0 أفتح، k<0 أغمق
    const n = parseInt(String(hex || '#005499').slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const f = v => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))));
    return '#' + [f(r), f(g), f(b)].map(v => v.toString(16).padStart(2, '0')).join('');
  }
  function proj(s, ox, oy) { return (x, y, z) => [ox + (x - y) * C30 * s, oy + (x + y) * 0.5 * s - z * s]; }
  const pts = a => a.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
  function box(P, x, y, z, w, d, h, col, o) {
    o = o || {}; const T = [P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)];
    const L = [P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)];
    const R = [P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x + w, y, z + h)];
    const st = o.stroke || shade(col, -0.45), sw = o.sw || 1;
    return `<polygon points="${pts(L)}" fill="${o.left || shade(col, -0.12)}" stroke="${st}" stroke-width="${sw}" stroke-linejoin="round"/>` +
      `<polygon points="${pts(R)}" fill="${o.right || shade(col, -0.3)}" stroke="${st}" stroke-width="${sw}" stroke-linejoin="round"/>` +
      `<polygon points="${pts(T)}" fill="${o.top || shade(col, 0.35)}" stroke="${st}" stroke-width="${sw}" stroke-linejoin="round"/>`;
  }
  function bounds(list) { let a = [Infinity, Infinity, -Infinity, -Infinity]; list.forEach(p => { a[0] = Math.min(a[0], p[0]); a[1] = Math.min(a[1], p[1]); a[2] = Math.max(a[2], p[0]); a[3] = Math.max(a[3], p[1]); }); return a; }

  // ============ المقاعد ============
  // الصفوف (rows) تُعدّ من السبورة، والأعمدة (cols) عبر عرض الغرفة؛ الترقيم يبدأ من الصف الأقرب للسبورة
  function geom(r) {
    r = norm(r); const R = Math.max(1, +r.rows || 1), Cn = Math.max(1, +r.cols || 1);
    const L = 1.8 + R * 1.45 + 0.7, D = Cn * 1.35 + 0.9; // الطول (باتجاه السبورة) والعمق (من الجدار البعيد إلى الممر)
    // الباب على جدار الممر (y=D). «r» = اللجنة على يمين الداخل ← الباب عند الطرف الأيسر (x صغير)
    const doorX = r.door === 'l' ? L - 1.5 : 0.3;
    const boardAtStart = (r.board === 'far') ? (r.door === 'l') : (r.door !== 'l'); // السبورة عند x=0 أو x=L
    return { r, R, Cn, L, D, doorX, boardAtStart };
  }
  // ترتيب المقاعد = ترتيب الترقيم. nm 'row' (افتراضي): صفاً صفاً؛ nm 'col': عموداً عموداً.
  // صفوف: from = من أي طرف يبدأ كل صف؛ snake = تعرّج؛ rp[i].dir = اتجاه خاص door|far.
  // أعمدة: from = أي عمود يُرقَّم أولاً (الأقرب للباب/الأبعد)؛ cd = اتجاه العمود board|back؛ snake = تعرّج؛ rp[l].dir = board|back.
  function seats(room) {
    const g = geom(room), out = [], r = g.r, at = (i, j) => { const xr = 1.8 + i * 1.45 + 0.25; return { r: i, c: j, x: g.boardAtStart ? xr : g.L - xr - 0.9, y: 0.45 + j * 1.35 }; };
    if (r.nm === 'col') {
      const colsOrd = Array.from({ length: g.Cn }, (_, j) => j); if (r.from !== 'far') colsOrd.reverse(); // أول عمود = الأقرب للممر/الباب
      colsOrd.forEach((j, l) => {
        const rp = (r.rp || [])[l] || {}; let rev = rp.dir === 'back' ? true : rp.dir === 'board' ? false : r.cd === 'back';
        if (r.snake && l % 2 && !rp.dir) rev = !rev;
        const rowsOrd = Array.from({ length: g.R }, (_, i) => i); if (rev) rowsOrd.reverse();
        rowsOrd.forEach(i => out.push(at(i, j)));
      });
      return out;
    }
    for (let i = 0; i < g.R; i++) {
      let cols = Array.from({ length: g.Cn }, (_, j) => j);
      const rp = (g.r.rp || [])[i] || {}, nearDoor = rp.dir === 'door' ? true : rp.dir === 'far' ? false : g.r.from !== 'far'; if (nearDoor) cols.reverse(); // الأقرب للممر أولاً (ما لم يحدَّد اتجاه خاص للصف)
      if (g.r.snake && i % 2 && !rp.dir) cols.reverse();
      cols.forEach(j => out.push(at(i, j)));
    }
    return out;
  }

  // ============ الغرفة من الداخل ============
  function room(rm, o) {
    o = o || {}; const g = geom(rm), r = g.r, acc = r.color || '#005499', s = o.scale || 34, fine = s >= 20;
    const P0 = proj(s, 0, 0), raw = [[0, 0, 0], [g.L, 0, 0], [g.L, g.D, 0], [0, g.D, 0], [0, 0, 2.6], [g.L, 0, 2.6], [0, g.D, 2.6], [g.doorX + 0.6, g.D + 3.2, 0], [g.doorX - 1.6, g.D + 3.2, 0], [g.doorX + 2.6, g.D + 3.2, 0], [g.doorX, g.D + 1.2, 2.1]].map(p => P0(...p)), bb = bounds(raw);
    const pad = 26, W = Math.ceil(bb[2] - bb[0] + pad * 2), H0 = Math.ceil(bb[3] - bb[1] + pad * 2 + 34), P = proj(s, pad - bb[0], pad - bb[1] + 4);
    // مفتاح الألوان (اختياري): o.legend = [{c لون, t اسم, n العدد, m الإجمالي}] و o.colors[k] = لون مقعد
    const LG = Array.isArray(o.legend) ? o.legend.filter(z => z && z.t != null && z.c) : [], COLS = Array.isArray(o.colors) ? o.colors : null;
    const lgTxt = z => String(z.t) + ': ' + AR(z.n) + (z.m != null && +z.m !== +z.n ? ' (الإجمالي ' + AR(z.m) + ')' : '');
    const lgW = LG.length ? Math.max(...LG.map(z => lgTxt(z).length)) * 7.2 + 34 : 0, lgPer = LG.length ? Math.max(1, Math.floor((W - 12) / lgW)) : 1, lgRows = LG.length ? Math.ceil(LG.length / lgPer) : 0, lgFs = LG.length ? Math.min(12.5, 12.5 * (W - 12) / Math.max(lgW, 1)) : 12.5, H = H0 + (lgRows ? lgRows * 22 + 6 : 0);
    const SEATS = seats(r), OFF = new Set((o.off || r.off || []).map(String)), labels = o.labels || [], hl = o.highlight == null ? -1 : +o.highlight, used = o.count == null ? SEATS.length : +o.count, id = o.id || '';
    const WALL = '#F3F1EB', WALL2 = '#E4E1D9', BASE = '#CFC9BB', quad = (a, f, st, sw) => `<polygon points="${pts(a)}" fill="${f}" stroke="${st || 'none'}" stroke-width="${sw || 1}" stroke-linejoin="round"/>`;
    const bar = (x, y, z, w, d, h, col) => box(P, x, y, z, w, d, h, col, { sw: 0.5, stroke: shade(col, -0.5) });
    const g2 = [];
    g2.push(`<defs><linearGradient id="lj-fl${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F1ECE1"/><stop offset="1" stop-color="#E0D9C9"/></linearGradient></defs>`);
    // الأرضية: بلاط بيج كبير
    g2.push(quad([P(0, 0, 0), P(g.L, 0, 0), P(g.L, g.D, 0), P(0, g.D, 0)], `url(#lj-fl${id})`, '#B9B2A2', 1.2));
    for (let x = 1; x < g.L; x += 1) g2.push(`<line x1="${P(x, 0, 0)[0].toFixed(1)}" y1="${P(x, 0, 0)[1].toFixed(1)}" x2="${P(x, g.D, 0)[0].toFixed(1)}" y2="${P(x, g.D, 0)[1].toFixed(1)}" stroke="#D3CBBA" stroke-width=".6"/>`);
    for (let y = 1; y < g.D; y += 1) g2.push(`<line x1="${P(0, y, 0)[0].toFixed(1)}" y1="${P(0, y, 0)[1].toFixed(1)}" x2="${P(g.L, y, 0)[0].toFixed(1)}" y2="${P(g.L, y, 0)[1].toFixed(1)}" stroke="#D3CBBA" stroke-width=".6"/>`);
    // الجداران البعيدان: طلاء أبيض مائل للدفء + وزرة + شريط بلون اللجنة
    const wallB = [P(0, 0, 0), P(g.L, 0, 0), P(g.L, 0, 2.6), P(0, 0, 2.6)], wallL = [P(0, 0, 0), P(0, g.D, 0), P(0, g.D, 2.6), P(0, 0, 2.6)];
    g2.push(quad(wallB, WALL, '#C3C8D0'), quad(wallL, WALL2, '#C3C8D0'));
    g2.push(quad([P(0, 0, 0), P(g.L, 0, 0), P(g.L, 0, 0.14), P(0, 0, 0.14)], BASE), quad([P(0, 0, 0), P(0, g.D, 0), P(0, g.D, 0.14), P(0, 0, 0.14)], shade(BASE, -0.08)));
    g2.push(quad([P(0, 0, 2.42), P(g.L, 0, 2.42), P(g.L, 0, 2.6), P(0, 0, 2.6)], acc), quad([P(0, 0, 2.42), P(0, g.D, 2.42), P(0, g.D, 2.6), P(0, 0, 2.6)], shade(acc, -0.12)));
    // نوافذ بإطار داكن: زجاج علوي شفاف وسفلي مصنفر
    for (let x = 1.4; x + 2.2 < g.L - 0.4; x += 3.2) {
      g2.push(quad([P(x, 0, 0.95), P(x + 2.2, 0, 0.95), P(x + 2.2, 0, 2.25), P(x, 0, 2.25)], '#2B2F36'));
      g2.push(quad([P(x + 0.08, 0, 1.6), P(x + 2.12, 0, 1.6), P(x + 2.12, 0, 2.17), P(x + 0.08, 0, 2.17)], '#CFE6F5'), quad([P(x + 0.08, 0, 1.03), P(x + 2.12, 0, 1.03), P(x + 2.12, 0, 1.57), P(x + 0.08, 0, 1.57)], '#F5F7FA'));
      g2.push(quad([P(x + 1.07, 0, 1.03), P(x + 1.13, 0, 1.03), P(x + 1.13, 0, 2.17), P(x + 1.07, 0, 2.17)], '#2B2F36'));
    }
    // السبورة المنزلقة البيضاء مع الشاشة التفاعلية في الوسط
    if (g.boardAtStart) {
      const y0 = g.D * 0.1, y1 = g.D * 0.9, yy = k => y0 + (y1 - y0) * k, z0 = 0.85, z1 = 2.15, face = (a, b, f, st) => quad([P(0, yy(a), z0), P(0, yy(b), z0), P(0, yy(b), z1), P(0, yy(a), z1)], f, st, 0.8);
      g2.push(quad([P(0, y0 - 0.06, z0 - 0.06), P(0, y1 + 0.06, z0 - 0.06), P(0, y1 + 0.06, z1 + 0.06), P(0, y0 - 0.06, z1 + 0.06)], '#FFFFFF', '#BFC5CE', 1));
      g2.push(face(0.02, 0.34, '#FCFCFE', '#D5DAE1'), face(0.66, 0.98, '#FCFCFE', '#D5DAE1'), face(0.355, 0.645, '#1F252B', '#0E1216'));
      g2.push(quad([P(0, yy(0.02), z0 - 0.03), P(0, yy(0.98), z0 - 0.03), P(0, yy(0.98), z0 + 0.02), P(0, yy(0.02), z0 + 0.02)], '#C9CED6'));
      const c = P(0, yy(0.5), 1.5); g2.push(`<text x="${c[0].toFixed(1)}" y="${c[1].toFixed(1)}" fill="#E6EEF5" font-size="${(s * 0.34).toFixed(1)}" font-family="${FONT}" font-weight="700" text-anchor="middle" dominant-baseline="middle">السبورة</text>`);
    } else { const a = P(g.L, g.D * 0.1, 0.02), b = P(g.L, g.D * 0.9, 0.02), c = P(g.L, g.D / 2, 0); g2.push(`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#5A6470" stroke-width="7" stroke-linecap="round"/><text x="${c[0] + 8}" y="${c[1] + 16}" fill="#3A444F" font-size="${s * 0.34}" font-family="${FONT}" font-weight="700">السبورة</text>`); }
    // عناصر مرتّبة من الأبعد للأقرب: مكتب المعلم وكرسيه وسلة المهملات والمقاعد
    const items = [], TXY = 0.35, bs = g.boardAtStart;
    { const dx = bs ? 0.3 : g.L - 1.1, cx = bs ? 1.15 : g.L - 1.6;
      items.push({ k: dx + 0.4 + TXY + 0.65, f: () => bar(dx, TXY + 0.05, 0, 0.06, 0.06, 0.7, '#4A3426') + bar(dx + 0.74, TXY + 0.05, 0, 0.06, 0.06, 0.7, '#4A3426') + bar(dx + 0.74, TXY + 1.19, 0, 0.06, 0.06, 0.7, '#4A3426') + bar(dx, TXY + 1.19, 0, 0.06, 0.06, 0.7, '#4A3426') + box(P, dx, TXY, 0.7, 0.8, 1.3, 0.08, '#6A4A36', { top: '#7B5841', sw: 0.8 }) });
      items.push({ k: cx + 0.22 + TXY + 0.8, f: () => bar(cx + 0.1, TXY + 0.5, 0, 0.06, 0.4, 0.3, '#9AA0A8') + box(P, cx, TXY + 0.35, 0.3, 0.45, 0.7, 0.08, '#2A2E34', { sw: 0.6 }) + box(P, bs ? cx + 0.39 : cx, TXY + 0.35, 0.38, 0.06, 0.7, 0.55, '#2A2E34', { sw: 0.6 }) });
      items.push({ k: (bs ? 0.35 : g.L - 0.75) + 0.2 + g.D - 1.2, f: () => box(P, bs ? 0.35 : g.L - 0.75, g.D - 1.2, 0, 0.4, 0.4, 0.5, '#4DB27A', { sw: 0.6 }) }); }
    SEATS.forEach((p, k) => {
      items.push({ k: p.x + p.y + 0.5, f: () => {
        const on = k === hl, dead = OFF.has(p.r + '-' + p.c), empty = dead || (o.occ ? !o.occ[k] : k >= used), top = on ? '#E2B73F' : dead ? '#EBCFCB' : empty ? '#C3CFDD' : (COLS && COLS[k]) || '#4F86B8';
        const dxn = 0.62, ddy = 0.92, dxp = bs ? p.x : p.x + 0.38, cxp = bs ? p.x + 0.66 : p.x, py = p.y;
        let h = `<g class="lj-seat${on ? ' lj-on' : ''}" data-k="${k}">`;
        const chair = () => { let c = ''; if (fine) c += bar(cxp, py + 0.2, 0, 0.34, 0.05, 0.28, '#A3A9B1') + bar(cxp, py + 0.67, 0, 0.34, 0.05, 0.28, '#A3A9B1'); return c + box(P, cxp, py + 0.17, 0.28, 0.34, 0.58, 0.06, '#5B636D', { sw: 0.6 }) + box(P, bs ? cxp + 0.28 : cxp, py + 0.17, 0.34, 0.06, 0.58, 0.46, '#4A525C', { sw: 0.6 }); };
        const desk = () => { let c = ''; if (fine) c += bar(dxp + 0.04, py + 0.03, 0, 0.54, 0.05, 0.56, '#B7BCC4') + bar(dxp + 0.04, py + 0.84, 0, 0.54, 0.05, 0.56, '#B7BCC4') + box(P, dxp + 0.05, py + 0.1, 0.34, 0.52, 0.72, 0.14, '#8E98A6', { sw: 0.5, left: '#7F8997', right: '#6E7885', top: '#9AA4B1' }); return c + box(P, dxp, py, 0.56, dxn, ddy, 0.08, top, { top, left: shade(top, -0.2), right: shade(top, -0.34), sw: on ? 1.8 : 0.9 }); };
        h += bs ? desk() + chair() : chair() + desk();
        const t = P(dxp + dxn / 2, py + ddy / 2, 0.64), lab = dead ? '✕' : labels[k] != null ? labels[k] : (empty ? '' : AR(k + 1));
        if (lab !== '') h += `<text x="${t[0].toFixed(1)}" y="${(t[1] + 1).toFixed(1)}" font-size="${(s * (String(lab).length > 3 ? 0.27 : 0.34)).toFixed(1)}" font-weight="800" fill="${on ? '#3B2A00' : dead ? '#9A3B30' : '#fff'}" text-anchor="middle" dominant-baseline="middle" font-family="${FONT}" paint-order="stroke" stroke="${on ? '#F6E7B8' : dead ? '#fff' : shade(top, -0.4)}" stroke-width="2">${esc(lab)}</text>`;
        if (on) { const tp = P(dxp + dxn / 2, py + ddy / 2, 1.7); h += `<g class="lj-pin"><path d="M${tp[0]} ${tp[1] + 18} l-9 -14 a11 11 0 1 1 18 0z" fill="#E0675A" stroke="#fff" stroke-width="2"/><circle cx="${tp[0]}" cy="${tp[1] - 3}" r="4" fill="#fff"/></g>`; }
        return h + '</g>'; } });
    });
    items.sort((a, b) => a.k - b.k).forEach(it => g2.push(it.f()));
    // مفتاح ألوان الصفوف الدراسية مع أعدادها (يظهر في الصورة نفسها فيدخل الطباعة والتصدير)
    if (lgRows) { const rowW = Math.min(LG.length, lgPer) * lgW, x0 = Math.max(6, (W - rowW) / 2), y0 = H0 - 40; LG.forEach((z, i) => { const cx = x0 + (i % lgPer) * lgW, cy = y0 + Math.floor(i / lgPer) * 22; g2.push(`<g class="lj-lg"><rect x="${cx.toFixed(1)}" y="${cy.toFixed(1)}" width="15" height="15" rx="4" fill="${esc(z.c)}" stroke="${shade(z.c, -0.4)}"/><text x="${(cx + 21).toFixed(1)}" y="${(cy + 8).toFixed(1)}" font-size="${lgFs.toFixed(1)}" font-weight="700" fill="#082B5A" dominant-baseline="middle" font-family="${FONT}">${esc(lgTxt(z))}</text></g>`); }); }
    // جدار الممر المنخفض مع فتحة الباب
    const d0 = g.doorX, d1 = g.doorX + 1.2;
    const low = (x0, x1) => quad([P(x0, g.D, 0), P(x1, g.D, 0), P(x1, g.D, 0.45), P(x0, g.D, 0.45)], WALL, '#B8BFC9', 1);
    if (d0 > 0.01) g2.push(low(0, d0)); g2.push(low(d1, g.L));
    g2.push(quad([P(g.L, 0, 0), P(g.L, g.D, 0), P(g.L, g.D, 0.45), P(g.L, 0, 0.45)], WALL2, '#B8BFC9', 1));
    // الباب الأزرق بزجاج طولي ومقبض، مفتوح نحو الممر
    const DB = '#2F6CA6';
    g2.push(bar(d0 - 0.08, g.D - 0.05, 0, 0.08, 0.1, 2.05, DB) + bar(d1, g.D - 0.05, 0, 0.08, 0.1, 2.05, DB));
    g2.push(quad([P(d0, g.D, 0), P(d0, g.D + 1.15, 0), P(d0, g.D + 1.15, 2.0), P(d0, g.D, 2.0)], DB, '#1E4670', 1.2), quad([P(d0, g.D + 0.5, 0.95), P(d0, g.D + 0.68, 0.95), P(d0, g.D + 0.68, 1.75), P(d0, g.D + 0.5, 1.75)], '#D9ECF8', '#1E4670', 0.8));
    { const hd = P(d0, g.D + 1.02, 1.0); g2.push(`<circle cx="${hd[0].toFixed(1)}" cy="${hd[1].toFixed(1)}" r="2.2" fill="#D8DDE3" stroke="#6B7480" stroke-width=".6"/>`); }
    const e1 = P(d0 + 0.6, g.D + 2.4, 0), e2 = P(d0 + 0.6, g.D + 0.3, 0);
    g2.push(`<defs><marker id="lj-ar${id}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#2E8B57"/></marker></defs><line x1="${e1[0]}" y1="${e1[1]}" x2="${e2[0]}" y2="${e2[1]}" stroke="#2E8B57" stroke-width="3.5" marker-end="url(#lj-ar${id})"/><text x="${e1[0]}" y="${e1[1] + 16}" font-size="${s * 0.36}" font-weight="800" fill="#2E8B57" text-anchor="middle" font-family="${FONT}">الباب — الدخول</text>`);
    if (o.title !== false) g2.push(`<text x="${W / 2}" y="${H - 8}" font-size="15" font-weight="800" fill="#082B5A" text-anchor="middle" font-family="${FONT}">${esc(r.name || '')}${o.sub ? ' · ' + esc(o.sub) : ''}</text>`);
    return `<svg class="lj-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="direction:ltr" role="img" aria-label="${esc('مخطط ' + (r.name || 'اللجنة') + (hl >= 0 ? ' — المقعد ' + AR(hl + 1) : ''))}">${g2.join('')}</svg>`;
  }

  // ============ خريطة المبنى ============
  const RH = 1.8; // ارتفاع الدور وارتفاع اللجنة
  function map(rooms, o) {
    o = o || {}; const s = o.scale || 22, L = (rooms || []).map((r, i) => Object.assign({ i }, norm(r))).filter(r => o.building == null || +r.b === +o.building);
    const marks = (o.marks || []).filter(m => o.building == null || +(m.b || 0) === +o.building);
    if (!L.length && !marks.length) return '';
    const floors = [...new Set(L.map(r => +r.f).concat(marks.map(m => +(m.f || 0))))].sort((a, b) => a - b);
    const X = Math.max(8, ...L.map(r => r.x + r.w), ...marks.map(m => (m.x || 0) + 1)) + 1, Y = Math.max(5, ...L.map(r => r.y + r.d), ...marks.map(m => (m.y || 0) + 1)) + 3;
    const FH = (X + Y + 2) * 0.5 + RH + 1.6; // أدوار مفصولة رأسياً لا يغطي أحدها الآخر
    const zOf = f => floors.indexOf(f) * FH;
    const P0 = proj(s, 0, 0), corners = []; floors.forEach(f => [[-1, -1], [X, -1], [X, Y], [-1, Y]].forEach(([x, y]) => { corners.push(P0(x, y, zOf(f))); corners.push(P0(x, y, zOf(f) + RH + 2.4)); }));
    const bb = bounds(corners), pad = 20, W = Math.ceil(bb[2] - bb[0] + pad * 2), H = Math.ceil(bb[3] - bb[1] + pad * 2), P = proj(s, pad - bb[0], pad - bb[1]);
    const hl = o.highlight == null ? -1 : +o.highlight, fnm = o.floorName || (f => f === 0 ? 'الدور الأرضي' : 'الدور ' + ['', 'الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس'][f] || 'الدور ' + AR(f));
    const g = [];
    floors.forEach(f => {
      const z = zOf(f);
      g.push(`<polygon points="${pts([P(-1, -1, z), P(X, -1, z), P(X, Y, z), P(-1, Y, z)])}" fill="${f ? '#EEF3FA' : '#E4EBF5'}" fill-opacity="1" stroke="#9FB6D2" stroke-width="1.2"/>`);
      // الممر أمام اللجان
      const cy = Math.max(...L.filter(r => +r.f === f).map(r => r.y + r.d), 4);
      g.push(`<polygon points="${pts([P(-1, cy, z), P(X, cy, z), P(X, cy + 1.6, z), P(-1, cy + 1.6, z)])}" fill="#F9F3E3" stroke="#E2D2A6" stroke-dasharray="4 3"/>`);
      const ct = P(X - 2, cy + 0.8, z); g.push(`<text x="${ct[0]}" y="${ct[1]}" font-size="${s * 0.5}" fill="#8A5A12" font-family="${FONT}" text-anchor="middle" dominant-baseline="middle">الممر</text>`);
      const lb = P(-1, Y, z); g.push(`<text x="${lb[0] + 6}" y="${lb[1] + 18}" font-size="${s * 0.62}" font-weight="800" fill="#082B5A" font-family="${FONT}">${esc(fnm(f))}</text>`);
      marks.filter(m => +(m.f || 0) === f).forEach(m => { const c = P((m.x || 0) + 0.5, (m.y || 0) + 0.5, z + 0.6); g.push(box(P, m.x || 0, m.y || 0, z, 1, 1, 0.6, '#5B6B7D') + `<text x="${c[0]}" y="${c[1] - 8}" font-size="${s * 0.55}" font-weight="700" fill="#33475B" text-anchor="middle" font-family="${FONT}" paint-order="stroke" stroke="#fff" stroke-width="3">${esc((m.icon || '') + ' ' + (m.label || ''))}</text>`); });
      L.filter(r => +r.f === f).sort((a, b) => (a.x + a.y) - (b.x + b.y)).forEach(r => {
        const on = r.i === hl, dim = hl >= 0 && !on, col = on ? '#C9A44C' : (r.color || PAL[r.i % PAL.length]);
        g.push(`<g class="lj-room${on ? ' lj-on' : ''}" data-i="${r.i}" style="cursor:${o.clickable ? 'pointer' : 'default'}" ${dim ? 'opacity=".5"' : ''}>` + box(P, r.x, r.y, z, r.w, r.d, RH, col, { sw: on ? 2.4 : 1.2 }));
        // الباب على واجهة الممر (y+d)
        const dx = r.door === 'l' ? r.x + r.w - 1.15 : r.x + 0.35, dp = [P(dx, r.y + r.d, z), P(dx + 0.8, r.y + r.d, z), P(dx + 0.8, r.y + r.d, z + RH * 0.78), P(dx, r.y + r.d, z + RH * 0.78)];
        g.push(`<polygon points="${pts(dp)}" fill="#2E8B57" stroke="#1C5C39"/><circle cx="${P(dx + 0.65, r.y + r.d, z + RH * 0.4)[0]}" cy="${P(dx + 0.65, r.y + r.d, z + RH * 0.4)[1]}" r="1.8" fill="#F6E7B8"/>`);
        // نوافذ صغيرة
        for (let wx = r.x + (r.door === 'l' ? 0.4 : 1.5); wx < r.x + r.w - (r.door === 'l' ? 1.4 : 0.4) - 0.6; wx += 1.1) g.push(`<polygon points="${pts([P(wx, r.y + r.d, z + RH * 0.45), P(wx + 0.65, r.y + r.d, z + RH * 0.45), P(wx + 0.65, r.y + r.d, z + RH * 0.8), P(wx, r.y + r.d, z + RH * 0.8)])}" fill="#CFE9F7" stroke="${shade(col, -0.4)}" stroke-width=".6"/>`);
        const c = P(r.x + r.w / 2, r.y + r.d / 2, z + RH), nm = r.name || ('لجنة ' + AR(r.i + 1));
        g.push(`<text x="${c[0]}" y="${c[1] - 2}" font-size="${s * (nm.length > 12 ? 0.52 : 0.64)}" font-weight="800" fill="${on ? '#3B2A00' : '#082B5A'}" text-anchor="middle" dominant-baseline="middle" font-family="${FONT}" paint-order="stroke" stroke="#fff" stroke-width="3.5">${esc(nm)}</text>`);
        if (o.sub && o.sub[r.i]) g.push(`<text x="${c[0]}" y="${c[1] + s * 0.62}" font-size="${s * 0.46}" font-weight="700" fill="#33475B" text-anchor="middle" font-family="${FONT}" paint-order="stroke" stroke="#fff" stroke-width="3">${esc(o.sub[r.i])}</text>`);
        if (on) { const t = P(r.x + r.w / 2, r.y + r.d / 2, z + RH + 2.2); g.push(`<g class="lj-pin"><path d="M${t[0]} ${t[1] + 22} l-11 -17 a13 13 0 1 1 22 0z" fill="#E0675A" stroke="#fff" stroke-width="2"/><circle cx="${t[0]}" cy="${t[1] - 2}" r="5" fill="#fff"/></g>`); }
        g.push('</g>');
      });
    });
    return `<svg class="lj-svg lj-map" xmlns="http://www.w3.org/2000/svg" style="direction:ltr" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(o.label || 'كروكي اللجان')}">${g.join('')}</svg>`;
  }

  // ============ مخطط علوي للتحرير ============
  function top(rooms, o) {
    o = o || {}; const u = o.unit || 34, GX = o.cols || 24, GY = o.rows || 12, sel = o.selected == null ? -1 : +o.selected;
    const L = (rooms || []).map((r, i) => Object.assign({ i }, norm(r))).filter(r => +r.f === +(o.floor || 0) && +r.b === +(o.building || 0));
    const g = [`<rect width="${GX * u}" height="${GY * u}" fill="#fff"/>`];
    for (let x = 0; x <= GX; x++) g.push(`<line x1="${x * u}" y1="0" x2="${x * u}" y2="${GY * u}" stroke="#E4EBF5"/>`);
    for (let y = 0; y <= GY; y++) g.push(`<line x1="0" y1="${y * u}" x2="${GX * u}" y2="${y * u}" stroke="#E4EBF5"/>`);
    (o.marks || []).filter(m => +(m.f || 0) === +(o.floor || 0) && +(m.b || 0) === +(o.building || 0)).forEach(m => g.push(`<g class="lj-tm" data-m="${m.k}"><rect x="${m.x * u + 2}" y="${m.y * u + 2}" width="${u - 4}" height="${u - 4}" rx="6" fill="#5B6B7D"/><text x="${m.x * u + u / 2}" y="${m.y * u + u / 2 + 1}" font-size="${u * 0.5}" text-anchor="middle" dominant-baseline="middle">${esc(m.icon || '•')}</text></g>`));
    L.forEach(r => {
      const col = r.color || PAL[r.i % PAL.length], on = r.i === sel;
      g.push(`<g class="lj-tr" data-i="${r.i}" style="cursor:move"><rect x="${r.x * u + 2}" y="${r.y * u + 2}" width="${r.w * u - 4}" height="${r.d * u - 4}" rx="7" fill="${shade(col, 0.75)}" stroke="${on ? '#C9A44C' : col}" stroke-width="${on ? 4 : 2}"/>`);
      const dx = r.door === 'l' ? (r.x + r.w - 1.15) * u : (r.x + 0.35) * u; g.push(`<rect x="${dx}" y="${(r.y + r.d) * u - 6}" width="${0.8 * u}" height="8" rx="2" fill="#2E8B57"/>`);
      g.push(`<text x="${(r.x + r.w / 2) * u}" y="${(r.y + r.d / 2) * u}" font-size="${Math.min(15, u * 0.44)}" font-weight="800" fill="${shade(col, -0.4)}" text-anchor="middle" dominant-baseline="middle" font-family="${FONT}">${esc(r.name || '')}</text>`);
      g.push(`<rect class="lj-rz" data-z="${r.i}" x="${(r.x + r.w) * u - 12}" y="${(r.y + r.d) * u - 12}" width="11" height="11" rx="2" fill="${col}" style="cursor:nwse-resize"/></g>`);
    });
    g.push(`<text x="${GX * u - 8}" y="${GY * u - 8}" font-size="12" fill="#5F7896" text-anchor="end" font-family="${FONT}">الخط الأخضر = الباب على جهة الممر</text>`);
    return `<svg class="lj-top" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${GX * u} ${GY * u}" data-u="${u}" role="application" aria-label="مخطط الدور — اسحب اللجان لتغيير مواقعها">${g.join('')}</svg>`;
  }

  window.DinaLijan = { map, room, seats, top, geom, shade, norm, PAL, AR, esc };
})();
