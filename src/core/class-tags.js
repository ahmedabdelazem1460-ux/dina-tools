/* تمييز الفصول في المنصة (يعتمد على clstag.js المشترك): A.clsChip شارة ملونة (بنين/بنات) باختصار ذكي،
   A.clsGender / A.clsShort، A.clsSuggest لاقتراح تصحيح اسم الفصل، A.clsMetaSave لحفظ الإعداد في schools.settings.clsmeta. */
(function () {
  const A = window.APP; if (!A) return;
  const { S, api, esc } = A, T = window.DinaClsTag; if (!T) return;
  const meta = () => (((S.school || {}).settings || {}).clsmeta) || {};
  const secs = () => S.allSections || S.sections || [];
  const secName = sid => { const x = secs().find(q => q.id === sid) || {}; return ((x.name || '') + ' ' + (x.short_name || '')).trim(); };
  const all = () => (A.__clsAll && A.__clsAll.length ? A.__clsAll : (S.allClasses || S.classes || []));
  const find = (id, name) => all().find(c => c.id === id) || (name ? all().find(c => c.name === name) : null) || null;
  const opts = c => ({ meta: meta(), all: all(), secName: secName(c.section_id), secOf: x => secName(x.section_id) });
  A.clsMeta = meta;
  A.clsGender = c => (c ? T.gender(c, meta(), secName(c.section_id)) : '');
  A.clsShort = c => (c ? T.short(c, meta(), all(), x => secName(x.section_id)) : '');
  A.clsAuto = c => (c ? T.autoShort(c) : '');
  /** شارة الفصل: يقبل الفصل نفسه أو معرّفه (والاسم احتياطاً) */
  A.clsChip = (idOrC, name, o) => {
    const c = idOrC && typeof idOrC === 'object' ? idOrC : find(idOrC, name);
    if (!c) return esc(name || '');
    return T.chip(c, Object.assign(opts(c), o || {}));
  };
  A.clsSuggest = n => T.suggest(n);
  /** حفظ تمييز فصل: {g:'b'|'g'|'' , s:'اختصار'|''} — الفارغ يعيده للتلقائي */
  A.clsMetaSave = async (id, patch) => {
    const m = { ...meta() }, cur = { ...(m[id] || {}), ...patch };
    Object.keys(cur).forEach(k => { if (!cur[k]) delete cur[k]; });
    if (Object.keys(cur).length) m[id] = cur; else delete m[id];
    const settings = { ...(S.school.settings || {}), clsmeta: m };
    const r = await api.updateSchool(S.school.id, { settings });
    S.school.settings = (r && r.settings) || settings;
  };
})();
