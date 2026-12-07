/* منصة دينا — مساعد المعلم (يعمل داخل المتصفح، بلا خدمة ذكاء اصطناعي مدفوعة):
   من عنوان الدرس أو نصه أو ملفه/صوره: أهداف، ملخص، مفردات، سير الحصة، استراتيجيات، أسئلة، واجب، تمايز.
   - لغة الناتج: تلقائي (ثنائي لمواد الإنجليزية) / عربي / English / ثنائي.
   - المحتوى متدرّج حسب المرحلة والصف (lesson-engine.js)، وقراءة الملفات في lesson-read.js. */
(function () {
  const A = window.APP, V = window.VIEWS; if (!A) return;
  const { S, api, $, $$, esc, AR } = A;
  A.I.assistant = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z"/></svg>';
  if (A.NAV && !A.NAV.some(n => n[0] === 'assistant')) { const i = A.NAV.findIndex(n => n[0] === 'prep'); A.NAV.splice(i < 0 ? A.NAV.length : i + 1, 0, ['assistant', 'مساعد المعلم', () => !!S.me && !S.realMe && A.tfeat('assistant')]); }
  if (!document.getElementById('ascss')) { const st = document.createElement('style'); st.id = 'ascss'; st.textContent = `
.as-in{display:grid;gap:10px}
.as-fields{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr))}.as-fields .field{margin:0}
.as-fields [hidden]{display:none}
.as-more{border:1px solid #DCE7F3;border-radius:14px;padding:8px 12px}.as-more summary{cursor:pointer;font-weight:800;color:#005499}
.as-chks{display:flex;gap:6px 14px;flex-wrap:wrap;margin:8px 0}
.as-warn{border:1px solid #E7C56B;background:#FFF8E1;color:#6B4E00;border-radius:12px;padding:8px 12px}
.as-out{display:grid;gap:12px;margin-top:14px}
.as-doc{display:grid;gap:12px}.as-doc[contenteditable=true]{outline:2px dashed #3AB1DB;outline-offset:6px;border-radius:12px}
.as-sec{border:1px solid #DCE7F3;border-radius:18px;padding:14px 16px;background:linear-gradient(180deg,#fff,#F7FAFD);box-shadow:0 12px 26px -22px rgba(8,43,90,.6);min-width:0}
.as-sec h3{margin:0 0 8px;color:#082B5A;display:flex;gap:8px;align-items:center;flex-wrap:wrap}.as-sec h3 .n{width:28px;height:28px;border-radius:9px;display:grid;place-items:center;color:#fff;background:linear-gradient(135deg,#005499,#082B5A);font-size:14px}
.as-sec ul,.as-sec ol{margin:0;padding:0 22px;line-height:1.9}
.as-sec li,.as-sec p{overflow-wrap:anywhere}
.as-en{direction:ltr;text-align:left;unicode-bidi:isolate;display:block;font-family:'Myriad Pro','Source Sans 3','Segoe UI',Arial,sans-serif}
.as-sec li[dir=ltr]{list-style-type:decimal;font-family:'Myriad Pro','Source Sans 3','Segoe UI',Arial,sans-serif;direction:ltr}.as-sec ul li[dir=ltr]{list-style-type:disc}.as-sec li[dir=ltr] .as-ar,.as-sec li[dir=ltr] .as-lv{font-family:'GE SS Two',Tajawal,sans-serif}
.as-ar{direction:rtl;text-align:right;unicode-bidi:isolate;display:block}
.as-en+.as-ar{color:#4A5B76;font-size:.93em}
.as-tl{display:grid;gap:6px}.as-tl>div{display:grid;grid-template-columns:130px 70px 1fr;gap:8px;align-items:start;border-inline-start:3px solid #3AB1DB;padding:6px 10px;background:#fff;border-radius:10px}
@media(max-width:620px){.as-tl>div{grid-template-columns:1fr auto}.as-tl>div>span:last-child{grid-column:1/-1}}
.as-lv{display:inline-block;font-size:11px;font-weight:800;border-radius:20px;padding:1px 8px;margin-inline-start:6px;background:#E8F1F9;color:#005499}
.as-acts{display:flex;gap:6px;flex-wrap:wrap}
.as-cards{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr))}.as-cards>div{border:1px dashed #9CC4E4;border-radius:14px;padding:10px;background:#fff}.as-cards b{color:#005499}
.as-doc.noans .as-key{display:none}.as-doc.noans .as-ok{font-weight:400}.as-doc.noans .as-ok i{display:none}
.as-ok{font-weight:800;color:#1F6B45}.as-ok i{font-style:normal}.as-doc.noans .as-ok{color:inherit}
`; document.head.appendChild(st); }

  const SECS = [['obj', 'الأهداف السلوكية', 'Learning objectives'], ['sm', 'ملخص الدرس', 'Lesson summary'], ['vocab', 'المفردات', 'Vocabulary'], ['tl', 'سير الحصة والزمن', 'Lesson plan'], ['strat', 'الاستراتيجيات والأنشطة', 'Strategies & activities'], ['qs', 'أسئلة التقويم', 'Assessment questions'], ['hw', 'الواجب المنزلي', 'Homework'], ['diff', 'التمايز', 'Differentiation'], ['mats', 'الوسائل ومصادر التعلم', 'Resources']];
  const isEnglishSubject = id => /إنجليز|انجليز|english|لغة\s*en/i.test(id ? String(A.subjName(id) || '') : '');
  const dirOf = s => /[ء-ي]/.test(s) ? 'rtl' : 'ltr';
  const liDir = s => dirOf(s) === 'ltr' ? ' dir="ltr"' : '';
  const auto = s => `<span class="${dirOf(s) === 'ltr' ? 'as-en' : 'as-ar'}">${esc(s)}</span>`;

  const mins = n => AR(n) + (n >= 3 && n <= 10 ? ' دقائق' : ' دقيقة');

  // أدوات العرض حسب لغة الناتج
  const kit = o => {
    const both = o === 'both', en = o === 'en';
    // عزل المقاطع اللاتينية داخل الجملة العربية حتى لا تنقلب الأقواس وعلامات الترقيم
    const iso = x => esc(x.replace(/[A-Za-z][A-Za-z' -]*[A-Za-z]/g, '\u2066$&\u2069'));
    const T = p => both ? `<span class="as-en" lang="en">${esc(p[1])}</span><span class="as-ar" lang="ar">${iso(p[0])}</span>` : en ? `<span class="as-en" lang="en">${esc(p[1])}</span>` : `<span class="as-ar">${iso(p[0])}</span>`;
    const L = (a, e) => both ? `${a} · <bdi>${e}</bdi>` : en ? e : a;
    return { T, L, both, en };
  };
  const lvTag = (lv, k) => { const x = A.lessonMeta.LV[lv]; return x ? `<span class="as-lv">${k.L(x[0], x[1])}</span>` : ''; };

  function qHTML(q, k) {
    const ltr = dirOf(q.body) === 'ltr'; let more = '';
    if (q.qtype === 'match') { const m = q.options.map((o, i) => ({ o, i })).sort((a, b) => a.o.m.localeCompare(b.o.m));
      more = `<div class="${ltr ? 'as-en' : 'as-ar'} small">${q.options.map((o, i) => `${i + 1}. ${esc(o.t)}`).join(' &nbsp; ')}<br>${m.map((x, j) => `${ltr ? String.fromCharCode(97 + j) : 'أبجدهوز'[j]}) ${esc(x.o.m)}`).join('<br>')}<span class="as-key"><br>${ltr ? 'Key' : 'الإجابة'}: ${m.map((x, j) => `${x.i + 1}=${ltr ? String.fromCharCode(97 + j) : 'أبجدهوز'[j]}`).join(ltr ? ', ' : '، ')}</span></div>`; }
    else if (q.qtype === 'mcq' || q.qtype === 'multi') more = `<div class="${ltr ? 'as-en' : 'as-ar'} small">${q.options.map(o => o.ok ? `<span class="as-ok"><i>✓ </i>${esc(o.t)}</span>` : `<span>${esc(o.t)}</span>`).join(' · ')}</div>`;
    else if (q.qtype === 'tf') more = `<div class="${ltr ? 'as-en' : 'as-ar'} small">(${ltr ? 'True / False' : 'صواب / خطأ'}) <span class="as-key">— ${esc(q.answer || '')}</span></div>`;
    else { const ans = q.answer || (q.qtype === 'blank' ? ((q.options || [])[0] || {}).t : '');
      more = `${q.bank ? `<div class="as-en small">Word bank: ${q.bank.map(esc).join(' · ')}</div>` : ''}${ans ? `<div class="${dirOf(ans) === 'ltr' ? 'as-en' : 'as-ar'} small as-key">${ltr ? 'Answer' : 'الإجابة'}: ${esc(ans)}</div>` : ''}`; }
    return `<li${liDir(q.body)}>${auto(q.body)}${more}${lvTag(q.level, k)}</li>`;
  }

  function render(R, on) {
    const k = kit(R.outLang), T = k.T, young = R.band === 'k' || R.band === 'p1', ld = k.en || k.both ? ' dir="ltr"' : '';
    const body = {
      obj: `<ol>${R.obj.map(o => `<li${ld}>${T(o.t)}${lvTag(o.lv, k)}</li>`).join('')}</ol>`,
      sm: R.sm.length ? `<ul>${R.sm.map(s => `<li${liDir(s)}>${auto(s)}</li>`).join('')}</ul>${R.ks.length && !R.vocab.length ? `<p class="small" style="margin:6px 0 0"><b>${k.L('المفاهيم المفتاحية', 'Key words')}:</b> ${R.ks.slice(0, 8).map(esc).join(R.src === 'en' ? ', ' : '، ')}</p>` : ''}` : '',
      vocab: R.vocab.length ? `<ul>${R.vocab.map(v => `<li dir="ltr"><span class="as-en"><b>${esc(v.w)}</b>${v.ex && !young ? ' — ' + esc(v.ex) : ''}</span><span class="small muted">${k.L('المعنى', 'Meaning')}: ........................</span></li>`).join('')}</ul>` : '',
      tl: `<div class="as-tl">${R.tl.map(x => `<div><b>${k.L(x.n[0], x.n[1])}</b><span class="small">${k.en ? x.m + ' min' : mins(x.m)}</span><span>${T(x.d)}</span></div>`).join('')}</div>`,
      strat: `<div class="as-cards">${R.strat.map(s => `<div><b>${k.L(s.n[0], s.n[1])}</b><div class="small">${T(s.d)}</div></div>`).join('')}</div>`,
      qs: R.qs.length ? `<ol>${R.qs.map(q => qHTML(q, k)).join('')}</ol>` : `<p class="small muted">${k.L('أضف نص الدرس أو ملفه لتوليد أسئلة منه.', 'Add the lesson text or file to generate questions.')}</p>`,
      hw: `<ul>${R.hw.map(h => `<li${ld}>${T(h)}</li>`).join('')}</ul>`,
      diff: `<div class="as-cards"><div><b>${k.L('للمحتاجين لدعم', 'Support')}</b><ul>${R.diff.low.map(x => `<li${ld}>${T(x)}</li>`).join('')}</ul></div><div><b>${k.L('للمتقدمين', 'Challenge')}</b><ul>${R.diff.high.map(x => `<li${ld}>${T(x)}</li>`).join('')}</ul></div></div>`,
      mats: `<p>${R.mats.map(m => esc(k.en ? m[1] : k.both ? `${m[0]} (${m[1]})` : m[0])).join(' · ')}</p>`,
    };
    let n = 0;
    return SECS.filter(([key]) => (!on || on[key] !== false) && body[key]).map(([key, a, e]) => `<div class="as-sec" data-s="${key}"><h3><span class="n">${AR(++n)}</span><span>${k.L(a, e)}</span></h3>${body[key]}</div>`).join('');
  }

  // نسخة للطباعة بأنماط مضمّنة (نافذة الطباعة لا ترث أنماط الصفحة)
  function printable(el) {
    const c = el.cloneNode(true), noans = el.classList.contains('noans');
    if (noans) { c.querySelectorAll('.as-key').forEach(x => x.remove()); c.querySelectorAll('.as-ok').forEach(x => { x.querySelectorAll('i').forEach(i => i.remove()); x.removeAttribute('class'); }); }
    const st = (sel, css) => c.querySelectorAll(sel).forEach(x => x.setAttribute('style', css));
    st('.as-en', 'display:block;direction:ltr;text-align:left;font-family:Arial,sans-serif'); st('li[dir=ltr]', 'direction:ltr;text-align:left;list-style-type:decimal;font-family:Arial,sans-serif'); st('.as-ar', 'display:block;direction:rtl;text-align:right');
    st('.as-tl>div', 'border-inline-start:3px solid #3AB1DB;padding:4px 10px;margin:0 0 6px'); st('.as-cards>div', 'border:1px dashed #9CC4E4;border-radius:10px;padding:8px;margin:0 0 6px');
    st('.as-lv', 'font-size:10px;color:#005499;margin-inline-start:6px'); st('.as-ok', 'font-weight:700');
    c.querySelectorAll('.as-sec h3 .n').forEach(x => x.remove()); st('.as-sec', 'margin-bottom:10px');
    return c.innerHTML;
  }
  const worksheet = R => {
    const k = kit(R.outLang === 'ar' && R.src === 'en' ? 'en' : R.outLang);
    return `<div><p style="direction:${k.en ? 'ltr' : 'rtl'}">${k.L('الاسم', 'Name')}: .......................................... &nbsp;&nbsp; ${k.L('الصف', 'Class')}: ..............</p></div>
      ${R.vocab.length ? `<div><h3>${k.L('المفردات', 'Vocabulary')}</h3><table style="width:100%;border-collapse:collapse;direction:ltr"><tr><th style="border:1px solid #999;padding:4px">Word</th><th style="border:1px solid #999;padding:4px">Meaning</th><th style="border:1px solid #999;padding:4px">My sentence</th></tr>${R.vocab.slice(0, 8).map(v => `<tr><td style="border:1px solid #999;padding:6px">${esc(v.w)}</td><td style="border:1px solid #999;width:28%"></td><td style="border:1px solid #999;width:50%"></td></tr>`).join('')}</table></div>` : ''}
      <div class="as-sec"><h3>${k.L('الأسئلة', 'Questions')}</h3><ol>${R.qs.map(q => qHTML({ ...q, level: '' }, k).replace(/<\/li>$/, q.qtype === 'short' || q.qtype === 'essay' ? '<div style="border-bottom:1px dotted #777;height:26px"></div><div style="border-bottom:1px dotted #777;height:26px"></div></li>' : '</li>')).join('')}</ol></div>`;
  };

  V.assistant = function (root) {
    const subs = (S.subjects || []).filter(s => !s.is_activity), M = A.lessonMeta;
    const key = 'assist_' + ((S.me || {}).id || ''), P = Object.assign({ out: 'auto', dur: 45, flang: 'auto', secs: {} }, (() => { try { return JSON.parse(A.LS.get(key) || '{}'); } catch (_) { return {}; } })());
    const opt = (L, v) => L.map(([a, b]) => `<option value="${a}" ${String(a) === String(v) ? 'selected' : ''}>${b}</option>`).join('');
    root.innerHTML = `<div class="card"><div class="head"><div class="grow"><h2>مساعد المعلم</h2><p class="sub" style="margin:2px 0 0">اختر المادة والصف، ثم اكتب عنوان الدرس أو ارفع ملفه أو صور صفحاته، فيجهّز لك درساً مناسباً للمرحلة — بالعربية أو الإنجليزية أو بكلتيهما.</p></div></div>
      <div class="as-in">
        <div class="as-fields">
          <div class="field"><label for="asS">المادة</label><select class="in" id="asS"><option value="">—</option>${subs.map(s => `<option value="${s.id}" ${s.id === P.subject ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></div>
          <div class="field"><label for="asG">الصف</label><select class="in" id="asG"><option value="">— اختر الصف —</option>${M.GRADES.map(([g, L]) => `<optgroup label="${g}">${opt(L, P.grade)}</optgroup>`).join('')}</select></div>
          <div class="field"><label for="asL">لغة التحضير</label><select class="in" id="asL">${opt([['auto', 'تلقائي (ثنائي لمواد الإنجليزية)'], ['ar', 'العربية'], ['en', 'English'], ['both', 'العربية + English']], P.out)}</select></div>
          <div class="field" id="asKw" hidden><label for="asK">المهارة (English)</label><select class="in" id="asK">${opt(M.SKILLS, P.skill || '')}</select></div>
        </div>
        <div class="field"><label for="asT">عنوان الدرس</label><input class="in" id="asT" dir="auto" placeholder="مثال: دورة الماء في الطبيعة / Globalization of food"></div>
        <div class="field"><label for="asX">نص الدرس (اختياري — يحسّن الأهداف والأسئلة والملخص)</label><textarea class="in" id="asX" rows="8" dir="auto" placeholder="الصق فقرات الدرس، أو ارفع ملفه أو صور صفحاته…"></textarea></div>
        <div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">
          <label class="btn ghost sm" style="cursor:pointer">رفع ملف أو صور<input type="file" id="asF" accept=".docx,.pdf,.txt,image/*" multiple hidden></label>
          <label class="small" for="asFl">لغة الملف</label><select class="in" id="asFl" style="width:auto">${opt([['auto', 'تلقائي'], ['en', 'إنجليزي'], ['ar', 'عربي'], ['mix', 'مختلط']], P.flang)}</select>
          <span class="small muted" id="asFs" role="status" aria-live="polite"></span><span class="grow"></span><button class="btn" id="asGo">${A.I.assistant} جهّز الدرس</button></div>
        <div class="as-warn small" id="asW" role="alert" hidden></div>
        <details class="as-more"><summary>إعدادات الناتج</summary>
          <div class="as-chks">${SECS.map(([k, n]) => `<label class="chk"><input type="checkbox" data-sec="${k}" ${P.secs[k] === false ? '' : 'checked'}> ${n}</label>`).join('')}</div>
          <div class="as-fields"><div class="field"><label for="asD">زمن الحصة (دقيقة)</label><input class="in" type="number" id="asD" value="${+P.dur || 45}" min="20" max="120"></div>
            <div class="field"><label for="asN">عدد الأسئلة</label><select class="in" id="asN">${opt([['', 'حسب الصف'], [4, '٤'], [6, '٦'], [8, '٨'], [10, '١٠'], [15, '١٥'], [20, '٢٠']], P.max || '')}</select></div></div>
        </details>
      </div>
      <div id="asO"></div></div>`;
    const q = s => $(s, root);
    const save = () => A.LS.set(key, JSON.stringify({ subject: q('#asS').value, grade: q('#asG').value, out: q('#asL').value, skill: q('#asK').value, flang: q('#asFl').value, dur: q('#asD').value, max: q('#asN').value, secs: Object.fromEntries($$('[data-sec]', root).map(c => [c.dataset.sec, c.checked])) }));
    const isEn = () => isEnglishSubject(q('#asS').value) || (!q('#asS').value && /[A-Za-z]{3}/.test(q('#asT').value + q('#asX').value.slice(0, 400)) && !/[ء-ي]/.test(q('#asT').value + q('#asX').value.slice(0, 400)));
    const sync = () => { q('#asKw').hidden = !isEn(); };
    q('#asS').onchange = () => { sync(); save(); }; q('#asT').oninput = sync; q('#asX').oninput = sync; sync();

    let files = null;
    const read = async () => {
      if (!files) return; const s = q('#asFs'), w = q('#asW'), go = q('#asGo'); w.hidden = true; go.disabled = true; s.textContent = 'جارٍ القراءة…';
      try {
        const r = await A.readLesson(files, { lang: q('#asFl').value, hint: isEnglishSubject(q('#asS').value) ? 'en' : '', prog: t => { s.textContent = t; } });
        q('#asX').value = r.text; sync();
        s.textContent = `قُرئ — ${r.lang === 'en' ? 'إنجليزي' : r.lang === 'ar' ? 'عربي' : 'عربي وإنجليزي'}، ${AR(r.text.split(/\s+/).length)} كلمة`;
        if (r.ocr && r.conf < 75) { w.hidden = false; w.textContent = 'الصورة غير واضحة تماماً — راجع النص قبل التجهيز. الأفضل تصوير صفحة الكتاب مباشرة (لا الشاشة) أو رفع ملف PDF.'; }
      } catch (er) { s.textContent = ''; w.hidden = false; w.textContent = 'تعذّرت القراءة: ' + er.message; }
      finally { go.disabled = false; }
    };
    q('#asF').onchange = e => { const L = [...e.target.files]; e.target.value = ''; if (!L.length) return; files = L; q('#asX').value = ''; read(); };
    q('#asFl').onchange = () => { save(); read(); };

    q('#asGo').onclick = () => {
      const title = q('#asT').value.trim(), text = q('#asX').value.trim(), subject = q('#asS').value, grade = q('#asG').value;
      if (!title && !text) return A.toast('اكتب عنوان الدرس أو الصق نصه', 'err');
      if (!grade) { q('#asG').focus(); return A.toast('اختر الصف ليأتي التحضير مناسباً للمرحلة', 'err'); }
      save();
      const english = isEn(), sel = q('#asL').value;
      const latin = A._lessonText.lang(text || title) === 'en';
      const outLang = sel !== 'auto' ? sel : english ? 'both' : latin ? 'en' : 'ar';
      const R = A.lessonAssist({ title, text, grade, english, skill: q('#asK').value, outLang, dur: q('#asD').value, max: q('#asN').value });
      const on = Object.fromEntries($$('[data-sec]', root).map(c => [c.dataset.sec, c.checked]));
      const en = outLang === 'en', gl = en ? M.gradeEn(grade) : M.gradeLabel(grade);
      const meta = [subject ? A.subjName(subject) : '', gl, en ? R.dur + ' min' : mins(R.dur)].filter(Boolean).join(' · ');
      const O = q('#asO');
      O.innerHTML = `<div class="as-out"><div class="head" style="margin:0;flex-wrap:wrap"><div class="grow"><h2 style="margin:0" dir="auto">${esc(R.title)}</h2><span class="small muted">${esc(meta)}</span></div>
        <label class="chk"><input type="checkbox" id="aoK" checked> الإجابات</label>
        <div class="as-acts"><button class="btn ghost sm" id="aoE" aria-pressed="false">تعديل</button><button class="btn ghost sm" id="aoR">إعادة التوليد</button><button class="btn ghost sm" id="aoC">نسخ</button>${R.qs.length ? '<button class="btn ghost sm" id="aoW">ورقة عمل للطالب</button>' : ''}${A.tfeat('slides') && A.textToSlides ? '<button class="btn ghost sm" id="aoS">تحويل لعرض تقديمي</button>' : ''}${A.tfeat('poll') && A.livePoll && R.qs.some(x => x.qtype === 'mcq' || x.qtype === 'tf') ? '<button class="btn ghost sm" id="aoP">سؤال لحظي</button>' : ''}<button class="btn sm" id="aoPr">${A.I.print || ''} طباعة بهوية المدرسة</button></div></div>
        <div class="as-doc" id="aoD">${render(R, on)}</div></div>`;
      O.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      const D = $('#aoD', O), sub = [meta, S.me.full_name || ''].filter(Boolean).join(' · ');
      $('#aoK', O).onchange = e => D.classList.toggle('noans', !e.target.checked);
      $('#aoE', O).onclick = e => { const v = D.getAttribute('contenteditable') !== 'true'; D.setAttribute('contenteditable', v); e.currentTarget.setAttribute('aria-pressed', v); e.currentTarget.textContent = v ? 'إنهاء التعديل' : 'تعديل'; if (v) D.focus(); };
      $('#aoR', O).onclick = () => q('#asGo').click();
      $('#aoC', O).onclick = async () => { try { const c = D.cloneNode(true); if (D.classList.contains('noans')) c.querySelectorAll('.as-key,.as-ok i').forEach(x => x.remove()); c.style.cssText = 'position:fixed;left:-9999px;top:0;width:700px'; document.body.appendChild(c); const t = R.title + '\n' + meta + '\n\n' + c.innerText; c.remove(); await navigator.clipboard.writeText(t); A.toast('نُسخ', 'ok'); } catch (_) { A.toast('تعذّر النسخ', 'err'); } };
      $('#aoPr', O).onclick = () => A.printDoc((en ? 'Lesson plan: ' : 'تحضير درس: ') + R.title, sub, printable(D), false);
      const wb = $('#aoW', O); if (wb) wb.onclick = () => { const t = document.createElement('div'); t.className = 'noans'; t.innerHTML = worksheet(R); A.printDoc((R.src === 'en' ? 'Worksheet: ' : 'ورقة عمل: ') + R.title, [subject ? A.subjName(subject) : '', gl].filter(Boolean).join(' · '), printable(t), false); };
      const asSlideQ = x => { const tf = x.qtype === 'tf', ltr = dirOf(x.body) === 'ltr';
        if (tf && ltr) return { kind: 'mcq', body: x.body, options: ['True', 'False'], correct: x.answer === 'True' ? '0' : '1', answer: x.answer };
        const mc = x.qtype === 'mcq';
        return { kind: tf ? 'tf' : mc ? 'mcq' : 'short', body: x.body, options: mc ? x.options.map(o => o.t) : [], correct: tf ? (x.answer === 'صواب' ? '0' : '1') : String(Math.max(0, mc ? x.options.findIndex(o => o.ok) : 0)), answer: x.answer || (x.qtype === 'blank' ? (x.options[0] || {}).t : '') || '' }; };
      const sb = $('#aoS', O); if (sb) sb.onclick = e => A.run(e.currentTarget, async () => {
        const i = outLang === 'ar' ? 0 : 1, H = (a, b) => (i ? b : a) + ':';
        const slides = A.textToSlides(R.title, [H('الأهداف', 'Objectives'), ...R.obj.map(o => '- ' + o.t[i]), ...(R.sm.length ? [H('ملخص الدرس', 'Summary'), ...R.sm.map(s => '- ' + s)] : []), ...(R.ks.length ? [H('المفاهيم المفتاحية', 'Key words'), ...R.ks.slice(0, 6).map(k => '- ' + k)] : []), H('نشاط', 'Activity'), '- ' + R.strat[0].n[i] + ': ' + R.strat[0].d[i]].join('\n'));
        if (i) { const z = slides[slides.length - 1]; z.title = 'Thank you'; z.sub = 'Questions & discussion'; }
        R.qs.filter(x => x.qtype !== 'match').slice(0, 5).forEach((x, n) => slides.splice(slides.length - 1, 0, { id: 'q' + n + Date.now(), t: 'question', title: i ? 'Question ' + (n + 1) : 'سؤال ' + AR(n + 1), q: asSlideQ(x) }));
        await api.ins('decks', [{ school_id: S.school.id, title: R.title, theme: 'wave', slides, ...(api.demo ? { id: 'dk' + Date.now(), owner: S.me.id, created_at: new Date().toISOString(), updated_at: new Date().toISOString() } : {}) }]); A.toast('أُنشئ العرض — تجده في «العروض التقديمية»', 'ok'); });
      const pb = $('#aoP', O); if (pb) pb.onclick = () => { const x = asSlideQ(R.qs.find(y => y.qtype === 'mcq' || y.qtype === 'tf')); A.livePoll({ kind: x.kind, question: x.body, options: x.options, correct: x.correct }); };
    };
  };
})();
