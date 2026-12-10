/* الفصل بين الأقسام (sql/158–159):
   - منسوب قسم البنين لا يرى منسوبي قسم البنات ولا العكس في القوائم والاختيارات (قسما البنين الأهلي والعالمي عائلة واحدة).
   - المالك ومن يمنحه «يستعرض كل الأقسام» (schools.settings.xsec) يرى الجميع ويختار «كل الأقسام» أو قسماً بعينه.
   الحماية الفعلية في القاعدة (sec_ok في سياسات الطلاب والمناوبة والمساءلات)، وهذه الوحدة تصفّي القوائم في الواجهة. */
(function () {
  const A = window.APP; if (!A) return;
  const { S, api } = A;
  if (!A.xsecOK) A.xsecOK = () => !!(S.me && (S.me.is_owner || ((((S.school || {}).settings || {}).xsec) || []).includes(S.me.id)));  // تُستبدل في section-groups.js لتشمل الأقسام المحددة (xscope)
  // تصفية الموظفين بعد الدخول (قبل رسم الواجهة)
  if (api && api.boot && !api.demo) {
    const ob = api.boot.bind(api);
    api.boot = async function () {
      const b = await ob();
      try {
        if (b && b.me && !b.me.is_owner && !((((b.school || {}).settings || {}).xsec) || []).includes(b.me.id)) {
          const ids = await api.rpc('sec_staff', {});
          if (Array.isArray(ids) && ids.length) {
            const set = new Set(ids.map(x => typeof x === 'string' ? x : (x && (x.sec_staff || x.id))));
            b.staffAll = b.staff; b.staff = b.staff.filter(x => set.has(x.id));
          }
        }
      } catch (_) { /* إن لم تتوفر الدالة تبقى القائمة كما هي (والقاعدة تحمي البيانات) */ }
      return b;
    };
  }
  // الاسم يبقى معروفاً في السجلات القديمة حتى لو لم يظهر صاحبه في القوائم
  const pn0 = A.personName;
  A.personName = id => pn0(id) || (((S.staffAll || []).find(x => x.id === id) || {}).full_name) || '';
})();
