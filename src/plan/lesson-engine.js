/* منصة دينا — محرّك تجهيز الدرس (قواعد جاهزة داخل المتصفح): عربي وإنجليزي، ومتدرّج حسب المرحلة والصف.
   A.lessonAssist({title,text,dur,grade:'p:4'|'m:1'|'h:2'|'k:1'|'g:7', english, skill, outLang:'ar'|'en'|'both', max})
   كل سطر من صياغة المحرّك زوج [عربي, English]؛ ونص الدرس وأسئلته تبقى بلغتها الأصلية. */
(function () {
  const A = window.APP; if (!A) return;

  // ---------- الصفوف والمستويات ----------
  const ORD = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس'];
  const GRADES = [
    ['رياض الأطفال', [['k:1', 'روضة أولى'], ['k:2', 'روضة ثانية'], ['k:3', 'تمهيدي']]],
    ['المرحلة الابتدائية', ORD.map((w, i) => ['p:' + (i + 1), w + ' الابتدائي'])],
    ['المرحلة المتوسطة', ORD.slice(0, 3).map((w, i) => ['m:' + (i + 1), w + ' المتوسط'])],
    ['المرحلة الثانوية', ORD.slice(0, 3).map((w, i) => ['h:' + (i + 1), w + ' الثانوي'])],
    ['القسم العالمي', Array.from({ length: 12 }, (_, i) => ['g:' + (i + 1), 'Grade ' + (i + 1)])],
  ];
  const gradeLabel = v => { for (const [, L] of GRADES) { const x = L.find(y => y[0] === v); if (x) return x[1]; } return ''; };
  const EN_S = { k: 'Kindergarten', p: 'Primary', m: 'Intermediate', h: 'Secondary', g: 'Grade' };
  const gradeEn = v => { const [s, n] = String(v || '').split(':'); return !n ? '' : s === 'g' ? 'Grade ' + n : s === 'k' ? 'Kindergarten' : `${EN_S[s]} ${n}`; };
  function band(v) {
    const [s, n] = String(v || '').split(':'), g = +n || 0;
    if (s === 'k') return 'k'; if (s === 'p') return g <= 3 ? 'p1' : 'p2'; if (s === 'm') return 'm'; if (s === 'h') return 'h';
    if (s === 'g') return g <= 3 ? 'p1' : g <= 6 ? 'p2' : g <= 9 ? 'm' : 'h';
    return 'p2';
  }
  const BANDS = {
    k: { lv: ['remember', 'understand', 'apply'], words: 10, sm: 2, q: 4, opts: 3, types: ['tf', 'mcq'], terms: 5 },
    p1: { lv: ['remember', 'understand', 'apply'], words: 14, sm: 3, q: 6, opts: 3, types: ['tf', 'mcq', 'blank'], terms: 6 },
    p2: { lv: ['remember', 'understand', 'apply', 'analyze'], words: 20, sm: 4, q: 8, opts: 4, types: ['mcq', 'tf', 'blank', 'match', 'short'], terms: 8 },
    m: { lv: ['remember', 'understand', 'apply', 'analyze', 'evaluate'], words: 30, sm: 5, q: 10, opts: 4, types: ['mcq', 'tf', 'blank', 'match', 'short'], terms: 10 },
    h: { lv: ['understand', 'apply', 'analyze', 'evaluate', 'create'], words: 45, sm: 6, q: 12, opts: 4, types: ['mcq', 'tf', 'blank', 'match', 'short'], terms: 12 },
  };
  const LV = { remember: ['تذكر', 'Remember'], understand: ['فهم', 'Understand'], apply: ['تطبيق', 'Apply'], analyze: ['تحليل', 'Analyse'], evaluate: ['تقويم', 'Evaluate'], create: ['إبداع', 'Create'], higher: ['مهارات عليا', 'Higher order'] };
  const SKILLS = [['', 'عامة — General'], ['reading', 'قراءة — Reading'], ['vocab', 'مفردات — Vocabulary'], ['grammar', 'قواعد — Grammar'], ['writing', 'كتابة — Writing'], ['listening', 'استماع ومحادثة — Listening & Speaking']];

  // ---------- أدوات النص ----------
  const AR_STOP = new Set('في من إلى على عن أن إن كان كانت يكون التي الذي الذين هذه هذا ذلك تلك ثم أو ما لا لم لن هو هي هم هن نحن قد كل بعض بين عند حتى إذا كما مع أي غير بها له لها به منها فيها عليه عليها التى الى ان او اذا وهو وهي وفي ومن يتم تم يمكن حيث أيضا خلال بعد قبل أكثر أقل جدا مثل مثال الدرس نشاط تمرين صفحة'.split(' '));
  const EN_STOP = new Set(('the and for are but not you all any can had her was one our out has have been from this that these those with they them their there then than when what which who whom whose why how will would shall should could may might must its it is be being were am do does did done into onto over under about after before again more most other some such only own same too very just also each few both between through during because while where here your yours ours his him she her hers itself himself herself themselves we us me my mine of to in on at by or an as if so no nor up off a i he many much lot lots every another around often always never sometimes usually get gets got make makes made take takes took give gives gave say says said go goes went come comes came see sees saw know knows knew like likes want wants need needs use uses used using new old good bad big small thing things way ways one two three four five first second third last next part parts read write listen look answer question questions exercise unit lesson page example following correct choose complete match activity text paragraph sentence sentences word words picture student students teacher book now today day days year years people person become becomes became called according however therefore although even still yet since until without within different large small important almost enjoy enjoys find finds help helps local some others sometimes difficult able long found believe believes worry worries means mean sure really quite several various around across world').split(' '));
  const sentencesOf = (text, lang) => String(text || '').replace(/\r/g, '').split(/\n+|(?<=[.!?؟؛])\s+/).map(s => s.replace(/^[\s\-–•▪●○◦*·\d٠-٩)(.]+/, '').replace(/\s+/g, ' ').trim())
    .filter(s => { const n = s.split(' ').length; return n >= 4 && n <= 60 && (lang === 'en' ? /[A-Za-z]{3}/.test(s) && !/[ء-ي]/.test(s) : /[ء-ي]/.test(s)); });
  const arBare = w => w.replace(/^(وال|بال|كال|فال|لل|ال)/, '');
  function terms(text, lang, n) {
    const f = new Map(), shown = new Map();
    if (lang === 'en') {
      const toks = String(text || '').replace(/[’]/g, "'").split(/[^A-Za-z'-]+/).filter(Boolean);
      const ok = w => w.length > 2 && !EN_STOP.has(w.toLowerCase()) && !/^'|'$/.test(w);
      const key = w => w.toLowerCase().replace(/'s$/, '').replace(/ies$/, 'y').replace(/(ch|sh|x|ss|o)es$/, '$1').replace(/([^s])s$/, '$1');
      toks.forEach((w, i) => { if (!ok(w)) return; const k = key(w); f.set(k, (f.get(k) || 0) + 1 + (w.length > 6 ? .3 : 0)); const lw = w.toLowerCase(); if (!shown.has(k) || lw === k) shown.set(k, lw);
        const nx = toks[i + 1]; if (nx && ok(nx)) { const bk = lw + ' ' + nx.toLowerCase(); f.set(bk, (f.get(bk) || 0) + .8); shown.set(bk, bk); } });
      // العبارة تُقبل فقط إذا تكررت
      [...f.keys()].filter(k => k.includes(' ') && f.get(k) < 1.6).forEach(k => f.delete(k));
    } else {
      String(text || '').replace(/[ً-ْـ]/g, '').split(/[^ء-ي]+/).forEach(w => { if (w.length < 4 || AR_STOP.has(w)) return; const k = arBare(w); if (k.length < 3 || AR_STOP.has(k)) return; f.set(k, (f.get(k) || 0) + 1); if (!shown.has(k) || /^ال/.test(w)) shown.set(k, w.replace(/^(و|ب|ف|ك)(?=ال)/, '').replace(/^لل/, 'ال')); });
    }
    const all = [...f.entries()].sort((a, b) => b[1] - a[1]).map(e => shown.get(e[0]));
    const multi = all.filter(t => t.includes(' ')).slice(0, 4).flatMap(t => t.split(' '));
    return all.filter(t => t.includes(' ') || !multi.includes(t)).slice(0, n || 10);
  }
  function summary(ss, ks, n, maxWords) {
    let pool = ss.filter(s => s.split(' ').length <= maxWords && !/[?؟]$/.test(s)); if (pool.length < Math.min(n, ss.length)) pool = ss.filter(s => !/[?؟]$/.test(s));
    if (pool.length <= n) return pool;
    const low = ks.map(k => k.toLowerCase());
    return pool.map((s, i) => ({ s, i, v: low.filter(k => s.toLowerCase().includes(k)).length / Math.sqrt(s.split(' ').length) + (i === 0 ? .6 : 0) })).sort((a, b) => b.v - a.v).slice(0, n).sort((a, b) => a.i - b.i).map(x => x.s);
  }
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const rx = t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  // ---------- أسئلة من نص إنجليزي ----------
  const ANT = [['increase', 'decrease'], ['increases', 'decreases'], ['more', 'less'], ['higher', 'lower'], ['bigger', 'smaller'], ['hot', 'cold'], ['before', 'after'], ['always', 'never'], ['many', 'few'], ['easy', 'difficult'], ['healthy', 'unhealthy'], ['same', 'different'], ['up', 'down'], ['inside', 'outside'], ['open', 'close'], ['begin', 'end'], ['positive', 'negative'], ['advantage', 'disadvantage'], ['rich', 'poor'], ['cheap', 'expensive'], ['fast', 'slow'], ['can', 'cannot']];
  function falsify(s) {
    for (const [a, b] of ANT) for (const [x, y] of [[a, b], [b, a]]) { const r = new RegExp('\\b' + x + '\\b(?!\\s+food)', 'i'); if (r.test(s)) return s.replace(r, m => /^[A-Z]/.test(m) ? y[0].toUpperCase() + y.slice(1) : y); }
    if (/\b(is|are|was|were|can|will|has been|have been)\s+not\b/i.test(s)) return s.replace(/\b(is|are|was|were|can|will|has been|have been)\s+not\b/i, '$1');
    if (/\b(is|are|was|were|can|will)\b/i.test(s)) return s.replace(/\b(is|are|was|were|can|will)\b/i, '$1 not');
    return null;
  }
  const DEF_EN = /^((?:A|An|The)\s+)?([A-Za-z][A-Za-z' -]{2,40}?)\s+(is|are|means|refers to|is called|is defined as)\s+(.{8,})$/;
  function genEn(text, B, max) {
    const all = sentencesOf(text, 'en').filter(s => !/[?]$/.test(s));
    let ss = all.filter(s => s.split(' ').length <= B.words + 6 && s.split(' ').length >= 5); if (ss.length < 3) ss = all;
    const ks = terms(text, 'en', 30), out = [], used = new Set(), types = B.types;
    const put = q => { if (out.length >= max || used.has(q.body)) return; used.add(q.body); out.push(q); };
    const defs = all.map(s => { const m = s.match(DEF_EN); if (!m) return null; const term = m[2].trim(); if (term.split(' ').length > 4 || /^(it|this|that|there|these|those|he|she|they|we|one|which)\b/i.test(term)) return null; // التعريف الحقيقي يبدأ باسم أو وصف، لا بخبر عابر
      const def = m[4].replace(/[.;]+$/, '').replace(/^that\s+/i, ''); if (!/^(means|refers|is called|is defined)/i.test(m[3]) && !/^(a|an|the|one|any|when|people|food|something|someone)\b/i.test(def)) return null;
      return { s, term, verb: m[3], def }; }).filter(Boolean);
    if (types.includes('match') && defs.length >= 3) { const ps = shuffle(defs).slice(0, 5).map(d => ({ t: d.term, m: d.def.split(' ').slice(0, 10).join(' ') + (d.def.split(' ').length > 10 ? '…' : '') })); put({ qtype: 'match', body: 'Match each term with its meaning.', options: ps, answer: '', level: 'understand' }); }
    if (types.includes('short')) {
      defs.slice(0, 2).forEach(d => put({ qtype: 'short', body: `What ${/^are$/i.test(d.verb) ? 'are' : 'is'} ${d.term.toLowerCase()}?`, options: [], answer: d.def, level: 'remember' }));
      all.map(s => s.match(/^(.{12,120}?)\s+because\s+(.{6,})$/i)).filter(Boolean).slice(0, 2).forEach(m => put({ qtype: 'short', body: `Give the reason: ${m[1].replace(/[,;]+$/, '')}.`, options: [], answer: 'Because ' + m[2].replace(/[.;]+$/, ''), level: 'understand' }));
    }
    const kinds = types.filter(k => ['mcq', 'tf', 'blank'].includes(k)); let i = 0;
    const room = max - (B.lv.includes('evaluate') ? 1 : 0);
    for (const s of shuffle(ss)) {
      if (out.length >= room) break;
      const t = shuffle(ks.slice(0, 18)).find(k => new RegExp('\\b' + rx(k) + '\\b', 'i').test(s)); if (!t) continue;
      const found = s.match(new RegExp('\\b' + rx(t) + '\\b', 'i'))[0], gap = s.replace(found, '______');
      const others = shuffle(ks.filter(k => k !== t && !s.toLowerCase().includes(k) && !k.includes(t) && !t.includes(k) && k.split(' ').length === t.split(' ').length));
      const k = kinds[i++ % kinds.length];
      if (k === 'tf') { const f = Math.random() < .5 ? falsify(s) : null; put({ qtype: 'tf', body: f || s, options: [], answer: f ? 'False' : 'True', level: 'understand' }); }
      else if (k === 'mcq' && others.length >= 2) put({ qtype: 'mcq', body: gap, options: shuffle([{ t, ok: true }, ...others.slice(0, B.opts - 1).map(x => ({ t: x }))]), answer: '', level: 'remember' });
      else put({ qtype: 'blank', body: gap, options: [{ t }], bank: shuffle([t, ...others.slice(0, 2)]), answer: t, level: 'remember' });
    }
    if (B.lv.includes('evaluate')) put({ qtype: 'essay', body: 'In your own words, what is the main idea of the text? Do you agree with it? Give two reasons.', options: [], answer: '', level: 'evaluate' });
    return out;
  }
  function genAr(text, B, max) {
    if (!A.genFromText) return [];
    let qs = []; try { qs = A.genFromText(text, { max, types: B.types }).qs || []; } catch (_) { return []; }
    return qs.filter(q => B.types.includes(q.qtype === 'essay' ? 'short' : q.qtype)).slice(0, max).map(q => {
      if (q.qtype !== 'mcq' || q.options.length <= B.opts) return q;
      const ok = q.options.filter(o => o.ok), no = q.options.filter(o => !o.ok);
      return { ...q, options: shuffle([...ok, ...no.slice(0, B.opts - ok.length)]) };
    });
  }

  // ---------- الأهداف ----------
  function objectives(ti, ks, B, skill, english) {
    const k2 = ks.slice(0, 3), ar = k2.join('، '), en = k2.join(', ');
    const kid = B === BANDS.k || B === BANDS.p1;
    const O = {
      remember: [english ? `أن يتعرف الطالب على ${kid ? 'أهم' : ''} مفردات «${ti}»${ar ? ': ' + ar : ''} وينطقها نطقاً صحيحاً.` : `أن ${kid ? 'يسمّي' : 'يعدّد'} الطالب المفاهيم الأساسية في «${ti}»${ar ? ' مثل: ' + ar : ''}.`,
        english ? `Students will be able to recognise and pronounce the key words of “${ti}”${en ? ': ' + en : ''}.` : `Students will be able to name the key ideas of “${ti}”${en ? ', e.g. ' + en : ''}.`],
      understand: [kid ? `أن يعبّر الطالب شفهياً عن فكرة «${ti}» بجمل قصيرة.` : `أن يوضّح الطالب الفكرة الرئيسة في «${ti}» بأسلوبه الخاص.`, kid ? `Students will be able to talk about “${ti}” in short, simple sentences.` : `Students will be able to explain the main idea of “${ti}” in their own words.`],
      apply: [english ? `أن يستخدم الطالب مفردات الدرس وتراكيبه في ${kid ? 'جمل بسيطة من حياته' : 'مواقف تواصلية جديدة'}.` : `أن يطبّق الطالب ما تعلّمه في «${ti}» على ${kid ? 'أمثلة من حياته' : 'مواقف جديدة'}.`, english ? `Students will be able to use the new words and structures in ${kid ? 'simple sentences about their own life' : 'new communicative situations'}.` : `Students will be able to apply what they learn about “${ti}” to ${kid ? 'examples from daily life' : 'new situations'}.`],
      analyze: [`أن يقارن الطالب بين ${k2.length > 1 ? k2[0] + ' و' + k2[1] : 'عناصر «' + ti + '»'} ويستنتج العلاقة بينهما.`, `Students will be able to compare ${k2.length > 1 ? k2[0] + ' and ' + k2[1] : 'the parts of “' + ti + '”'} and infer how they are related.`],
      evaluate: [`أن يبدي الطالب رأيه في قضية تتصل بـ«${ti}» ويدعمه بدليلين.`, `Students will be able to give an opinion on an issue related to “${ti}” and support it with two pieces of evidence.`],
      create: [english ? `أن ينتج الطالب فقرة أو عرضاً قصيراً بالإنجليزية عن «${ti}».` : `أن يقترح الطالب حلاً أو منتجاً يوظّف فيه «${ti}».`, english ? `Students will be able to produce a short paragraph or presentation about “${ti}”.` : `Students will be able to design a solution or product that uses “${ti}”.`],
    };
    const SK = {
      reading: { understand: [`أن يستخرج الطالب الفكرة العامة و${kid ? 'معلومة صريحة' : 'التفاصيل المهمة'} من نص «${ti}».`, `Students will be able to find the main idea and ${kid ? 'one clear detail' : 'key details'} in the text “${ti}”.`] },
      grammar: { understand: [`أن يميّز الطالب صيغة القاعدة المستهدفة في «${ti}» ويذكر متى تُستخدم.`, `Students will be able to identify the form of the target structure and say when it is used.`], apply: [`أن يكوّن الطالب جملاً صحيحة بالقاعدة المستهدفة.`, `Students will be able to write correct sentences using the target structure.`] },
      writing: { apply: [`أن يكتب الطالب ${kid ? 'جملاً قصيرة' : 'فقرة منظمة'} عن «${ti}» مراعياً علامات الترقيم.`, `Students will be able to write ${kid ? 'short sentences' : 'a well-organised paragraph'} about “${ti}” with correct punctuation.`] },
      listening: { understand: [`أن يلتقط الطالب المعلومات الأساسية من مقطع مسموع عن «${ti}».`, `Students will be able to catch the key information in a listening text about “${ti}”.`], apply: [`أن يتحاور الطالب مع زميله عن «${ti}» بعبارات مناسبة.`, `Students will be able to hold a short dialogue about “${ti}” with a partner.`] },
    };
    return B.lv.map(lv => ({ lv, t: (SK[skill] || {})[lv] || O[lv] }));
  }

  // ---------- الاستراتيجيات حسب المرحلة ----------
  const ALL = ['k', 'p1', 'p2', 'm', 'h'], YOUNG = ['k', 'p1'], MID = ['p1', 'p2'], UP = ['p2', 'm', 'h'], TOP = ['m', 'h'];
  const STRAT = [
    [ALL, '', ['فكر – زاوج – شارك', 'Think–Pair–Share'], ['يفكر كل طالب في سؤال عن «{t}» ثم يناقش زميله ثم يشارك الصف.', 'Students think about a question on “{t}”, discuss it in pairs, then share with the class.']],
    [YOUNG, '', ['التعلم باللعب', 'Learning through play'], ['لعبة بطاقات مصورة: يسحب الطالب بطاقة تخص «{t}» ويسمّيها أو يمثّلها.', 'Picture-card game: a student picks a card about “{t}” and names or mimes it.']],
    [YOUNG, '', ['الأنشودة والحركة', 'Songs and movement'], ['ترديد جملة إيقاعية بحركات تتضمن: {k}.', 'Chant a short rhythmic line with actions using: {k}.']],
    [MID, '', ['التعلم بالمحطات', 'Learning stations'], ['محطة قراءة، ومحطة تمارين، ومحطة عملية — تتنقل المجموعات كل ٥ دقائق.', 'Reading, practice and hands-on stations; groups rotate every 5 minutes.']],
    [UP, '', ['جيكسو (مجموعات الخبراء)', 'Jigsaw'], ['توزع أجزاء الدرس ({k}) على خبراء يعودون لمجموعاتهم للشرح.', 'Split the lesson ({k}) among expert groups who return to teach their home groups.']],
    [UP, '', ['الخريطة الذهنية', 'Mind map'], ['خريطة مركزها «{t}» وفروعها: {k}.', 'A mind map with “{t}” in the centre and branches: {k}.']],
    [TOP, '', ['المناظرة المصغّرة', 'Mini debate'], ['فريقان: مؤيد ومعارض لقضية تتصل بـ«{t}»، لكل فريق دقيقتان وأدلة.', 'Two teams argue for and against an issue linked to “{t}”, two minutes each with evidence.']],
    [ALL, '', ['بطاقة الخروج', 'Exit ticket'], ['يذكر الطالب شيئاً تعلّمه وسؤالاً ما زال لديه.', 'Each student gives one thing learned and one question they still have.']],
    [ALL, 'en', ['جدار المفردات', 'Word wall'], ['تعلّق كلمات الدرس ({k}) بصور، ويستخدم كل طالب كلمة في جملة.', 'Put the lesson words ({k}) on the wall with pictures; each student uses one in a sentence.']],
    [ALL, 'en', ['تمثيل المعنى', 'Total Physical Response'], ['يستمع الطلاب للكلمة أو الأمر ويؤدون حركته.', 'Students hear a word or instruction and act it out.']],
    [UP, 'en', ['فجوة المعلومات', 'Information gap'], ['لكل طالب نصف المعلومة عن «{t}»، ويكملها بسؤال زميله بالإنجليزية.', 'Each partner holds half of the information about “{t}” and asks questions in English to complete it.']],
    [UP, 'en', ['القراءة التبادلية', 'Reciprocal reading'], ['أدوار في المجموعة: ملخّص، سائل، موضّح، متنبئ.', 'Group roles: summariser, questioner, clarifier, predictor.']],
  ];

  // ---------- سير الحصة: [اسم المرحلة, النسبة, الإجراء] ----------
  const FLOW = {
    '': [[['التمهيد', 'Warm-up'], .1, ['{hook} عن «{t}» ومراجعة التعلم السابق.', '{hookEn} about “{t}” and review of previous learning.']], [['العرض', 'Presentation'], .35, ['تقديم المفاهيم ({k}) بالأمثلة والوسائل.', 'Present the key ideas ({k}) with examples and aids.']], [['النشاط', 'Activity'], .3, ['{s}', '{sEn}']], [['التقويم', 'Assessment'], .15, ['أسئلة تقويم بنائي لقياس الفهم.', 'Quick formative questions to check understanding.']], [['الغلق', 'Closure'], .1, ['يلخّص الطلاب ما تعلموه، ثم الواجب.', 'Students sum up, then homework.']]],
    reading: [[['التمهيد', 'Warm-up'], .1, ['{hook} وتوقّع موضوع النص «{t}».', '{hookEn}; predict what “{t}” is about.']], [['قبل القراءة', 'Pre-reading'], .2, ['تقديم المفردات الجديدة: {k}.', 'Pre-teach vocabulary: {k}.']], [['أثناء القراءة', 'While-reading'], .35, ['قراءة سريعة للفكرة العامة ثم قراءة متأنية للتفاصيل.', 'Skim for the gist, then scan and read closely for details.']], [['بعد القراءة', 'Post-reading'], .25, ['{s}', '{sEn}']], [['الغلق', 'Closure'], .1, ['بطاقة خروج وإعلان الواجب.', 'Exit ticket and homework.']]],
    vocab: [[['التمهيد', 'Warm-up'], .1, ['{hook} يستدعي كلمات يعرفها الطلاب.', '{hookEn} to recall known words.']], [['التقديم', 'Presentation'], .3, ['المعنى والنطق والكتابة لكل كلمة: {k}.', 'Meaning, pronunciation and spelling of: {k}.']], [['التدريب', 'Practice'], .3, ['مطابقة الكلمة بالصورة أو التعريف.', 'Match words with pictures or definitions.']], [['الإنتاج', 'Production'], .2, ['{s}', '{sEn}']], [['الغلق', 'Closure'], .1, ['لعبة تذكّر سريعة والواجب.', 'Quick recall game and homework.']]],
    grammar: [[['التمهيد', 'Warm-up'], .1, ['موقف قصير تظهر فيه القاعدة طبيعياً.', 'A short situation where the structure appears naturally.']], [['التقديم', 'Presentation'], .25, ['استنتاج الشكل والمعنى والاستخدام من أمثلة.', 'Elicit form, meaning and use from examples.']], [['التدريب المقيّد', 'Controlled practice'], .3, ['أكمل، ورتّب، وصحّح الخطأ.', 'Gap-fill, reorder and error correction.']], [['الإنتاج الحر', 'Free production'], .25, ['{s}', '{sEn}']], [['الغلق', 'Closure'], .1, ['جملة من كل طالب بالقاعدة، ثم الواجب.', 'Each student says one sentence with the structure; homework.']]],
    writing: [[['التمهيد', 'Warm-up'], .1, ['{hook} وعصف ذهني حول «{t}».', '{hookEn}; brainstorm “{t}”.']], [['النموذج', 'Model text'], .2, ['تحليل نص نموذجي: التنظيم وأدوات الربط.', 'Analyse a model text: structure and linking words.']], [['التخطيط', 'Planning'], .15, ['مخطط للأفكار والمفردات: {k}.', 'Plan ideas and vocabulary: {k}.']], [['الكتابة والمراجعة', 'Writing and peer review'], .45, ['كتابة المسودة ثم مراجعة الزميل بقائمة تحقق.', 'Draft, then peer-check with a checklist.']], [['الغلق', 'Closure'], .1, ['قراءة نموذجين والواجب.', 'Share two pieces; homework.']]],
    listening: [[['التمهيد', 'Warm-up'], .1, ['{hook} وتوقّع المسموع.', '{hookEn}; predict what you will hear.']], [['قبل الاستماع', 'Pre-listening'], .2, ['المفردات المفتاحية: {k}.', 'Key vocabulary: {k}.']], [['الاستماع', 'While-listening'], .3, ['استماع للفكرة العامة ثم للتفاصيل.', 'Listen for gist, then for detail.']], [['المحادثة', 'Speaking'], .3, ['{s}', '{sEn}']], [['الغلق', 'Closure'], .1, ['تغذية راجعة على النطق والواجب.', 'Pronunciation feedback and homework.']]],
  };

  function build(inp) {
    const text = inp.text || '', english = !!inp.english, B = BANDS[band(inp.grade)], bk = band(inp.grade), skill = english ? inp.skill || '' : '';
    const tl_ = A._lessonText ? A._lessonText.lang(text || inp.title || '') : '';
    const src = tl_ === 'en' ? 'en' : tl_ === 'mix' && english ? 'en' : 'ar';
    const first = (sentencesOf(text, src)[0] || '').split(' ').slice(0, 8).join(' ');
    const title = inp.title || first || (english ? 'Lesson' : 'الدرس');
    const ks = terms(text, src, B.terms);
    const ss = sentencesOf(text, src);
    const sm = text ? summary(ss, ks, B.sm, B.words) : [];
    const max = Math.max(3, Math.min(25, +inp.max || B.q));
    const qs = text ? (src === 'en' ? genEn(text, B, max) : genAr(text, B, max)) : [];
    const f = s => s.replace(/\{t\}/g, title).replace(/\{k\}/g, ks.slice(0, 4).join(src === 'en' ? ', ' : '، ') || title);
    const fit = shuffle(STRAT.filter(s => s[0].includes(bk) && (!s[1] || english)));
    const pref = english ? fit.filter(s => s[1] === 'en').slice(0, 2).concat(fit.filter(s => !s[1])) : fit;
    const strat = pref.slice(0, 4).sort((a, b) => (a[2][1] === 'Exit ticket') - (b[2][1] === 'Exit ticket')).map(s => ({ n: s[2], d: [f(s[3][0]), f(s[3][1])] }));
    const young = bk === 'k' || bk === 'p1';
    const hook = young ? ['صورة أو مجسّم أو قصة قصيرة', 'A picture, object or short story'] : ['سؤال مثير أو موقف حياتي', 'A thought-provoking question or real-life situation'];
    const flow = FLOW[skill] || FLOW[''], dur = Math.max(20, Math.min(120, +inp.dur || 45));
    let spent = 0;
    const tl = flow.map(([n, p, d], i) => { const m = i === flow.length - 1 ? dur - spent : Math.round(dur * p); spent += m;
      return { n, m, d: [0, 1].map(j => f(d[j].replace('{hook}', hook[0]).replace('{hookEn}', hook[1]).replace('{s}', strat[0].n[0] + ': ' + strat[0].d[0]).replace('{sEn}', strat[0].n[1] + ': ' + strat[0].d[1]))) }; });
    const obj = objectives(title, ks, B, skill, english);
    const hw = young ? [[`لوّن أو ارسم ما يعبّر عن «${title}» واذكر كلمتين تعلمتهما.`, `Draw or colour something about “${title}” and say two words you learned.`]]
      : bk === 'p2' ? [[`اكتب ٣ جمل عن «${title}» مستخدماً كلمات الدرس.`, `Write three sentences about “${title}” using the lesson words.`], [`ارسم خريطة مفاهيم لـ«${title}».`, `Draw a concept map for “${title}”.`]]
        : [[`اكتب فقرة من ${bk === 'm' ? '٦' : '١٠'} أسطر عن «${title}» بمثال من الواقع.`, `Write a ${bk === 'm' ? '60–80' : '120–150'}-word paragraph about “${title}” with a real-life example.`], [`ابحث عن معلومة إضافية عن «${title}» ووثّق مصدرها.`, `Find one more fact about “${title}” and note its source.`]];
    const diff = {
      low: [[`بطاقة مفردات مصورة: ${ks.slice(0, 3).join('، ') || title}.`, `Picture word card: ${ks.slice(0, 3).join(', ') || title}.`], [english ? 'جمل ناقصة بقائمة كلمات، وعمل مع زميل داعم.' : 'خطوات موجّهة وأسئلة تذكّر، وعمل مع زميل داعم.', english ? 'Sentence frames with a word bank and a supportive partner.' : 'Guided steps, recall questions and a supportive partner.']],
      high: young ? [['يقود لعبة المفردات ويكوّن جملة جديدة.', 'Lead the word game and make a new sentence.']] : [[`مهمة إثرائية: تطبيق واقعي على «${title}» يعرضه في دقيقتين.`, `Extension: present a real-world link to “${title}” in two minutes.`], ['سؤال مفتوح للتحليل والإبداع وقيادة مجموعة.', 'An open higher-order question and a group leader role.']],
    };
    const mats = [['السبورة التفاعلية', 'Interactive board'], ['الكتاب المدرسي', 'Textbook'], ['بطاقات العمل', 'Worksheets'], young ? ['بطاقات مصورة', 'Flashcards'] : ['عرض تقديمي', 'Slides']].concat(skill === 'listening' ? [['ملف صوتي وسماعة', 'Audio and speaker']] : []);
    // لكل كلمة مثال من النص، ولا تتكرر الجملة نفسها مثالاً مرتين
    const usedEx = new Set(), vocab = english && src === 'en' ? ks.map(w => { const ex = ss.find(s => !usedEx.has(s) && new RegExp('\\b' + rx(w), 'i').test(s) && s.split(' ').length <= B.words + 8) || ''; usedEx.add(ex); return { w, ex }; }) : [];
    return { title, english, src, skill, grade: inp.grade, band: bk, dur, outLang: inp.outLang || 'ar', ks, obj, sm, vocab, qs, strat, tl, hw, diff, mats };
  }

  A.lessonAssist = build;
  A.lessonMeta = { GRADES, SKILLS, LV, gradeLabel, gradeEn, band };
})();
