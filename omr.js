/* منصة دينا — محرك ورقة التظليل: التصميم (بالمليمتر) + القراءة الآلية من صورة ممسوحة أو مصورة.
   الورقة: أربع علامات زوايا سوداء، ترويسة مضغوطة (الاختبار والطالب)، باركود رقم الهوية تحت الاسم، شريط تعريف (ترتيب الطالب + النموذج)،
   ثم كتلة مستقلة لكل سؤال بعنوانه وترقيمه، والأسئلة المقالية في قسم خاص بالمعلم أسفل الورقة. */
(function () {
  const VBASE = (() => { try { const c = document.currentScript; if (c && c.src) return c.src.replace(/(dist\/)?[^/]*$/, ''); } catch (_) { } return ''; })();
  const W = 210, H = 297, MK = 8;
  const MARKS = [[10, 10], [W - 10 - MK, 10], [10, H - 10 - MK], [W - 10 - MK, H - 10 - MK]];
  const MC = MARKS.map(([x, y]) => [x + MK / 2, y + MK / 2]);
  // شريط التعريف: ١٢ بت لترتيب الطالب + ٢ للنموذج + ١ تحقق
  const ID_BITS = 15, ID_Y = 36.2, ID_X0 = 22, ID_STEP = 6.2, ID_S = 4;
  // خانة «غائب» يظللها المراقب أو المعلم (بين شريط التعريف والباركود)
  const ABS_S = 4, ABS_X = 118.6, ABS_Y = ID_Y, ABS_C = [ABS_X + ABS_S / 2, ABS_Y + ABS_S / 2];
  // باركود Code 39 لرقم الهوية (١٠ خانات ثابتة) — نقرؤه نحن من الصورة بمعرفة موضعه الدقيق
  const BC_N = 10, BC_NAR = 0.34, BC_WID = 0.9, BC_CELL = 7 * BC_NAR + 3 * BC_WID, BC_W = (BC_N + 2) * BC_CELL, BC_X1 = W - 22, BC_X0 = BC_X1 - BC_W, BC_Y = 35, BC_H = 6;
  const C39 = { '0': '000110100', '1': '100100001', '2': '001100001', '3': '101100000', '4': '000110001', '5': '100110000', '6': '001110000', '7': '000100101', '8': '100100100', '9': '001100100', '*': '010010100' };
  const C39R = Object.fromEntries(Object.entries(C39).map(([k, v]) => [v, k]));
  const ROW_H = 6.5, R = 2.25, OPT_DX = 6.4, DX_MIN = 5.35, NUM_W = 8;
  const LET = ['أ', 'ب', 'ج', 'د', 'هـ'];
  const LABELS = { ar: { mcq: ['أ', 'ب', 'ج', 'د', 'هـ'], tf: ['ص', 'خ'], match: ['أ', 'ب', 'ج', 'د', 'هـ', 'و', 'ز', 'ح', 'ط', 'ي', 'ك', 'ل', 'م', 'ن'] },
    en: { mcq: ['A', 'B', 'C', 'D', 'E'], tf: ['T', 'F'], match: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N'] } };
  const essayVals = p => { const half = !!p.half, mx = Math.max(1, Math.min(half ? 6.5 : 13, +p.max || 5)), v = []; for (let x = 0; x <= mx + 1e-9; x += half ? 0.5 : 1) v.push(+x.toFixed(1)); return v; };
  const fmtV = (x, lang) => { const w = Math.floor(x), h = x - w > 0; const d = lang === 'en' ? String(w) : String(w).replace(/\d/g, c => '٠١٢٣٤٥٦٧٨٩'[c]); return h ? (w ? d : '') + '½' : d; };
  // خيارات التخطيط (كلها اختيارية؛ الفراغ = السلوك الافتراضي القديم حرفياً). تُقصّ هنا لحدود آمنة للقراءة الآلية.
  const num = (v, lo, hi, d) => { if (v === '' || v == null) return d; const x = +v; return isFinite(x) ? Math.max(lo, Math.min(hi, x)) : d; };
  const SEPS = ['none', 'line', 'group', 'zebra'];
  const pickSep = v => SEPS.includes(v) ? v : '';
  function partOpts(p, g) { return { rh: num(p.rh, 5, 9, 0), dx: num(p.dx, 5.3, 9, 0), cpad: num(p.cpad, 0.5, 14, 2.5), numw: num(p.numw, 6, 14, NUM_W), vcol: num(p.vcol, 6.8, 13, VCOL), nohead: !!p.nohead, sep: pickSep(p.sep) || g.sep, sepN: Math.round(num(p.sepN, 2, 20, 0)) || g.sepN, colLine: p.colLine == null ? g.colLine : !!p.colLine }; }
  function globalOpts(spec) { return { br: num(spec.br, 1.9, 2.8, R), gap: num(spec.gap, 0.8, 9, GAP), gapx: num(spec.gapx, 1, 14, GAPX), align: ['s', 'e'].includes(spec.align) ? spec.align : 'c', nolab: !!spec.nolab, sep: pickSep(spec.sep) || 'none', sepN: Math.round(num(spec.sepN, 2, 20, 5)), colLine: !!spec.colLine }; }
  function expand(spec) { const lang = spec.lang === 'en' ? 'en' : 'ar', qs = [], g = globalOpts(spec); (spec.parts || []).forEach((p, pi) => { const t = p.type || 'mcq', po = partOpts(p, g);
      if (t === 'essay') { const vals = essayVals(p); for (let i = 0; i < (+p.count || 0); i++) qs.push({ n: vals.length, lab: vals.map(x => fmtV(x, lang)), vals, type: t, part: pi, teacher: true, max: vals[vals.length - 1], title: p.label || '', orient: p.orient === 'v' ? 'v' : 'h', per: Math.max(0, +p.perCol || 0), join: !!p.join, po }); return; }
      const n = t === 'tf' ? 2 : Math.max(2, Math.min(t === 'match' ? 14 : 5, +p.options || 4)); for (let i = 0; i < (+p.count || 0); i++) qs.push({ n, lab: LABELS[lang][t].slice(0, n), type: t, part: pi, title: p.label || '', orient: p.orient === 'v' ? 'v' : 'h', per: Math.max(0, +p.perCol || 0), join: !!p.join, po }); });
    return { lang, dir: lang === 'en' ? 'ltr' : 'rtl', qs, rh: spec.rh ? Math.max(5, Math.min(7.5, +spec.rh)) : 0, g, dy: spec.x && spec.x.hand && spec.x.handPos === 'top' ? +(2 + num(spec.x.hH, 5, 16, 6.4)).toFixed(2) : 0 }; }
  const norm = (a, b) => typeof a === 'number' ? { dir: 'rtl', qs: Array.from({ length: a }, () => ({ n: b, lab: LET.slice(0, b) })), g: globalOpts({}) } : (a.qs ? a : expand(a));
  const AV = 178, Y0 = 48.5, YMAX = 277.5, HTOP_DY = 8.4, HEAD = 4.6, GAP = 2.2, GAPX = 3.5, NUM_H = 5, VCOL = 7.8;
  // كتلة أفقية (كل سؤال صف: الرقم ثم الدوائر): per = عدد الأسئلة في العمود قبل تكرار العمود (٠ = تلقائي)
  function hBlock(n, maxO, per, avail, rh, o) {
    o = o || { dx: 0, cpad: 2.5, numw: NUM_W, head: HEAD, br: R }; const nw = o.numw, cp = o.cpad, hd = o.head, optDx = Math.max(o.dx || OPT_DX, o.minDx || 0), minDx = Math.max(Math.min(DX_MIN, optDx), o.minDx || 0);
    const fit = C => Math.min(optDx, (avail / C - nw - cp) / maxO); let best = null;
    if (per > 0) { const r0 = Math.min(n, per); let C = Math.ceil(n / r0); if (fit(C) >= minDx) best = { C, rows: r0 }; else for (C--; C >= 1; C--) if (fit(C) >= minDx) { const rows = Math.ceil(n / C); best = { C: Math.ceil(n / rows), rows }; break; } }
    if (!best) for (let C = Math.min(n, 12); C >= 1; C--) { if (fit(C) < minDx) continue; const rows = Math.ceil(n / C); if (!best || rows < best.rows || (rows === best.rows && C < best.C)) best = { C: Math.ceil(n / rows), rows }; }
    if (!best) return { v: false, C: 1, rows: n, dx: minDx, colW: nw + maxO * minDx + cp, tw: nw + maxO * minDx + cp, h: hd + n * rh + 0.4, nw, cp, hd };
    const dx = Math.min(optDx, (avail / best.C - nw - cp) / maxO), colW = nw + maxO * dx + cp;
    return { v: false, C: best.C, rows: best.rows, dx, colW, tw: best.C * colW, h: hd + best.rows * rh + 0.4, nw, cp, hd };
  }
  // كتلة عمودية (كل سؤال عمود: رقمه في الأعلى والدوائر تحته): per = عدد الأسئلة في الصف الأفقي الواحد
  function vBlock(n, maxO, per, avail, rh, o) {
    o = o || { vcol: VCOL, head: HEAD }; const vc = o.vcol, hd = o.head;
    const maxK = Math.max(1, Math.floor(avail / vc)); let K = Math.min(n, per > 0 ? per : maxK, maxK); const nb = Math.ceil(n / K); if (!(per > 0)) K = Math.ceil(n / nb);
    const dy = o.br > R + 1e-9 ? Math.max(rh * 0.86, 2 * o.br + 0.4) : rh * 0.86, bh = NUM_H + maxO * dy + 1.8;
    return { v: true, K, nb, bh, dy, colW: vc, tw: K * vc, h: hd + nb * bh - 1.4, hd };
  }
  // كل سؤال في كتلة مستقلة؛ الكتل تُرتَّب في أشرطة أفقية (الكتلة التي تحمل «بجانب السابق» تشاركه الشريط إن اتسع) والمقالي في الأسفل.
  // الأبعاد (ارتفاع الصف، المسافة بين الدوائر، عرض عمود الرقم، الفراغ بين الأعمدة، حجم الدائرة، الفواصل) اختيارية لكل قسم، والفراغ = المعتاد.
  function layout(a, b) {
    const sp = norm(a, b), qs = sp.qs, rtl = sp.dir !== 'ltr', rh0 = sp.rh || ROW_H, G = sp.g || globalOpts({}), Rb = G.br, big = Rb > R + 1e-9;
    let groups = []; qs.forEach((Q, q) => { const pi = Q.part || 0, g = groups[groups.length - 1]; if (g && g.part === pi) g.qs.push(q); else groups.push({ part: pi, qs: [q], teacher: !!Q.teacher }); });
    groups = groups.filter(g => !g.teacher).concat(groups.filter(g => g.teacher));
    const P = [], N = [], local = [], heads = [], vert = [], bands = [], seps = []; let y = Y0 + (sp.dy || 0);
    groups.forEach((g, gi) => {
      const q0 = qs[g.qs[0]], po = q0.po || partOpts({}, G), n = g.qs.length, maxO = Math.max(2, ...g.qs.map(q => qs[q].n)), cur = bands[bands.length - 1], isV = q0.orient === 'v'; let per = q0.per || 0;
      let rh = po.rh || rh0; if (big) rh = Math.max(rh, 2 * Rb + 0.9);
      const hd = po.nohead ? 0 : HEAD;
      // عند الجوار: الكتلة التي يليها جار تبقى عموداً واحداً، والجار يُوازن ارتفاعه مع الشريط
      if (!per && !isV) { const nx = groups[gi + 1]; if (nx && qs[nx.qs[0]].join) per = n; else if (q0.join && cur) { const rmax = Math.max(1, Math.floor((cur.h - hd) / rh)); per = Math.ceil(n / Math.ceil(n / rmax)); } }
      let dxo = po.dx; if (big) dxo = Math.max(dxo || OPT_DX, 2 * Rb + 0.8);
      const B = isV ? vBlock(n, maxO, per, AV, rh, { vcol: big ? Math.max(po.vcol, 2 * Rb + 1) : po.vcol, head: hd, br: Rb }) : hBlock(n, maxO, per, AV, rh, { dx: dxo, cpad: po.cpad, numw: po.numw, head: hd, br: Rb, minDx: big ? 2 * Rb + 0.7 : 0 }); B.adv = B.h - 0.4;
      Object.assign(B, { g, gi, n, maxO, q0, po, rh });
      if (q0.join && cur) { if (!!cur.teacher === !!g.teacher && cur.w + G.gapx + B.tw <= AV + 0.01) { cur.items.push(B); cur.w += G.gapx + B.tw; cur.h = Math.max(cur.h, B.h); B.joined = true; return; } B.joinFail = true; }
      bands.push({ items: [B], w: B.tw, h: B.h, teacher: !!g.teacher });
    });
    const sepLine = (k, x, yy, w, h) => seps.push({ k, x, y: yy, w, h });
    bands.forEach(bd => {
      const bh = Math.max(...bd.items.map(B => B.h)), bx0 = G.align === 'c' ? (W - bd.w) / 2 : (G.align === 's') === rtl ? (W + AV) / 2 - bd.w : (W - AV) / 2; let ox = 0;
      bd.items.forEach(B => {
        const bl = rtl ? bx0 + bd.w - ox - B.tw : bx0 + ox, tw = B.tw, g = B.g, dx = B.dx, rh = B.rh, hd = B.hd, po = B.po; ox += B.tw + G.gapx;
        heads.push({ y, x0: bl, w: tw, part: g.part, idx: B.gi, n: B.n, type: B.q0.type, teacher: g.teacher, title: B.q0.title, h: bh, joined: !!B.joined, joinFail: !!B.joinFail, vert: B.v, nohead: !B.hd, C: B.C, rows: B.rows, dx: B.dx, K: B.K, nb: B.nb });
        g.qs.forEach((q, i) => { local[q] = i + 1; vert[q] = B.v;
          if (!B.v) { const c = Math.floor(i / B.rows), r = i % B.rows, cy = y + hd + r * rh + rh / 2;
            N[q] = [rtl ? bl + tw - c * B.colW - B.nw / 2 : bl + c * B.colW + B.nw / 2, cy];
            P[q] = Array.from({ length: qs[q].n }, (_, o) => [rtl ? bl + tw - c * B.colW - B.nw - (o + 0.5) * dx : bl + c * B.colW + B.nw + (o + 0.5) * dx, cy]); }
          else { const c = i % B.K, rb = Math.floor(i / B.K), cx = rtl ? bl + tw - (c + 0.5) * B.colW : bl + (c + 0.5) * B.colW, top = y + hd + rb * B.bh;
            N[q] = [cx, top + NUM_H / 2 - 0.6]; P[q] = Array.from({ length: qs[q].n }, (_, o) => [cx, top + NUM_H + (o + 0.5) * B.dy]); } });
        // الفواصل بين الأسئلة (للرسم فقط — لا تدخل في القراءة): خطوط خفيفة، أو خطوط بتمييز كل N سؤالاً، أو تظليل متناوب، وخط بين الأعمدة المتكررة
        if (po.sep && po.sep !== 'none' || po.colLine) {
          if (!B.v) { const cw = B.nw + B.maxO * dx, N5 = po.sepN || 5;
            g.qs.forEach((q, i) => { const c = Math.floor(i / B.rows), r = i % B.rows, xr = bl + tw - c * B.colW, xl = rtl ? xr - cw : bl + c * B.colW, top = y + hd + r * rh, last = r === B.rows - 1 || i === B.n - 1;
              if (po.sep === 'zebra' && !g.teacher && r % 2 === 1) sepLine('z', xl - 0.3, top + 0.2, cw + 0.6, rh - 0.4);
              if ((po.sep === 'line' || po.sep === 'group') && !last) sepLine(po.sep === 'group' && (r + 1) % N5 === 0 ? 'ha' : 'hl', xl + 0.4, top + rh - 0.1, cw - 0.8, po.sep === 'group' && (r + 1) % N5 === 0 ? 0.35 : 0.2); });
            if (po.colLine) for (let c = 0; c < B.C - 1; c++) { const xr = bl + tw - c * B.colW, xl = rtl ? xr - cw : bl + c * B.colW, mid = rtl ? xl - B.cp / 2 : xl + cw + B.cp / 2; sepLine('va', mid - 0.15, y + hd + 0.4, 0.3, B.rows * rh - 0.8); } }
          else { const N5 = po.sepN || 5;
            g.qs.forEach((q, i) => { const c = i % B.K, rb = Math.floor(i / B.K), cx = rtl ? bl + tw - (c + 0.5) * B.colW : bl + (c + 0.5) * B.colW, top = y + hd + rb * B.bh, hh = NUM_H + B.maxO * B.dy + 0.6, last = c === B.K - 1 || i === B.n - 1;
              if (po.sep === 'zebra' && !g.teacher && c % 2 === 1) sepLine('z', cx - B.colW / 2 + 0.2, top, B.colW - 0.4, hh);
              if ((po.sep === 'line' || po.sep === 'group') && !last) { const acc = po.sep === 'group' && (c + 1) % N5 === 0; sepLine(acc ? 'va' : 'vl', cx + (rtl ? -B.colW / 2 : B.colW / 2) - (acc ? 0.17 : 0.1), top + 0.2, acc ? 0.35 : 0.2, hh - 0.4); }
              if (po.colLine && c === 0 && rb > 0) sepLine('ha', bl + 0.4, top - 0.9, tw - 0.8, 0.3); }); } }
      });
      y += Math.max(...bd.items.map(B => B.adv)) + G.gap;
    });
    return { pos: (q, o) => P[q][o], num: q => N[q], local, heads, vert, qs, rtl, overflow: y - G.gap > YMAX, used: y - G.gap, groups: groups.length, R: Rb, G, seps };
  }
  // بصمة التخطيط: كل ما يغيّر مواضع الدوائر (لا الفواصل ولا الحروف ولا الشعار) — لتنبيه المعلم إن عدّل التخطيط بعد طباعة أوراق
  function sig(spec) { const sp = expand(spec || {}), G = sp.g, str = JSON.stringify([sp.lang, sp.rh, G.br, G.gap, G.gapx, G.align, sp.qs.map(q => [q.type, q.n, q.part, q.orient, q.per, q.join ? 1 : 0, q.teacher ? q.max : 0, q.po && [q.po.rh, q.po.dx, q.po.cpad, q.po.numw, q.po.vcol, q.po.nohead ? 1 : 0]])].concat(sp.dy ? [sp.dy] : [])); let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36) + ':' + str.length; }
  const capacity = spec => !layout(spec).overflow;
  const idPos = b => [ID_X0 + b * ID_STEP + ID_S / 2, ID_Y + ID_S / 2];
  function encode(idx, model) { const bits = []; for (let i = 0; i < 12; i++) bits.push((idx >> i) & 1); bits.push(model & 1, (model >> 1) & 1); bits.push(bits.reduce((a, b) => a ^ b, 0)); return bits; }
  function decode(bits) { if (!bits.slice(0, 12).some(Boolean)) return null; const par = bits.slice(0, 14).reduce((a, b) => a ^ b, 0); if (par !== bits[14]) return null; let idx = 0; for (let i = 0; i < 12; i++) idx |= bits[i] << i; return { idx, model: bits[12] | (bits[13] << 1) }; }
  function barcodeSVG(txt) { const t = '*' + String(txt).replace(/\D/g, '').padStart(BC_N, '0').slice(-BC_N) + '*'; let x = 0, r = ''; for (const ch of t) { const p = C39[ch]; for (let i = 0; i < 9; i++) { const ww = p[i] === '1' ? BC_WID : BC_NAR; if (i % 2 === 0) r += `<rect x="${x.toFixed(3)}" y="0" width="${ww.toFixed(3)}" height="${BC_H}"/>`; x += ww; } x += BC_NAR; } return `<svg xmlns="http://www.w3.org/2000/svg" width="${BC_W.toFixed(2)}mm" height="${BC_H}mm" viewBox="0 0 ${BC_W.toFixed(3)} ${BC_H}" fill="#000" style="display:block">${r}</svg>`; }


  // ---------- إضافات أسفل الورقة (لا تغيّر مواضع الدوائر ولا القراءة): اسم/جلوس بخط اليد، المصحح والتوقيع، نص الأسئلة، مساحة تدليل ----------
  const XL = 22, XR = 188, XW = XR - XL, GROW = 5.2, escX = v => String(v == null ? '' : v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function xOpts(spec) { const x = (spec && spec.x) || {}, nt = x.notes || {};
    return { hand: !!x.hand, handPos: x.handPos === 'top' ? 'top' : 'bottom', graderPos: ['start', 'center', 'full'].includes(x.graderPos) ? x.graderPos : 'end', gW: num(x.gW, 40, 120, 78), gH: num(x.gH, 10, 40, 15), gPt: num(x.gPt, 0, 12, 1.5), gPb: num(x.gPb, 0, 12, 1.5), gGp: num(x.gGp, 0, 10, 2), gAl: ['top', 'bottom', 'spread'].includes(x.gAl) ? x.gAl : 'center', gFs: num(x.gFs, 6, 13, 7.6),
      hW: +x.hW > 0 ? num(x.hW, 30, XW, 0) : 0, hH: num(x.hH, 5, x.handPos === 'top' ? 16 : 24, x.handPos === 'top' ? 6.4 : 11), hFs: num(x.hFs, 6, 14, x.handPos === 'top' ? 8 : 7.6), hAl: ['center', 'end'].includes(x.hAl) ? x.hAl : 'start', seat: !!x.seat, grader: !!x.grader, rev: !!x.rev, seatN: Math.round(num(x.seatN, 3, 8, 5)), nt: { on: !!nt.on, side: nt.pos === 'side', label: nt.label || '', lines: nt.lines !== false, h: num(nt.h, 0, 120, 0) }, qt: Array.isArray(x.qt) ? x.qt.filter(q => q && q.b).slice(0, 100) : [], qtCols: Math.round(num(x.qtCols, 0, 3, 0)), qtFs: num(x.qtFs, 0, 10, 0), qtFrom: Math.round(num(x.qtFrom, 1, 999, 1)), img: Array.isArray(x.img) ? x.img.filter(i => i && typeof i.u === 'string' && i.w > 0 && i.h > 0).slice(0, 6) : [] }; }
  const xAny = X => X.hand || X.grader || X.nt.on || X.qt.length || X.img.length;
  // ترتيب الصور (ملف الأسئلة كما هو) في شبكة ١–٣ أعمدة بأكبر مقياس يتسع في المساحة
  function imgFit(imgs, W, H) { let best = null; for (let c = 1; c <= Math.min(3, imgs.length); c++) { const cw = (W - (c - 1) * 2) / c, rows = []; for (let i = 0; i < imgs.length; i += c) rows.push(imgs.slice(i, i + c)); const rh = rows.map(r => Math.max(...r.map(m => cw * m.h / m.w))), tot = rh.reduce((a, b) => a + b, 0) + (rows.length - 1) * 2, sc = Math.min(1, H / tot); if (!best || sc > best.sc + 1e-6) best = { c, cw, rows, rh, tot, sc }; }
    if (!best) return null; const { c, cw, rows, rh, sc } = best, cells = []; let y = 0; rows.forEach((r, ri) => { r.forEach((m, ci) => { const w = cw * sc, h = cw * sc * m.h / m.w; cells.push({ i: ri * c + ci, x: ci * (cw + 2) + (cw - w) / 2, y: y + (rh[ri] * sc - h) / 2, w, h }); }); y += rh[ri] * sc + 2; });
    return { cells, scale: sc, h: Math.min(H, best.tot * sc), cols: c }; }
  // تقدير ارتفاع نص الأسئلة بعدد الأعمدة وحجم الخط (تقدير متحفظ للخط العربي)
  function qtNeed(X, en, wMM, fs) { const cw = fs * 0.3528 * 0.54, cpl = Math.max(8, Math.floor(wMM / cw)), lh = fs * 0.3528 * 1.38; let lines = 0;
    X.qt.forEach(q => { const body = String(q.b).length + 4, os = (q.o || []).map(t => String(t)), per = os.length ? os.reduce((a, t) => a + t.length + 5, 0) : 0; lines += Math.ceil(body / cpl) + (per ? Math.ceil(per / cpl) : 0) + 0.55; }); return lines * lh + 1; }
  function qtFit(X, en, wTot, hAvail) { const cols = X.qtCols ? [X.qtCols] : [1, 2, 3], sizes = X.qtFs ? [X.qtFs] : [9, 8.5, 8, 7.5, 7, 6.5, 6, 5.5]; let last = null;
    for (const fs of sizes) for (const c of cols) { const w = (wTot - (c - 1) * 3) / c, per = Math.ceil(X.qt.length / c), need = qtNeed({ qt: X.qt }, en, w, fs) / c * 1.0 + 1.2; last = { cols: c, fs, need, over: need > hAvail }; if (need <= hAvail) return last; }
    return last; }
  function xplan(spec) { const sp = norm(spec), L = layout(sp), X = xOpts(spec), en = sp.dir === 'ltr', out = { X, used: L.used, free: YMAX - L.used, strips: [], miss: [], flex: 0 }; if (!xAny(X) || L.overflow) return out;
    let bottom = YMAX; const keep = (k, hgt) => { if (bottom - hgt - 3 >= L.used) { bottom -= hgt; out.strips.push({ k, y: bottom, h: hgt }); bottom -= 1.6; return true; } out.miss.push(k); return false; };
    if (X.grader) { if (X.graderPos === 'full') keep('grader', Math.max(8, +(X.gPt + X.gPb + GROW).toFixed(2))); else if (keep('grader', Math.max(X.gH, +(2 * GROW + X.gGp + X.gPt + X.gPb + 0.6).toFixed(2)))) out.strips[out.strips.length - 1].box = true; }
    if (X.hand) { if (X.handPos === 'top') out.htop = { y: 48.2, h: X.hH }; else keep('hand', X.hH); }
    const top = L.used + 3, flexH = bottom - top; out.flex = flexH; out.top = top; out.bot = bottom;
    if (X.nt.on || X.qt.length || X.img.length) { const minNt = 14, W = XW, side = X.nt.on && X.nt.side && (X.qt.length || X.img.length), cw = side ? W * 0.62 - 1.5 : W, avail = flexH - (X.nt.on && !side ? minNt + 2 : 0); let cy = top;
      if (X.qt.length) { const f = qtFit(X, en, cw, X.img.length && !side ? Math.max(0, avail * 0.6) : avail), qh = Math.min(avail, Math.max(8, f.need + 1)); out.qt = { ...f, x: 0, w: cw, y: top, h: qh }; if (f.over) out.miss.push('qt'); cy = top + qh + 2; }
      if (X.img.length) { const ah = top + avail - cy, g = ah >= 12 ? imgFit(X.img, cw, ah) : null; if (g) { out.img = { x: 0, w: cw, y: cy, h: g.h, cells: g.cells, scale: g.scale, cols: g.cols }; cy += g.h + 2; if (g.scale < 0.5) out.miss.push('img'); } else out.miss.push('img'); }
      if (X.nt.on) { if (side) out.nt = { x: cw + 3, w: W - cw - 3, y: top, h: flexH }; else { const hh = bottom - cy - 0.5; if (hh >= 9) out.nt = { x: 0, w: W, y: cy, h: X.nt.h ? Math.min(hh, X.nt.h) : hh }; else out.miss.push('notes'); } } }
    return out; }
  function xHTML(spec, en) { const pl = xplan(spec), X = pl.X; if (!xAny(X)) return ''; const mm = v => v.toFixed(2) + 'mm', dir = en ? 'ltr' : 'rtl', al = en ? 'left' : 'right';
    const T = en ? { hand: 'Student name (handwritten)', seat: 'Seat no.', gr: 'Marked by', sg: 'Signature', rv: 'Reviewed by', nt: 'Working / justification' } : { hand: 'اسم الطالب بخط اليد', seat: 'رقم الجلوس', gr: 'المعلم المصحح', sg: 'التوقيع', rv: 'المراجع', nt: 'مساحة للتدليل والحل' };
    const ln = 'border-bottom:0.3mm solid #082B5A;flex:1;min-width:0;height:100%', labF = fs => `font-size:${fs}pt;font-weight:800;color:#082B5A;white-space:nowrap;padding:0 1.5mm`, lab = labF(7.6), labG = labF(X.gFs), labH = labF(X.hFs), JC = { start: 'flex-start', center: 'center', end: 'flex-end' }[X.hAl], row = (y, hgt, inner, ex) => `<div data-omr-x style="position:absolute;left:${mm(XL)};width:${mm(XW)};top:${mm(y)};height:${mm(hgt)};display:flex;align-items:flex-end;gap:3mm;direction:${dir};box-sizing:border-box;${ex || ''}">${inner}</div>`; let h = '';
    if (pl.htop) { const sh = Math.min(9, X.hH - 0.8), seatB = X.seat ? `<div style="display:flex;align-items:center;gap:0.8mm;height:100%;flex:none"><span style="${labH}">${T.seat}</span>${Array.from({ length: X.seatN }, () => `<i style="display:block;width:${mm(sh - 0.2)};height:${mm(sh)};border:0.3mm solid #082B5A;border-radius:0.9mm;box-sizing:border-box"></i>`).join('')}</div>` : '';
      h += `<div data-omr-x style="position:absolute;left:${mm(XL)};width:${mm(XW)};top:${mm(pl.htop.y)};height:${mm(pl.htop.h)};display:flex;align-items:center;justify-content:${JC};gap:2.5mm;direction:${dir};box-sizing:border-box"><div style="${X.hW ? 'flex:none;width:' + mm(X.hW) : 'flex:1'};min-width:0;height:100%;box-sizing:border-box;border:0.35mm solid #082B5A;border-radius:1.6mm;padding:0 2.5mm;font-size:${X.hFs}pt;color:#5b6b82;display:flex;align-items:center;white-space:nowrap">${T.hand}:</div>${seatB}</div>`; }
    pl.strips.forEach(st => { if (st.box) { const nb = X.rev ? 2 : 1, gw = Math.min(X.gW, nb === 2 ? (XW - 4) / 2 : XW), cell = (lab1, lab2) => { const sp2 = X.gAl === 'spread', rs = sp2 ? 'flex:1' : `flex:none;height:${mm(GROW)}`, jc = { center: 'center', top: 'flex-start', bottom: 'flex-end', spread: 'space-around' }[X.gAl]; return `<div style="display:flex;flex-direction:column;justify-content:${jc};gap:${sp2 ? 0 : mm(X.gGp)};height:100%;box-sizing:border-box;padding:${mm(X.gPt)} 2.2mm ${mm(X.gPb)}"><div style="display:flex;align-items:flex-end;${rs};min-width:0"><span style="${labG}">${lab1}</span><div style="${ln}"></div></div><div style="display:flex;align-items:flex-end;${rs};min-width:0"><span style="${labG}">${lab2}</span><div style="${ln}"></div></div></div>`; }, endL = en ? XL : XL + XW - gw, startL = en ? XL + XW - gw : XL, lefts = X.graderPos === 'center' && nb === 1 ? [XL + (XW - gw) / 2] : X.graderPos === 'start' ? (nb === 2 ? [startL, endL] : [startL]) : (nb === 2 ? [endL, startL] : [endL]);
        [[T.gr, T.sg], [T.rv, T.sg]].slice(0, nb).forEach((lb, i) => { h += `<div data-omr-x style="position:absolute;left:${mm(lefts[i])};width:${mm(gw)};top:${mm(st.y)};height:${mm(st.h)};box-sizing:border-box;border:0.3mm solid #b9c9de;border-radius:1.8mm;direction:${dir}">${cell(lb[0], lb[1])}</div>`; }); return; }
      if (st.k === 'hand') { const sh = Math.min(9.5, Math.max(4.5, st.h - 2.4)), seat = X.seat ? `<div style="display:flex;align-items:flex-end;gap:0.8mm;height:100%"><span style="${labH}">${T.seat}</span>${Array.from({ length: X.seatN }, () => `<i style="display:block;width:${mm(sh * 0.744)};height:${mm(sh)};border:0.3mm solid #082B5A;border-radius:1mm;box-sizing:border-box"></i>`).join('')}</div>` : '';
        h += row(st.y, st.h, `<div style="display:flex;align-items:flex-end;${X.hW ? 'flex:none;width:' + mm(X.hW) : 'flex:1'};min-width:0;height:100%"><span style="${labH}">${T.hand}</span><div style="${ln}"></div></div>${seat}`, `justify-content:${JC}`); }
      else { const f = (a, b) => `<div style="display:flex;align-items:flex-end;flex:1;min-width:0;height:100%"><span style="${labG}">${a}</span><div style="${ln};flex:1.2"></div></div><div style="display:flex;align-items:flex-end;flex:.8;min-width:0;height:100%"><span style="${labG}">${b}</span><div style="${ln}"></div></div>`;
        h += row(st.y, st.h, f(T.gr, T.sg) + (X.rev ? `<div style="width:2mm"></div>` + f(T.rv, T.sg) : ''), `padding:${mm(X.gPt)} 0 ${mm(X.gPb)};align-items:${{ top: 'flex-start', center: 'center' }[X.gAl] || 'flex-end'}`); } });
    if (pl.qt) { const q = pl.qt, en2 = en, L = en2 ? ['A', 'B', 'C', 'D', 'E', 'F'] : ['أ', 'ب', 'ج', 'د', 'هـ', 'و'], num = i => en2 ? String(i) : String(i).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
      h += `<div data-omr-x style="position:absolute;left:${mm(XL + q.x)};top:${mm(q.y)};width:${mm(q.w)};height:${mm(q.h)};overflow:hidden;direction:${dir};text-align:${al};box-sizing:border-box;font-size:${q.fs}pt;line-height:1.38;column-count:${q.cols};column-gap:3mm;color:#082B5A">${X.qt.map((qq, i) => `<div style="break-inside:avoid;margin-bottom:0.55em"><b>${num(X.qtFrom + i)})</b> ${escX(qq.b)}${(qq.o || []).length ? `<div style="font-size:${(q.fs * 0.93).toFixed(2)}pt;color:#33466b">${qq.o.map((t, k) => `<span style="white-space:nowrap">${L[k] || k + 1}) ${escX(t)}</span>`).join(' &nbsp; ')}</div>` : ''}</div>`).join('')}</div>`; }
    if (pl.img) { const g = pl.img; g.cells.forEach(c => { const x = en ? c.x : g.w - c.x - c.w; h += `<img data-omr-x alt="" src="${X.img[c.i].u}" style="position:absolute;left:${mm(XL + g.x + x)};top:${mm(g.y + c.y)};width:${mm(c.w)};height:${mm(c.h)};object-fit:contain;box-sizing:border-box;border:0.2mm solid #d3dcea;background:#fff">`; }); }
    if (pl.nt) { const n = pl.nt; h += `<div data-omr-x style="position:absolute;left:${mm(XL + n.x)};top:${mm(n.y)};width:${mm(n.w)};height:${mm(n.h)};box-sizing:border-box;border:0.3mm solid #b9c9de;border-radius:1.8mm;direction:${dir};overflow:hidden;${X.nt.lines ? `background:repeating-linear-gradient(to bottom,transparent 0,transparent 6.4mm,#dbe4f0 6.4mm,#dbe4f0 6.7mm);background-position:0 7.4mm;` : ''}"><div style="font-size:7.2pt;font-weight:800;color:#5b6b82;padding:0.6mm 2mm;text-align:${al}">${escX(X.nt.label || T.nt)}</div></div>`; }
    return h; }

  // صفحة ورقة واحدة
  // التحكم في شكل الأرقام داخل نصوص الورقة: ar = ٠١٢٣ ، en = 0123 بخط لاتيني حقيقي (الخط الأساسي يرسم اللاتينية بأشكال عربية)، '' = كما هو
  // يُعالَج النص الظاهر فقط (لا الوسوم ولا الأنماط ولا الكيانات)، وما عليه data-keep (رقم الباركود) يبقى لاتينياً دائماً
  const LAT = "font-family:'Myriad Pro',Arial,sans-serif";
  function applyNums(html, mode) {
    if (mode !== 'ar' && mode !== 'en') return html;
    const AD = '٠١٢٣٤٥٦٧٨٩', toAr = t => t.replace(/[0-9]/g, d => AD[d]), toEn = t => t.replace(/[٠-٩]/g, d => AD.indexOf(d)).replace(/\d+(?:[.:\/,]\d+)*/g, v => `<span style="${LAT}">${v}</span>`);
    return html.replace(/(<[^<>]*>)([^<>]+)/g, (all, tag, txt) => /data-keep/.test(tag) ? all : tag + txt.split(/(&#?\w+;)/).map((p, i) => i % 2 ? p : (mode === 'ar' ? toAr(p) : toEn(p))).join(''));
  }
  function sheetHTML(o) {
    const sp = o.spec ? norm(o.spec) : norm(o.nq, o.no), L = layout(sp), bits = encode(o.idx || 0, o.model || 0), en = sp.dir === 'ltr', nid = String(o.nid || '').replace(/\D/g, '');
    const T = en ? { name: 'Name', cls: 'Class', model: 'Model', seat: 'Seat', ins: 'Shade one bubble per question completely with a dark pen or pencil. Do not mark the black squares or the barcode.' + (sp.qs.some(q => q.teacher) ? ' The grey section is for the teacher only.' : '') }
      : { name: 'الاسم', cls: 'الفصل', model: 'نموذج', seat: 'الجلوس', ins: 'ظلّل دائرة واحدة لكل سؤال تظليلاً كاملاً بقلم رصاص أو أزرق داكن. لا تكتب على المربعات السوداء أو الباركود.' + (sp.qs.some(q => q.teacher) ? ' القسم الرمادي خاص بالمعلم.' : '') };
    const mm = v => v.toFixed(2) + 'mm', dir = en ? 'ltr' : 'rtl', box = 'border:0.35mm solid #082B5A;border-radius:1.6mm;padding:0 2.5mm;height:6.4mm;line-height:6mm;white-space:nowrap;overflow:hidden';
    let h = `<div class="omr-page" dir="${dir}" style="${en ? "font-family:'Myriad Pro',Arial,'GE SS Two',sans-serif" : ''}">`;
    MARKS.forEach(([x, y]) => { h += `<div data-omr-mark style="position:absolute;left:${mm(x)};top:${mm(y)};width:${mm(MK)};height:${mm(MK)};box-sizing:border-box;border:${mm(MK / 2)} solid #000;background:#000;-webkit-print-color-adjust:exact;print-color-adjust:exact"></div>`; });
    // الترويسة: الاختبار والمادة والفصل الدراسي في سطرين + الشعار
    h += `<div style="position:absolute;right:22mm;left:22mm;top:11mm;height:12mm;display:flex;align-items:center;justify-content:space-between;gap:4mm;direction:${dir}"><div style="min-width:0"><div style="font-size:13pt;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${o.title}</div><div style="font-size:8.5pt;color:#005499;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${o.sub || ''}</div></div>${o.noLogo ? '' : '<img src="assets/logo.svg" style="height:11mm;flex:none">'}</div>`;
    // بيانات الطالب في سطر واحد
    h += `<div style="position:absolute;right:22mm;left:22mm;top:25.5mm;display:flex;gap:2.5mm;direction:${dir};font-size:9.5pt"><div style="flex:2.4;${box}">${T.name}: <b>${o.name || ''}</b></div><div style="flex:1;${box}">${T.cls}: <b>${o.cls || ''}</b></div>${o.seat ? `<div style="flex:1.3;${box}">${T.seat}: <b>${o.seat}</b></div>` : ''}<div style="width:20mm;${box};text-align:center">${T.model} <b>${o.modelName || 'A'}</b></div></div>`;
    // شريط التعريف + باركود رقم الهوية
    bits.forEach((b, i) => { const [x, y] = [ID_X0 + i * ID_STEP, ID_Y]; h += `<div style="position:absolute;left:${mm(x)};top:${mm(y)};width:${mm(ID_S)};height:${mm(ID_S)};box-sizing:border-box;border:0.3mm solid #000;${b ? 'background:#000' : ''}"></div>`; });
    h += `<div style="position:absolute;left:${mm(ABS_X)};top:${mm(ABS_Y)};width:${mm(ABS_S)};height:${mm(ABS_S)};box-sizing:border-box;border:0.3mm solid #333;border-radius:50%;${o.absent ? 'background:#000' : ''}"></div><div style="position:absolute;left:${mm(ABS_X - 3)};top:${mm(ABS_Y + ABS_S + 0.3)};width:${mm(ABS_S + 6)};text-align:center;font-size:5.6pt;color:#333;white-space:nowrap">${en ? 'Absent' : 'غائب'}</div>`;
    if (nid) h += `<div style="position:absolute;left:${mm(BC_X0)};top:${mm(BC_Y)};width:${mm(BC_W)}">${barcodeSVG(nid)}<div data-keep style="font:700 7pt/1.15 Arial,sans-serif;letter-spacing:1.2pt;text-align:center;direction:ltr;margin-top:0.4mm">${nid}</div></div>`;
    else h += `<div style="position:absolute;left:${mm(BC_X0)};top:${mm(BC_Y)};width:${mm(BC_W)};height:${mm(BC_H + 2.6)};box-sizing:border-box;border:0.3mm dashed #9aa8bc;border-radius:1.2mm;font-size:7pt;color:#6b7aa3;text-align:center;line-height:${mm(BC_H + 2.2)};direction:${dir}">${en ? 'Write your name above — the teacher links this sheet' : 'ورقة احتياطية — اكتب اسمك أعلاه ويربطها المعلم'}</div>`;
    if (!o.noIns) h += `<div style="position:absolute;right:22mm;left:22mm;top:44.2mm;font-size:6.6pt;color:#555;direction:${dir};text-align:${en ? 'left' : 'right'};white-space:nowrap;overflow:hidden">${T.ins}${o.legend ? ` <b style="color:#082B5A">${o.legend}</b>` : ''}</div>`;
    // عناوين الكتل
    const ORD = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر'];
    const TN = en ? { mcq: 'Multiple choice — shade the correct letter', tf: 'True / False — T = True, F = False', match: 'Matching — shade the letter of the matching item', essay: 'Essay / written — TEACHER ONLY: shade the mark awarded' }
      : { mcq: 'اختيار من متعدد — ظلّل حرف الإجابة الصحيحة', tf: 'صح وخطأ — ص = صح، خ = خطأ', match: 'مزاوجة — ظلّل حرف العبارة المناسبة', essay: 'مقالي / إكمال — خاص بالمعلم: يظلل الدرجة المستحقة' };
    const TS = en ? { mcq: 'Multiple choice', tf: 'True / False (T/F)', match: 'Matching', essay: 'Essay — teacher only' } : { mcq: 'اختيار من متعدد', tf: 'صح وخطأ (ص / خ)', match: 'مزاوجة', essay: 'مقالي — للمعلم' };
    const qNo = {}; let k = 0; sp.qs.forEach((Q, q) => { if (!(Q.part in qNo)) qNo[Q.part] = k++; });
    const SC = { mcq: { bd: '#8db3dc', bg: '#f5f9fe', hd: '#dbeafa', tx: '#082B5A', ac: '#005499' }, tf: { bd: '#8fcca9', bg: '#f4fbf7', hd: '#d6efe0', tx: '#14663c', ac: '#2E8B57' }, match: { bd: '#bba8e2', bg: '#f9f6fe', hd: '#e7ddf8', tx: '#4b2e8a', ac: '#6d4aa8' } };
    L.heads.forEach(hd => { const no = qNo[hd.part], sc = hd.teacher ? null : (SC[hd.type || 'mcq'] || SC.mcq); h += `<div style="position:absolute;left:${mm(hd.x0 - 2.2)};top:${mm(hd.y - 0.7)};width:${mm(hd.w + 4.4)};height:${mm(hd.h + 0.8)};box-sizing:border-box;border:${hd.teacher ? '0.3mm dashed #8a97a8' : '0.45mm solid ' + sc.bd};border-radius:1.8mm;background:${hd.teacher ? '#f3f5f8' : sc.bg}"></div>`;
      if (!hd.nohead) h += `<div style="position:absolute;left:${mm(hd.x0)};top:${mm(hd.y)};width:${mm(hd.w)};height:3.9mm;box-sizing:border-box;border-bottom:0.3mm solid ${hd.teacher ? '#8a97a8' : (SC[hd.type || 'mcq'] || SC.mcq).ac};${hd.teacher ? '' : 'background:' + (SC[hd.type || 'mcq'] || SC.mcq).hd + ';border-radius:1.2mm 1.2mm 0 0;padding:0 1.2mm;'}direction:${dir};text-align:${en ? 'left' : 'right'};font-size:7.4pt;font-weight:800;color:${hd.teacher ? '#5b6b82' : (SC[hd.type || 'mcq'] || SC.mcq).tx};line-height:3.6mm;white-space:nowrap;overflow:hidden">${en ? 'Question ' + (no + 1) : 'السؤال ' + (ORD[no] || no + 1)}: <span style="font-weight:600">${hd.title ? hd.title + (hd.teacher ? (en ? ' — teacher only' : ' — خاص بالمعلم') : '') : (hd.w < 95 ? TS[hd.type || 'mcq'] : TN[hd.type || 'mcq'])}</span> <span style="color:#6b7aa3;font-weight:600">(${hd.n})</span></div>`; });
    const SEPC = { z: 'background:#eef4fb', hl: 'background:#d3dcea', ha: 'background:#a9bad3', vl: 'background:#d3dcea', va: 'background:#a9bad3' };
    L.seps.forEach(s => { h += `<div data-omr-sep style="position:absolute;left:${mm(s.x)};top:${mm(s.y)};width:${mm(s.w)};height:${mm(s.h)};${SEPC[s.k]};${s.k === 'z' ? 'border-radius:1mm;' : ''}"></div>`; });
    const RB = L.R, nolab = !!(sp.g && sp.g.nolab);
    for (let q = 0; q < sp.qs.length; q++) {
      const Q = sp.qs[q], [nx, ny] = L.num(q);
      if (Q.teacher && L.vert[q]) { const [, y2] = L.pos(q, Q.n - 1); h += `<div style="position:absolute;left:${mm(nx - 3.5)};top:${mm(ny - 2.7)};width:7mm;height:${mm(y2 + RB + 0.9 - (ny - 2.7))};box-sizing:border-box;background:#e9ecf1;border:0.22mm dashed #8a97a8;border-radius:1.2mm"></div>`; }
      else if (Q.teacher) { const [x1] = L.pos(q, 0), [x2] = L.pos(q, Q.n - 1), a = Math.min(nx - 4, x1 - RB - 0.8, x2 - RB - 0.8), b = Math.max(nx + 4, x1 + RB + 0.8, x2 + RB + 0.8); h += `<div style="position:absolute;left:${mm(a)};top:${mm(ny - 2.95)};width:${mm(b - a)};height:5.9mm;box-sizing:border-box;background:#e9ecf1;border:0.22mm dashed #8a97a8;border-radius:1.2mm"></div>`; }
      h += `<div style="position:absolute;left:${mm(nx - 4)};top:${mm(ny - 2.3)};width:8mm;text-align:center;font-size:8.2pt;font-weight:800">${L.local[q]}</div>`;
      for (let j = 0; j < Q.n; j++) { const [x, y] = L.pos(q, j), f = o.fill && o.fill[q] === j; h += `<div style="position:absolute;left:${mm(x - RB)};top:${mm(y - RB)};width:${mm(2 * RB)};height:${mm(2 * RB)};box-sizing:border-box;border:0.28mm solid #333;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:${(6.3 * RB / R).toFixed(2)}pt;font-weight:800;line-height:1;color:#5b6678;${Q.teacher ? 'direction:ltr;unicode-bidi:isolate;' : ''}${f ? 'background:#111' : ''}">${f || (nolab && !Q.teacher) ? '' : (Q.lab[j] || '')}</div>`; }
    }
    if (o.spec && !o.noX) h += xHTML(o.spec, en);
    h += `<div style="position:absolute;bottom:11mm;left:22mm;right:22mm;text-align:center;font-size:7pt;color:#777">${o.foot || ''}</div></div>`;
    return applyNums(h, (o.spec && o.spec.h && o.spec.h.num) || o.num || '');
  }
  const PAGE_CSS = `@page{size:A4 portrait;margin:0}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}body{margin:0;font-family:'GE SS Two','Myriad Pro',sans-serif;color:#082B5A}.omr-page{position:relative;width:210mm;height:297mm;overflow:hidden;page-break-after:always;break-after:page;background:#fff}`;

  // ---------- القراءة ----------
  function solve8(A, b) { const n = 8, M = A.map((r, i) => [...r, b[i]]); for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r; [M[c], M[p]] = [M[p], M[c]]; const d = M[c][c]; if (Math.abs(d) < 1e-12) return null; for (let k = c; k <= n; k++) M[c][k] /= d; for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; } } return M.map(r => r[n]); }
  function homography(src, dst) { const A = [], b = []; for (let i = 0; i < 4; i++) { const [x, y] = src[i], [u, v] = dst[i]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u); A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v); } const h = solve8(A, b); if (!h) return null; return (x, y) => { const w = h[6] * x + h[7] * y + 1; return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w]; }; }
  function otsu(g) { const hist = new Array(256).fill(0); for (const v of g) hist[v]++; let sum = 0; for (let i = 0; i < 256; i++) sum += i * hist[i]; let sB = 0, wB = 0, best = 0, th = 128; const tot = g.length; for (let t = 0; t < 256; t++) { wB += hist[t]; if (!wB) continue; const wF = tot - wB; if (!wF) break; sB += t * hist[t]; const mB = sB / wB, mF = (sum - sB) / wF, v = wB * wF * (mB - mF) ** 2; if (v > best) { best = v; th = t; } } return th; }
  // قراءة الباركود من الصورة الأصلية: كل حرف في خلية معروفة العرض، فنقيس داخلها عرض الأشرطة والفراغات
  // قراءة احتياطية للباركود بالتتابع الفعلي للأشرطة (لا بخلايا ثابتة): تتحمل إزاحة الصفحة وتمويه الماسح وسماكة الحبر.
  // نأخذ متوسط عدة صفوف، ونحدّد العتبة من التوزيع، ثم نقسّم إلى أشرطة ونختار الثلاثة الأعرض في كل حرف (قاعدة Code 39).
  function readBarcodeRuns(cv, Hs) {
    try {
      const ctx = cv.getContext('2d', { willReadFrequently: true }), S = 2600, X0 = BC_X0 - 2.5, X1 = BC_X1 + 2.5, ROWS = 9;
      const pts = []; for (let r = 0; r < ROWS; r++) { const ym = BC_Y + BC_H * (0.22 + 0.56 * r / (ROWS - 1)); for (let s = 0; s < S; s++) pts.push(Hs(X0 + (X1 - X0) * (s + 0.5) / S, ym)); }
      let mnx = 1e9, mxx = -1e9, mny = 1e9, mxy = -1e9; for (const [u, v] of pts) { if (u < mnx) mnx = u; if (u > mxx) mxx = u; if (v < mny) mny = v; if (v > mxy) mxy = v; }
      const bx = Math.max(0, Math.floor(mnx) - 3), by = Math.max(0, Math.floor(mny) - 3), bw = Math.min(cv.width - bx, Math.ceil(mxx - mnx) + 7), bh = Math.min(cv.height - by, Math.ceil(mxy - mny) + 7); if (bw < 60 || bh < 3) return null;
      const d = ctx.getImageData(bx, by, bw, bh).data, G = (u, v) => { const x = u - bx - 0.5, y = v - by - 0.5, x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0; const q = (xx, yy) => { xx = Math.min(bw - 1, Math.max(0, xx)); yy = Math.min(bh - 1, Math.max(0, yy)); const i = (yy * bw + xx) * 4; return d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114; }; return (q(x0, y0) * (1 - fx) + q(x0 + 1, y0) * fx) * (1 - fy) + (q(x0, y0 + 1) * (1 - fx) + q(x0 + 1, y0 + 1) * fx) * fy; };
      const prof = new Float64Array(S); for (let r = 0; r < ROWS; r++) for (let s = 0; s < S; s++) { const [u, v] = pts[r * S + s]; prof[s] += G(u, v) / ROWS; }
      const sm = new Float64Array(S); for (let s = 0; s < S; s++) { let a = 0, n = 0; for (let k = -2; k <= 2; k++) { const j = s + k; if (j >= 0 && j < S) { a += prof[j]; n++; } } sm[s] = a / n; }
      const sorted = Array.from(sm).sort((a, b) => a - b), lo = sorted[Math.floor(S * 0.04)], hi = sorted[Math.floor(S * 0.96)]; if (hi - lo < 40) return null;
      for (const f of [0.5, 0.42, 0.58, 0.35, 0.65]) {
        const th = lo + (hi - lo) * f, runs = []; let cur = sm[0] < th ? 1 : 0, n = 0; for (let s = 0; s < S; s++) { const v = sm[s] < th ? 1 : 0; if (v === cur) n++; else { runs.push([cur, n]); cur = v; n = 1; } } runs.push([cur, n]);
        while (runs.length && runs[0][0] === 0) runs.shift(); while (runs.length && runs[runs.length - 1][0] === 0) runs.pop();
        const w = runs.map(r => r[1]); let i = 0, out = ''; const chars = BC_N + 2;
        for (let c = 0; c < chars; c++) { const el = w.slice(i, i + 9); if (el.length < 9) { out = null; break; } const idx = el.map((x, k) => [x, k]).sort((a, b) => b[0] - a[0]).slice(0, 3).map(a => a[1]); const pat = el.map((_, k) => idx.includes(k) ? '1' : '0').join(''); const ch = C39R[pat]; if (!ch) { out = null; break; } out += ch; i += 9; if (c < chars - 1) i += 1; }
        if (out && out[0] === '*' && out[out.length - 1] === '*' && /^\d{10}$/.test(out.slice(1, -1)) && i >= w.length - 1) return out.slice(1, -1);
      }
    } catch (_) {}
    return null;
  }
  function readBarcode(cv, Hs, th) { return readBarcodeA(cv, Hs, th) || readBarcodeRuns(cv, Hs); }
  function readBarcodeA(cv, Hs, th) {
    try {
      const X0 = BC_X0 - 1, X1 = BC_X1 + 1, Ya = BC_Y + 1, Yb = BC_Y + BC_H - 1; const [ua, va] = Hs(X0, Ya), [ub, vb] = Hs(X1, Yb);
      const bx = Math.max(0, Math.floor(Math.min(ua, ub)) - 4), by = Math.max(0, Math.floor(Math.min(va, vb)) - 4), bw = Math.min(cv.width - bx, Math.ceil(Math.abs(ub - ua)) + 8), bh = Math.min(cv.height - by, Math.ceil(Math.abs(vb - va)) + 8);
      if (bw < 40 || bh < 4) return null;
      const d = cv.getContext('2d', { willReadFrequently: true }).getImageData(bx, by, bw, bh).data; if (th === null || th === undefined) { const gg = new Uint8Array(bw * bh); for (let i = 0; i < bw * bh; i++) gg[i] = (d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114) | 0; th = Math.min(otsu(gg), 190); } const gv = (x, y) => { const xx = Math.round(x) - bx, yy = Math.round(y) - by; if (xx < 0 || yy < 0 || xx >= bw || yy >= bh) return 255; const i = (yy * bw + xx) * 4; return d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114; };
      for (const yf of [0.5, 0.35, 0.65, 0.25, 0.75]) {
        const ym = BC_Y + BC_H * yf; let out = '', ok = true;
        for (let c = 0; c < BC_N + 2 && ok; c++) {
          const cx0 = BC_X0 + c * BC_CELL, S = 160, row = []; for (let s = 0; s < S; s++) { const [u, v] = Hs(cx0 + (s + 0.5) * BC_CELL / S, ym); row.push(gv(u, v) < th ? 1 : 0); }
          const runs = []; let cur = row[0], n = 0; for (const v of row) { if (v === cur) n++; else { runs.push([cur, n]); cur = v; n = 1; } } runs.push([cur, n]);
          while (runs.length && runs[0][0] === 0) runs.shift(); const el = runs.slice(0, 9);
          if (el.length < 9) { ok = false; break; }
          const unit = S / BC_CELL, cut = unit * (BC_NAR + BC_WID) / 2, pat = el.map(([, len]) => len > cut ? '1' : '0').join('');
          const ch = C39R[pat]; if (!ch) { ok = false; break; } out += ch;
        }
        if (ok && out[0] === '*' && out[out.length - 1] === '*') return out.slice(1, -1);
      }
    } catch (_) {}
    return null;
  }
  // القراءة: تطبيع الإضاءة محلياً (ظلال الجوال)، اكتشاف علامات الزوايا في أي مكان من الصورة وبأي دوران (٠/٩٠/١٨٠/٢٧٠ وميل)،
  // ثم تجربة ترتيبات الزوايا حتى يُفك شريط التعريف، وقياس التظليل نسبةً إلى خلفية الورقة نفسها مع درجة ثقة لكل سؤال.
  // الجديد: (١) محاذاة دقيقة بمطابقة إطارات الدوائر المطبوعة (تتحمل التمويه وضعف الزوايا)، (٢) استنتاج الزاوية الرابعة من ثلاث،
  // (٣) بحث بإطار الصفحة كاملة عند فقد العلامات، (٤) محاولات تلقائية بعدة دقّات، (٥) تقدير الزوايا لأداة التحديد اليدوي.
  function readOne(cv, opt) {
    opt = opt || {}; const KB = opt.kb || 0.72, SPEC = opt.spec || null;
    const TW = opt.tw || Math.min(1600, Math.max(1100, cv.width)), sc = TW / cv.width, w = TW, h = Math.round(cv.height * sc);
    const c2 = document.createElement('canvas'); c2.width = w; c2.height = h; const x2 = c2.getContext('2d', { willReadFrequently: true }); x2.fillStyle = '#fff'; x2.fillRect(0, 0, w, h); x2.drawImage(cv, 0, 0, w, h);
    const d = x2.getImageData(0, 0, w, h).data, g = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) g[i] = (d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114) | 0;
    // متوسط محلي بصورة تكاملية (نافذة ≈ ٤٪ من العرض) ← بكسل داكن إذا كان أغمق من محيطه بوضوح
    const S = new Float64Array((w + 1) * (h + 1)); for (let y = 0; y < h; y++) { let row = 0; for (let x = 0; x < w; x++) { row += g[y * w + x]; S[(y + 1) * (w + 1) + x + 1] = S[y * (w + 1) + x + 1] + row; } }
    const rad = Math.max(12, Math.round(w * 0.04)), mean = (x, y) => { const x0 = Math.max(0, x - rad), y0 = Math.max(0, y - rad), x1 = Math.min(w, x + rad + 1), y1 = Math.min(h, y + rad + 1); return (S[y1 * (w + 1) + x1] - S[y0 * (w + 1) + x1] - S[y1 * (w + 1) + x0] + S[y0 * (w + 1) + x0]) / ((x1 - x0) * (y1 - y0)); };
    const gth = Math.min(otsu(g), 175), bin = new Uint8Array(w * h), bg = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, m = mean(x, y); bg[i] = Math.min(255, m); bin[i] = (g[i] < m * KB && g[i] < 215) || g[i] < Math.min(gth, 90) ? 1 : 0; }
    // علامات الزوايا: مكونات متصلة مربعة ممتلئة (الكبيرة جداً — خلفية أو ظل — تُستبعد)
    const cand = [], seen = new Uint8Array(w * h), minA = w * h * 0.00008, maxA = w * h * 0.012, cap = maxA * 4;
    for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const i0 = y * w + x; if (!bin[i0] || seen[i0]) continue;
      const st = [i0]; seen[i0] = 1; let n = 0, sx = 0, sy = 0, mnx = x, mxx = x, mny = y, mxy = y, big = false;
      while (st.length) { const j = st.pop(), jx = j % w, jy = (j / w) | 0; n++; sx += jx; sy += jy; if (jx < mnx) mnx = jx; if (jx > mxx) mxx = jx; if (jy < mny) mny = jy; if (jy > mxy) mxy = jy; if (n > cap) { big = true; }
        if (!big) { if (jx > 0 && !seen[j - 1] && bin[j - 1]) { seen[j - 1] = 1; st.push(j - 1); } if (jx < w - 1 && !seen[j + 1] && bin[j + 1]) { seen[j + 1] = 1; st.push(j + 1); } if (jy > 0 && !seen[j - w] && bin[j - w]) { seen[j - w] = 1; st.push(j - w); } if (jy < h - 1 && !seen[j + w] && bin[j + w]) { seen[j + w] = 1; st.push(j + w); } } }
      if (big || n < minA || n > maxA) continue; const bw = mxx - mnx + 1, bh = mxy - mny + 1, ar = bw / bh, fill = n / (bw * bh);
      if (ar > 0.55 && ar < 1.8 && fill > 0.55) cand.push({ x: sx / n, y: sy / n, n, fill, side: Math.sqrt(n) }); }
    const MAN = opt.corners && opt.corners.length === 4 ? opt.corners.map(p => ({ x: p[0] * sc, y: p[1] * sc })) : null; // زوايا حددها المستخدم يدوياً: أعلى-يسار، أعلى-يمين، أسفل-يمين، أسفل-يسار
    const RAT = (MC[3][1] - MC[0][1]) / (MC[1][0] - MC[0][0]);
    const pxOf = H2 => { const a = H2(MC[0][0], MC[0][1]), b = H2(MC[1][0], MC[1][1]); return Math.hypot(b[0] - a[0], b[1] - a[1]) / (MC[1][0] - MC[0][0]); };
    // نسبة الظلام داخل دائرة: البكسل الداكن نسبةً لخلفيته المحلية
    const sampleRaw = (H, x, y, rmm, px) => { const [u, v] = H(x, y), r = rmm * px; let dark = 0, tot = 0, sum = 0; for (let yy = Math.round(v - r); yy <= Math.round(v + r); yy++) for (let xx = Math.round(u - r); xx <= Math.round(u + r); xx++) { if ((xx - u) ** 2 + (yy - v) ** 2 > r * r || xx < 0 || yy < 0 || xx >= w || yy >= h) continue; const i = yy * w + xx; tot++; const rel = g[i] / Math.max(40, bg[i]); dark += rel < KB ? 1 : 0; sum += Math.max(0, 1 - rel); } return tot ? { f: dark / tot, s: sum / tot } : { f: 0, s: 0 }; };
    // ---- محاذاة بمطابقة إطارات الدوائر المطبوعة ----
    const dk = (u, v) => { const x0 = Math.round(u), y0 = Math.round(v); if (x0 < 1 || y0 < 1 || x0 >= w - 1 || y0 >= h - 1) return null; let s = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const k = (y0 + j) * w + x0 + i; s += 1 - Math.min(1.2, g[k] / Math.max(40, bg[k])); } return s / 9; };
    const AN = 12, CSN = Array.from({ length: AN }, (_, t) => [Math.cos(2 * Math.PI * t / AN), Math.sin(2 * Math.PI * t / AN)]);
    const bev = (Hf, x, y, Rm) => { let a = 0, b = 0, n = 0; for (const [c, s] of CSN) { const p = dk(...Hf(x + c * Rm, y + s * Rm)), q = dk(...Hf(x + c * Rm * 1.3, y + s * Rm * 1.3)); if (p == null || q == null) continue; a += p; b += q; n++; } return n >= AN * 0.6 ? (a - b) / n : 0; };
    const xform = (Hb, p) => { const cs = Math.cos(p.rot), sn = Math.sin(p.rot); return (x, y) => { const X = (x - W / 2) * p.sx, Y = (y - H / 2) * p.sy; return Hb(X * cs - Y * sn + W / 2 + p.dx, X * sn + Y * cs + H / 2 + p.dy); }; };
    const P0 = { dx: 0, dy: 0, sx: 1, sy: 1, rot: 0 };
    const samplePts = L => { const out = [], nq = L.qs.length, stp = Math.max(1, Math.ceil(nq / 26)); for (let q = 0; q < nq; q += stp) { const n = L.qs[q].n; (n > 2 ? [0, n - 1] : [0, 1]).forEach(k => out.push(L.pos(q, k))); } return out; };
    const objOf = (Hb, pts, Rm) => p => { const Hf = xform(Hb, p); let s = 0; for (const [x, y] of pts) s += bev(Hf, x, y, Rm); return s / pts.length; };
    const descend = (obj, p0, steps) => { let p = { ...p0 }, best = obj(p); for (const lv of steps) { let imp = true, it = 0; while (imp && it++ < 6) { imp = false; for (const key of ['dx', 'dy', 'sx', 'sy', 'rot']) for (const sg of [-1, 1]) { const q = { ...p }; q[key] += sg * lv[key]; const v = obj(q); if (v > best + 1e-4) { best = v; p = q; imp = true; } } } } return { p, best }; };
    const STEPS = [{ dx: 1.2, dy: 1.2, sx: 0.012, sy: 0.012, rot: 0.012 }, { dx: 0.6, dy: 0.6, sx: 0.006, sy: 0.006, rot: 0.006 }, { dx: 0.3, dy: 0.3, sx: 0.003, sy: 0.003, rot: 0.003 }];
    // درجة الاتساق الهندسي: نسبة الدوائر التي يزيد إطارها المطبوع عن موضع «فارغ» مزاح عنها (مقارنة مزدوجة تتجاوز ضعف التباين العام)
    const ringOf = (Hf, pts, Rm) => { let ok = 0, n = 0, ea = 0; pts.forEach(([x, y], i) => { const sgn = i % 2 ? -1 : 1, a = bev(Hf, x, y, Rm), b = bev(Hf, x + 3.2 * sgn, y + 3.25 * sgn, Rm); n++; ea += a; if (a - b > 0.02) ok++; }); return { ring: n ? ok / n : 0, ev: n ? ea / n : 0 }; };
    const stripAt = (H2, px) => { const fs = Array.from({ length: ID_BITS }, (_, b) => sampleRaw(H2, ...idPos(b), ID_S * 0.32, px).f), bits = fs.map(f => f > 0.5 ? 1 : 0), idv = decode(bits), clean = fs.filter(f => f <= 0.3 || f >= 0.7).length;
      // إطار كل خانة تعريف بيضاء مطبوع (الحافة أغمق من المركز) — أو الخانة سوداء
      const frames = fs.filter((f, b) => { if (f > 0.5) return true; const [cx, cy] = idPos(b), e0 = sampleRaw(H2, cx - ID_S / 2 + 0.15, cy, 0.35, px).f; return e0 > 0.12; }).length; return { idv, clean, frames }; };
    // كثافة الأشرطة السوداء في موضع الباركود: تفصل بين الاتجاهات المتماثلة (شبكة الدوائر دورية فلا تكفي لتمييز دوران ١٨٠°)
    const bcDen = (H2) => { let dark = 0, tot = 0; for (let i = 0; i < 26; i++) for (let j = 0; j < 4; j++) { const [u, v] = H2(BC_X0 + (i + 0.5) * BC_W / 26, BC_Y + (j + 0.5) * BC_H / 4), r = dk(u, v); if (r == null) continue; tot++; if (r > 0.22) dark++; } return tot ? dark / tot : 0; };
    const fbs = []; let guessH = null;
    const finish = (H2, px, id, mode, extra) => {
        const st = { H: H2, px, spec: null }, Hs = (x, y) => { const [u, v] = st.H(x, y); return [u / sc, v / sc]; };
        const o = { ok: true, id, barcode: null, absent: false, gid: { digits: '', bad: false }, weak: mode === 'weak', soft: mode === 'soft', manual: !!MAN, fallback: !!(extra && extra.fallback), refined: false };
        const refresh = () => { o.barcode = readBarcode(cv, Hs, null); o.gid = { digits: o.barcode || '', bad: false }; o.absent = (() => { const a = sampleRaw(st.H, ...ABS_C, ABS_S * 0.3, st.px); return a.f > 0.55; })(); o.pxmm = st.px / sc; };
        refresh();
        o.toImg = (xmm, ymm) => Hs(xmm, ymm); Object.defineProperty(o, 'H', { get: () => st.H }); o.corners = () => MC.map(([x, y]) => Hs(x, y));
        // خط أساس الورقة: متوسط الدوائر غير المظللة يُحسب عند القراءة
        o.read = (a, b) => { const L = layout(a, b), nq = L.qs.length, raw = [], key = a;
          const pts = samplePts(L), Rm = L.R;
          if (st.spec !== key) { // محاذاة دقيقة مرة لكل مواصفة: تصحّح انحراف مراكز العلامات الناتج عن التمويه أو النقر اليدوي غير الدقيق
            const Hb = st.H0 || (st.H0 = st.H), obj = objOf(Hb, pts, Rm), base = obj(P0), res = descend(obj, P0, STEPS);
            if (res.best > base + 0.004) { st.H = xform(Hb, res.p); st.px = pxOf(st.H); o.refined = true; } else st.H = Hb; st.px = pxOf(st.H); st.spec = key;
            refresh();
            // بعد المحاذاة: أعد محاولة فك شريط التعريف إن لم يكن سليماً
            if (o.soft || o.weak) { const sa = stripAt(st.H, st.px); if (sa.idv && sa.clean >= 12) { o.id = sa.idv; o.soft = false; o.weak = !(sa.clean === ID_BITS && sa.frames === ID_BITS); } }
          }
          const H2 = st.H, px = st.px;
          for (let q = 0; q < nq; q++) { const f = []; for (let k = 0; k < L.qs[q].n; k++) { const r0 = sampleRaw(H2, ...L.pos(q, k), L.R * 0.62, px); f.push(r0.f * 0.7 + r0.s * 0.9); } raw.push(f); }
          const flat = raw.flat().sort((x, y) => x - y), base = flat[Math.floor(flat.length * 0.35)] || 0, hi = flat[flat.length - 1] || 1;
          const mark = Math.max(0.28, base + Math.max(0.16, (hi - base) * 0.38));
          const ans = [], conf = [], unsure = [], str = [];
          raw.forEach((f) => { const s = f.map((v, k) => [v, k]).sort((x, y) => y[0] - x[0]), m1 = s[0], m2 = s[1] || [0, -1];
            let v, lite = false; if (m1[0] < mark) { lite = m1[0] >= base + 0.07 && m1[0] >= m2[0] * 1.5 + 0.02 && m1[0] >= mark * 0.4; v = lite ? m1[1] : -1; } else if (m2[0] >= mark && m2[0] > m1[0] * 0.72) v = -2; else v = m1[1];
            const c = lite ? 0.35 : v === -1 ? Math.min(1, (mark - m1[0]) / mark + 0.3) : v === -2 ? 0.4 : Math.min(1, (m1[0] - Math.max(m2[0], mark * 0.6)) / Math.max(0.05, m1[0]));
            str.push(v >= 0 ? m1[0] : 0); ans.push(v); conf.push(+c.toFixed(2)); unsure.push(lite || (v !== -2 && (Math.abs(m1[0] - mark) < 0.07 || (m2[0] > base + 0.12 && m2[0] > m1[0] * 0.55) || (v >= 0 && c < 0.5)))); });
          // علامة باهتة مقارنةً بباقي الورقة (وسيط قوة العلامات الواضحة) ← مراجعة بشرية لا اعتماد تلقائي
          const sv = str.filter(x => x > 0).sort((x, y) => x - y), med = sv.length >= 5 ? sv[Math.floor(sv.length / 2)] : 0;
          if (med) str.forEach((x, q) => { if (x > 0 && x < med * 0.55 && ans[q] >= 0) unsure[q] = true; });
          const rg = ringOf(xform(H2, P0), pts, Rm);
          return { ans, conf, unsure, raw, base, mark, ring: rg.ring, ev: rg.ev }; };
        return o;
    };
    // مرشحات رباعية: صارمة أولاً ثم متساهلة، ثم استنتاج الرابعة من ثلاث علامات
    const quadsFrom = (top, lim) => { const quads = [];
      for (let a = 0; a < top.length; a++) for (let b = a + 1; b < top.length; b++) for (let c = b + 1; c < top.length; c++) for (let e = c + 1; e < top.length; e++) {
        const P = [top[a], top[b], top[c], top[e]], cx = P.reduce((s, p) => s + p.x, 0) / 4, cy = P.reduce((s, p) => s + p.y, 0) / 4;
        const o = P.slice().sort((p, q) => Math.atan2(p.y - cy, p.x - cx) - Math.atan2(q.y - cy, q.x - cx)); // ترتيب دائري
        const L = i => Math.hypot(o[(i + 1) % 4].x - o[i].x, o[(i + 1) % 4].y - o[i].y), s = [L(0), L(1), L(2), L(3)];
        const par = Math.abs(s[0] - s[2]) / Math.max(s[0], s[2]) + Math.abs(s[1] - s[3]) / Math.max(s[1], s[3]);
        const r1 = (s[1] + s[3]) / (s[0] + s[2]), ratErr = Math.min(Math.abs(r1 - RAT), Math.abs(1 / r1 - RAT)) / RAT;
        const sides = P.map(p => p.side), szErr = Math.max(...sides) / Math.min(...sides) - 1, span = (s[0] + s[1]) / (w + h);
        const diag = Math.abs(Math.hypot(o[2].x - o[0].x, o[2].y - o[0].y) - Math.hypot(o[3].x - o[1].x, o[3].y - o[1].y)) / Math.hypot(o[2].x - o[0].x, o[2].y - o[0].y);
        if (par > lim.par || ratErr > lim.rat || szErr > lim.sz || span < lim.span) continue;
        // حجم العلامة يناسب المسافة بينها (٨ مم من ١٨٢ مم)
        const expSide = Math.min(s[0] + s[2], s[1] + s[3]) / 2 * (MK / (MC[1][0] - MC[0][0])), sideErr = Math.abs(Math.log(sides.reduce((x, y) => x + y, 0) / 4 / expSide));
        if (sideErr > lim.side) continue;
        quads.push({ o, score: par * 2 + ratErr * 3 + szErr * 0.6 + diag * 2 + sideErr - span * 0.4 + lim.pen });
      } return quads; };
    const infer3 = top => { const quads = [], T = top.slice(0, 9);
      for (let a = 0; a < T.length; a++) for (let b = a + 1; b < T.length; b++) for (let c = b + 1; c < T.length; c++) { const tri = [T[a], T[b], T[c]];
        for (let v = 0; v < 3; v++) { const V = tri[v], p = tri[(v + 1) % 3], q = tri[(v + 2) % 3], ux = p.x - V.x, uy = p.y - V.y, vx = q.x - V.x, vy = q.y - V.y, lu = Math.hypot(ux, uy), lv = Math.hypot(vx, vy); if (!lu || !lv) continue;
          const cos = (ux * vx + uy * vy) / (lu * lv); if (Math.abs(cos) > 0.2) continue; const r1 = lu / lv, ratErr = Math.min(Math.abs(r1 - RAT), Math.abs(1 / r1 - RAT)) / RAT; if (ratErr > 0.3 || (lu + lv) / (w + h) < 0.3) continue;
          const sides = [V, p, q].map(t => t.side), szErr = Math.max(...sides) / Math.min(...sides) - 1; if (szErr > 1.4) continue;
          const F = { x: p.x + q.x - V.x, y: p.y + q.y - V.y, side: V.side, n: V.n, fill: 1 }; if (F.x < -w * 0.05 || F.y < -h * 0.05 || F.x > w * 1.05 || F.y > h * 1.05) continue;
          const P = [V, p, q, F], cx = P.reduce((s, t) => s + t.x, 0) / 4, cy = P.reduce((s, t) => s + t.y, 0) / 4, o = P.slice().sort((m1, m2) => Math.atan2(m1.y - cy, m1.x - cx) - Math.atan2(m2.y - cy, m2.x - cx));
          quads.push({ o, score: 1.4 + ratErr * 3 + szErr * 0.4 + Math.abs(cos) * 2, inferred: true }); } } return quads; };
    const top = cand.sort((a, b) => b.n * b.fill - a.n * a.fill).slice(0, 14);
    let quads = [];
    if (MAN) quads.push({ o: MAN, score: 0 });
    else { if (top.length >= 4) quads = quadsFrom(top, { par: 0.5, rat: 0.35, sz: 1.6, span: 0.25, side: 0.9, pen: 0 }); if (!quads.length && top.length >= 4) quads = quadsFrom(top, { par: 0.9, rat: 0.6, sz: 3.5, span: 0.15, side: 1.5, pen: 0.8 }); if (top.length >= 3) quads = quads.concat(infer3(top)); }
    quads.sort((a, b) => a.score - b.score);
    for (const qd of quads.slice(0, 6)) {
      const pts = qd.o.map(p => [p.x, p.y]);
      // الترتيب الدائري (حسب الزاوية) يعطي: أعلى-يسار، أعلى-يمين، أسفل-يمين، أسفل-يسار لصورة معتدلة؛ نجرّب البدايات الأربع (الدوران) والانعكاس
      for (const rev of MAN ? [false] : [false, true]) for (let st = 0; st < (MAN ? 1 : 4); st++) {
        const seq = [0, 1, 2, 3].map(k => pts[rev ? (st - k + 8) % 4 : (st + k) % 4]); // TL, TR, BR, BL
        const H2 = homography(MC, [seq[0], seq[1], seq[3], seq[2]]); if (!H2) continue;
        const px = pxOf(H2); if (!(px > 0.8)) continue;
        // الضلع العلوي (١٨٢ مم) أقصر من الجانبي (٢٦٩ مم): يستبعد الترتيب المدوَّر ٩٠°
        const top_ = Math.hypot(seq[1][0] - seq[0][0], seq[1][1] - seq[0][1]), side_ = Math.hypot(seq[2][0] - seq[1][0], seq[2][1] - seq[1][1]);
        if (!MAN && Math.abs(side_ / top_ - RAT) / RAT > (qd.inferred ? 0.3 : 0.25)) continue;
        const sa = stripAt(H2, px);
        if (!qd.inferred && sa.idv && sa.clean === ID_BITS && sa.frames === ID_BITS) return finish(H2, px, sa.idv, 'ok');
        fbs.push({ H2, px, idv: sa.idv, clean: sa.clean, frames: sa.frames, inferred: !!qd.inferred, bd: bcDen(H2) });
      }
    }
    // قراءة متسامحة (مسح أبيض وأسود أو إطارات باهتة): رقم تعريف سليم المجموع الاختباري ← تُقبل بعلامة «ثقة منخفضة»؛ وإلا تُقرأ الإجابات ويُحدَّد الطالب والنموذج يدوياً
    const sc2 = x => x.clean + x.frames + (x.idv ? 6 : 0) - (x.inferred ? 3 : 0) + 14 * x.bd, best = fbs.slice().sort((a, b) => sc2(b) - sc2(a))[0];
    if (best) { const strong = best.idv ? best.clean >= 11 : (MAN || best.clean >= 12);
      if (!SPEC) { if (strong) return finish(best.H2, best.px, best.idv || { idx: -1, model: 0 }, best.idv ? 'weak' : 'soft'); }
      else { // مع وجود المواصفات: لا نقبل قراءة ضعيفة إلا إذا طابقت الدوائر المطبوعة مواضعها (وإلا نواصل الاستنتاج من علامتين أو بإطار الصفحة)
        const o = finish(best.H2, best.px, best.idv && strong ? best.idv : { idx: -1, model: 0 }, best.idv && strong ? 'weak' : 'soft'); const rr = o.read(SPEC); if (rr.ring >= 0.6 || MAN) return o; guessH = o; } }
    // علامتان فقط (مثلاً قُصّ أسفل الورقة): نستنتج الورقة كلها بتشابه (دوران + مقياس + إزاحة) من أي زوج متجاور، ونختار الأنسب بمطابقة الدوائر
    if (SPEC && !MAN && cand.length >= 2) { const L = layout(SPEC), pts = samplePts(L), Rm = L.R, pp = pts.filter((_, i) => i % 2 === 0), T = cand.slice().sort((a, b) => b.n * b.fill - a.n * a.fill).slice(0, 10); let bestI = null; const seeds = [];
      for (let a = 0; a < T.length; a++) for (let b = a + 1; b < T.length; b++) for (const [i, j] of [[0, 1], [2, 3], [0, 2], [1, 3]]) for (const [A1, B1] of [[T[a], T[b]], [T[b], T[a]]]) {
        const PA = MC[i], PB = MC[j], dm = Math.hypot(PB[0] - PA[0], PB[1] - PA[1]), di = Math.hypot(B1.x - A1.x, B1.y - A1.y), s = di / dm; if (!(s > w / W * 0.35 && s < w / W * 1.6)) continue;
        const side = s * MK; if (A1.side < side * 0.55 || A1.side > side * 1.7 || B1.side < side * 0.55 || B1.side > side * 1.7) continue;
        const rot = Math.atan2(B1.y - A1.y, B1.x - A1.x) - Math.atan2(PB[1] - PA[1], PB[0] - PA[0]), cs = Math.cos(rot) * s, sn = Math.sin(rot) * s;
        const tx = A1.x - (cs * PA[0] - sn * PA[1]), ty = A1.y - (sn * PA[0] + cs * PA[1]), Hb = (x, y) => [cs * x - sn * y + tx, sn * x + cs * y + ty];
        const ctr = Hb(W / 2, H / 2); if (ctr[0] < -w * 0.2 || ctr[0] > w * 1.2 || ctr[1] < -h * 0.2 || ctr[1] > h * 1.2) continue;
        seeds.push({ Hb, v: objOf(Hb, pp, Rm)(P0) + 0.15 * bcDen(Hb) }); }
      seeds.sort((a, b) => b.v - a.v);
      for (const sd of seeds.slice(0, 4)) { const r = descend(objOf(sd.Hb, pts, Rm), P0, STEPS), Hf = xform(sd.Hb, r.p), bd = bcDen(Hf), v = r.best + 0.15 * bd; if (!bestI || v > bestI.v) bestI = { v, Hf, bd }; }
      if (bestI) { const rg = ringOf(bestI.Hf, pts, Rm), px = pxOf(bestI.Hf), sa = stripAt(bestI.Hf, px), idOk = sa.idv && sa.clean >= 12;
        if (rg.ring >= 0.6 && rg.ev > 0.03 && (bestI.bd >= 0.15 || idOk)) return finish(bestI.Hf, px, idOk ? sa.idv : { idx: -1, model: 0 }, idOk ? 'weak' : 'soft', { fallback: true });
        if (!guessH) guessH = finish(bestI.Hf, px, { idx: -1, model: 0 }, 'soft', { fallback: true }); } }
    // بحث بإطار الصفحة كاملة (عند فقد علامات الزوايا): نفترض أن الصورة هي الصفحة ثم نبحث عن أفضل مطابقة لشبكة الدوائر
    if (SPEC && !MAN) { const L = layout(SPEC), pts = samplePts(L), Rm = L.R; let bestFB = null;
      const base = o_ => { const fr = (x, y) => o_ === 0 ? [x / W, y / H] : o_ === 1 ? [1 - x / W, 1 - y / H] : o_ === 2 ? [1 - y / H, x / W] : [y / H, 1 - x / W];
        return (x, y) => { const [a, b] = fr(x, y); return [a * w, b * h]; }; };
      for (let o_ = 0; o_ < 4; o_++) { const Hb = base(o_); if (o_ >= 2 && Math.abs((w / h) - (H / W)) > 0.35) continue; if (o_ < 2 && Math.abs((w / h) - (W / H)) > 0.35) continue;
        const pxm = pxOf(Hb), pp = pts.filter((_, i) => i % 2 === 0), obj = objOf(Hb, pp, Rm); let seeds = [];
        for (let dx = -14; dx <= 14; dx += 2) for (let dy = -14; dy <= 14; dy += 2) for (const s of [0.93, 0.97, 1, 1.03, 1.07]) { const p = { dx, dy, sx: s, sy: s, rot: 0 }; seeds.push({ p, v: obj(p) }); }
        seeds.sort((a, b) => b.v - a.v); seeds = seeds.slice(0, 3);
        for (const sd of seeds) { const r = descend(objOf(Hb, pts, Rm), sd.p, STEPS.concat([{ dx: 0.15, dy: 0.15, sx: 0.0015, sy: 0.0015, rot: 0.0015 }])); if (!bestFB || r.best > bestFB.best) bestFB = { best: r.best, p: r.p, Hb, pxm }; } }
      if (bestFB) { const Hf = xform(bestFB.Hb, bestFB.p), rg = ringOf(Hf, pts, Rm), px = pxOf(Hf);
        if (rg.ring >= 0.6 && rg.ev > 0.03) { const sa = stripAt(Hf, px); return finish(Hf, px, sa.idv && sa.clean >= 12 ? sa.idv : { idx: -1, model: 0 }, sa.idv && sa.clean >= 12 ? 'weak' : 'soft', { fallback: true }); }
        if (!guessH) guessH = finish(Hf, px, { idx: -1, model: 0 }, 'soft', { fallback: true }); } }
    const gs = guessH ? guessH.corners().map(p => [Math.round(p[0]), Math.round(p[1])]) : (cand.length >= 2 ? null : null);
    const msg = cand.length < 3 ? 'لم تُكتشف علامات الزوايا الأربع — تأكد أن الورقة كاملة وواضحة في المسح أو الصورة' : 'تعذّرت قراءة شريط التعريف — قد تكون الورقة ليست من هذا الاختبار أو المسح غير واضح';
    return { ok: false, noCorners: cand.length < 3, quad: cand.length >= 3, error: msg, guess: gs };
  }
  // قراءة بعدة دقّات تلقائياً (الصورة المموهة تُقرأ أفضل بدقة أقل، والمسح الباهت بحساسية أعلى): تُختار أفضل نتيجة بدرجة اتساق الدوائر
  const OMR_AUTO = [{}, { tw: 900, kb: 0.78 }, { tw: 1400, kb: 0.8 }, { tw: 700, kb: 0.86 }, { tw: 1800, kb: 0.66 }, { tw: 1100, kb: 0.6 }, { tw: 2200, kb: 0.85 }];
  function readCanvas(cv, opt) {
    opt = opt || {}; if (opt.tw || opt.kb || opt.corners || !opt.spec) return readOne(cv, opt);
    let best = null, bs = -1, fail = null;
    for (const v of OMR_AUTO) { let r; try { r = readOne(cv, { ...opt, ...v }); } catch (_) { continue; }
      if (!r.ok) { if (!fail || (r.guess && !fail.guess)) fail = r; continue; }
      const rd = r.read(opt.spec), s = rd.ring * 2 + (r.soft ? 0 : r.weak ? 0.6 : 1.2); if (s > bs) { bs = s; best = r; } if (rd.ring >= 0.85 && !r.soft) break; }
    return best || fail || readOne(cv, opt);
  }
  // تقدير زوايا الورقة (أعلى-يسار، أعلى-يمين، أسفل-يمين، أسفل-يسار) بالبكسل لتعبئة أداة التحديد اليدوي مسبقاً
  function guessCorners(cv, spec) { try { const r = readCanvas(cv, { spec }); if (r.ok) return r.corners().map(p => [Math.round(p[0]), Math.round(p[1])]); return r.guess || null; } catch (_) { return null; } }
  // تقويم الورقة: صورة قائمة بمقاس A4 تماماً (بلا ميل ولا منظور) — تُحفظ هكذا فتُرسم علامات التصحيح عليها مباشرة في أي وقت
  function rectify(cv, r, wd) {
    wd = wd || 700; const hh = Math.round(wd * H / W), k = W / wd, out = document.createElement('canvas'); out.width = wd; out.height = hh;
    const sx = cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, cv.width, cv.height), sd = sx.data, o = out.getContext('2d'), od = o.createImageData(wd, hh), dd = od.data;
    for (let y = 0; y < hh; y++) for (let x = 0; x < wd; x++) { const [u, v] = r.toImg((x + 0.5) * k, (y + 0.5) * k), j = (y * wd + x) * 4;
      if (u < 0 || v < 0 || u >= cv.width - 1 || v >= cv.height - 1) { dd[j] = dd[j + 1] = dd[j + 2] = 255; dd[j + 3] = 255; continue; }
      const x0 = u | 0, y0 = v | 0, fx = u - x0, fy = v - y0, i00 = (y0 * cv.width + x0) * 4, i10 = i00 + 4, i01 = i00 + cv.width * 4, i11 = i01 + 4;
      for (let c = 0; c < 3; c++) dd[j + c] = (sd[i00 + c] * (1 - fx) + sd[i10 + c] * fx) * (1 - fy) + (sd[i01 + c] * (1 - fx) + sd[i11 + c] * fx) * fy; dd[j + 3] = 255; }
    o.putImageData(od, 0, 0); return out;
  }
  // علامات التصحيح على ورقة مقوَّمة: دائرة خضراء على الإجابة الصحيحة، وحمراء على اختيار الطالب الخاطئ، وبرتقالية حول رقم الفارغ/المتعدد
  function drawMarks(ctx, wd, spec, ans, key, skip) {
    if (!ans) return; const L = layout(spec), p = wd / W, rr = L.R * 1.3 * p, ring = (x, y, rad, col, fill) => { ctx.beginPath(); ctx.arc(x * p, y * p, rad, 0, Math.PI * 2); ctx.lineWidth = Math.max(1.5, rad * 0.26); ctx.strokeStyle = col; ctx.stroke(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } };
    L.qs.forEach((Q, q) => { if (Q.teacher || (skip && skip.has(q))) return; const a = ans ? ans[q] : -1, k = key ? key[q] : -1;
      if (k >= 0 && k < Q.n) ring(...L.pos(q, k), rr, '#2E8B57', a === k ? 'rgba(46,139,87,.30)' : null);
      if (a >= 0 && k >= 0 && a !== k) ring(...L.pos(q, a), rr, '#d92d20', 'rgba(217,45,32,.20)');
      if (a === undefined || a < 0) ring(...L.num(q), rr * 1.2, '#f79009'); });
  }
  function annotate(cv, r, spec, ans, key, wd, skip) { const c = rectify(cv, r, wd || 760); drawMarks(c.getContext('2d'), c.width, spec, ans, key, skip); return c.toDataURL('image/jpeg', 0.72); }
  // صورة محفوظة: إن كانت مقوَّمة (علامات الزوايا في أماكنها) تُرسم عليها العلامات، وإلا تُعاد كما هي
  async function annotateURL(url, spec, ans, key, skip) {
    try { const im = new Image(); im.src = url; await im.decode(); const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
      if (Math.abs(c.height / c.width - H / W) > 0.01) return url; const p = c.width / W;
      const dark = MC.every(([mx, my]) => { const d = x.getImageData(Math.round(mx * p) - 2, Math.round(my * p) - 2, 5, 5).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; return s / (d.length / 4) / 3 < 110; });
      if (!dark) return url; drawMarks(x, c.width, spec, ans, key, skip); return c.toDataURL('image/jpeg', 0.8); } catch (_) { return url; }
  }
  async function fileToCanvases(file) {
    if (/pdf$/i.test(file.type) || /\.pdf$/i.test(file.name)) {
      if (!window.pdfjsLib) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = VBASE + 'vendor/pdf.min.js'; s.onload = res; s.onerror = () => rej(new Error('تعذّر تحميل قارئ PDF')); document.head.appendChild(s); });
      pdfjsLib.GlobalWorkerOptions.workerSrc = VBASE + 'vendor/pdf.worker.min.js';
      const doc = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise, out = [];
      for (let p = 1; p <= doc.numPages; p++) { const pg = await doc.getPage(p), vp0 = pg.getViewport({ scale: 1 }), vp = pg.getViewport({ scale: 2600 / vp0.height }); const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise; out.push({ cv: c, label: file.name + ' — ص' + p }); }
      return out;
    }
    const bmp = await createImageBitmap(file), c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height; c.getContext('2d').drawImage(bmp, 0, 0); return [{ cv: c, label: file.name }];
  }
  const thumb = (cv, wd = 620) => { const s = wd / cv.width, c = document.createElement('canvas'); c.width = wd; c.height = Math.round(cv.height * s); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(cv, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.6); };
  // مستطيل السؤال على الورقة بالملّيمتر (لإبرازه عند نقر رقمه)
  const qBox = (spec, q) => { const L = layout(spec), Q = L.qs[q]; if (!Q) return null; const pts = [L.num(q)]; for (let k = 0; k < Q.n; k++) pts.push(L.pos(q, k)); const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); return { x0: Math.min(...xs) - L.R * 1.6, x1: Math.max(...xs) + L.R * 1.6, y0: Math.min(...ys) - L.R * 1.6, y1: Math.max(...ys) + L.R * 1.6, W, H }; };
  window.DinaOMR = { qBox, sig, annotate, annotateURL, rectify, drawMarks, ABS_C, barcodeSVG, readBarcode, sheetHTML, PAGE_CSS, readCanvas, guessCorners, fileToCanvases, thumb, LET, LABELS, expand, capacity, encode, decode, layout, xplan, xOpts };
})();
