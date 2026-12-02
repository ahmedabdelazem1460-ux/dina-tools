/* بيانات خاصة بمدارس دينا — تُحمَّل عند الحاجة فقط على منصة دينا (APP_CONFIG.db='dina') ولا تدخل الحزمة ولا المنصة الأم.
   المصدر: ملفات «جدول اختبارات الفترة الثانية (المرحلة الابتدائية)» الموقّعة من مديرة المدرسة + ملفات موسوعة دينا للصفوف 1–6.
   تُسجَّل كمصادر في المهارة العامة (A.xsAddSet / A.encAddSet) فتظهر في نافذة «استيراد» بصفحتي جداول الاختبارات وموسوعة دينا. */
(function () {
  const A = window.APP; if (!A || !A.xsAddSet || !A.encAddSet) return;
  const pg = (a, b) => 'من صفحة ' + a + ' الى صفحة ' + b;
  const DAYS = [['الأحد', '1448/6/26', '2026-12-06'], ['الاثنين', '1448/6/27', '2026-12-07'], ['الثلاثاء', '1448/6/28', '2026-12-08'], ['الأربعاء', '1448/6/29', '2026-12-09'], ['الخميس', '1448/7/1', '2026-12-10'], ['الأحد', '1448/7/4', '2026-12-13'], ['الاثنين', '1448/7/5', '2026-12-14'], ['الثلاثاء', '1448/7/6', '2026-12-15']];
  const R = (d, s, p) => ({ d: DAYS[d][0], h: DAYS[d][1], g: DAYS[d][2], s, p: Array.isArray(p) ? p : [['', p]] });
  const PR = { signs: [['مديرة المدرسة', 'أماني عصام مساوى']] };
  const G = {
    'الأول الابتدائي': { rows: [R(0, 'الرياضيات', pg(47, 88)), R(1, 'لغتي', pg(158, 210)), R(2, 'العلوم', pg(46, 83)),
      R(3, 'اللغة الإنجليزية', [['Family and friends', 'Unit 2 ; Play time pg 14 and 15'], ['', 'Unit 3 ; This is my nose pg 20 and 21'], ['We Can', 'Unit 2 ; My body pg 12 to 15'], ['', 'Unit 3 ; My family pg 20 and 22']]),
      R(4, 'الدراسات الإسلامية', [['التوحيد', pg(29, 33)], ['الفقه', pg(58, 70)]])], pr: PR },
    'الثاني الابتدائي': { v: [
      { l: 'نسخة البنات', rows: [R(0, 'الرياضيات', pg(68, 121)), R(1, 'لغتي', pg(89, 118)), R(2, 'العلوم', pg(74, 120)),
        R(3, 'اللغة الإنجليزية', [['We can', 'Unit 3 – Things we do Pg. 20-27'], ['', 'Unit 4 – beautiful nature Pg. 28-35'], ['Family and Friends', 'Unit 1 - our new things Pg. 8-13']]),
        R(4, 'الدراسات الإسلامية', [['الفقه', pg(54, 68)], ['التوحيد', pg(24, 29)]])] },
      { l: 'نسخة البنين', rows: [R(0, 'الرياضيات', pg(68, 121)), R(1, 'لغتي', pg(89, 118)), R(2, 'العلوم', pg(74, 120)),
        R(3, 'اللغة الإنجليزية', [['We can', 'Unit 2 we are wearing blue pg 12 to 15'], ['', 'Unit 3 ; what are you doing ? pg 20 to 25'], ['Family and friends', 'Unit 1 ; Our new things pg 8 & 9'], ['', 'Unit 2 ; They are happy now pg 14 to 17']]),
        R(4, 'الدراسات الإسلامية', [['الفقه', pg(54, 68)], ['التوحيد', pg(24, 29)]])] }], pr: PR },
    'الثالث الابتدائي': { rows: [R(0, 'الرياضيات', [['الفصل الثاني (الجمع)', pg(53, 103)]]), R(1, 'لغتي', [['وحدة ربوع بلادي + وحدة أخلاق المسلم', pg(62, 112)]]), R(2, 'العلوم', pg(80, 125)),
      R(3, 'اللغة الإنجليزية', [['Family and Friends', 'pg. 20 – 42'], ['We can', 'pg. 10-20']]), R(4, 'الدراسات الإسلامية', [['التوحيد', pg(29, 36)], ['الفقه', pg(52, 76)]])], pr: PR },
    'الرابع الابتدائي': { rows: [R(0, 'الرياضيات', pg(78, 135)), R(1, 'لغتي', pg(92, 119)), R(2, 'العلوم', pg(96, 169)), R(3, 'اللغة الإنجليزية', [['Family and Friends', 'pg. 14 – 33'], ['Top Goal 1', 'pg. 22 – 28']]),
      R(4, 'الدراسات الاجتماعية', pg(41, 77)), R(5, 'الدراسات الإسلامية', [['التوحيد', pg(27, 35)], ['الحديث', pg(57, 76)], ['الفقه', pg(103, 116)]]), R(6, 'المهارات الرقمية', 'وحدة عالمي المتصل'),
      R(7, 'المهارات الحياتية', [['وحدة مهاراتي في الحياة + وحدة مسكني + وحدة ملبسي', pg(43, 77)]])], pr: PR },
    'الخامس الابتدائي': { rows: [R(0, 'الرياضيات', pg(76, 138)), R(1, 'لغتي', pg(65, 104)), R(2, 'العلوم', pg(82, 137)), R(3, 'اللغة الإنجليزية', [['Family and Friends', 'pg. 16 - 29'], ['Top Goal 2', 'pg. 22 - 29']]),
      R(4, 'الدراسات الاجتماعية', pg(40, 78)), R(5, 'الدراسات الإسلامية', [['التوحيد', pg(40, 58)], ['الحديث والسيرة', pg(83, 97)], ['الفقه والسلوك', pg(142, 167)]]), R(6, 'المهارات الرقمية', pg(62, 148)),
      R(7, 'المهارات الحياتية', [['وحدة مهاراتي في الحياة + وحدة مسكني', pg(29, 64)]])], pr: PR },
    'السادس الابتدائي': { rows: [R(0, 'الرياضيات', pg(75, 162)), R(1, 'لغتي', pg(65, 120)), R(2, 'العلوم', pg(80, 132)), R(3, 'اللغة الإنجليزية', [['Top Goal', 'Unit 2 – Life style Pg. 22-32'], ['', 'Unit 3 – interests Pg. 34-44'], ['Family and Friends', 'Unit 1 pg. 8-10']]),
      R(4, 'الدراسات الاجتماعية', pg(56, 85)), R(5, 'الدراسات الإسلامية', [['التوحيد', pg(31, 42)], ['الحديث', pg(55, 83)], ['الفقه', pg(114, 131)]]), R(6, 'المهارات الرقمية', pg(61, 123)),
      R(7, 'المهارات الحياتية', [['وحدة الحوادث داخل المنزل + وحدة اختيار الملابس + التخلص من النفايات الصلبة', pg(38, 78)]])], pr: PR }
  };
  A.xsAddSet({ id: 'dina-primary-girls', label: 'الابتدائي — ملفات مديرة المدرسة (قسم البنات)', grades: G });
  A.encAddSet({ id: 'dina-primary-girls', label: 'الابتدائي 1–6 — ملفات الموسوعة الجديدة', grades: {"الأول الابتدائي": [["اللغة الإنجليزية", "1Db8eRSoFLu-wIHkTEQxtRFKTlA6ULUJ0"], ["العلوم", "1j_TmptSlgfqTxuN_xYigd12t--8SuZvM"], ["لغتي", "1BvyGLMCPKMj3YhTlQodJOA5GAmHPFAe6"], ["الرياضيات", "1La_iZovBE6seTbkoU8fW9Gtljynm7_GP"], ["الدراسات الإسلامية", "1TNVq-ybqLtrErOJFTj48fPMoeEXQ4zOb"]], "الثاني الابتدائي": [["اللغة الإنجليزية", "12aeVtHoKIKyMG6fV2Qacaw6WI0KYhal4"], ["العلوم", "1rY3v6vSeZU1NX5oAsjq4rQ4o7nmtfK0e"], ["لغتي", "1C1jzUeVx_1QIAlEC0E1p93VXfKLIOJ1G"], ["الرياضيات", "1ArwNEnRBZqnGSQpYzCgagkZM-LfWNtaN"], ["الدراسات الإسلامية", "1iq4lRnIE1wOuWn_JsFNXmSviM_tjGpOm"]], "الثالث الابتدائي": [["اللغة الإنجليزية", "1k3Y0jQBo2NR8hg7DeGVWBrm6gQDsdr9N"], ["العلوم", "1srWcXMbaI1Xbz-0BeoC24mAyw4W_Xv-r"], ["لغتي", "1chqRrJL_RYTKUwZ3vnJ03p4eqzht4Wh7"], ["الرياضيات", "1lZEkU0AE1oUXVccF5hlLAwNfL9j2KzXZ"], ["الدراسات الإسلامية", "1duXYWFQDKtmjXUgKW44o1x4W5_AQsoIp"]], "الرابع الابتدائي": [["اللغة الإنجليزية", "1sfB9F0bB9helx5658yOiR62eMoPiyvME"], ["العلوم", "1KTERh2UZ6-p7Rp2uhViQ8r9UOAqltdUH"], ["لغتي", "1rfpf707HRSrjxBfBMCWar_fQzY5FAwj6"], ["الرياضيات", "17iQRiLFCkMHb4E0JNnDOzmpt652TUbIS"], ["المهارات الحياتية", "1Geo65EK4RfmB8glflm4mhs0596nyXByH"], ["المهارات الرقمية", "1WFHMa85nTUoAGJOzrYsjAFQCfaDWUepB"], ["الدراسات الإسلامية", "14rHBy5WF3zdEuGcJWdW89Qgi8UOHhmHv"], ["الدراسات الاجتماعية", "1g1skly6d_yvh3v0OBnxtvLHKAHwXKIul"]], "الخامس الابتدائي": [["اللغة الإنجليزية", "1dzSK86kJmzgrh5qX2LM2sfVBcXDwJ1JU"], ["العلوم", "1Py6sWF6UZXqhwyiV0pL8V9Dow3PYgjXP"], ["لغتي", "1dpqbxmj7Krp8KUgtS8Vh2k6WjVHoSz5P"], ["الرياضيات", "1xjNp3CKjZh8OwcSOkQXL5uBzCbejHUSm"], ["المهارات الحياتية", "1iyd2QauTdgjmw3F888B6tG7Ro40ExDHc"], ["المهارات الرقمية", "1MS7YabovU7TNkocORcYNZ-d45dR-uWbu"], ["الدراسات الإسلامية", "1G1EWcEH-QSaE7D1wdKyCF-H9aCpceZng"], ["الدراسات الاجتماعية", "1FbKRQsSaw1DHoqW-pXJ5kwrVIHE5wZY2"]], "السادس الابتدائي": [["اللغة الإنجليزية", "1zchBuunbi5HU24bpEXEeT4rvr_FpQp7l"], ["العلوم", "18Hg_O7980iYapyBqgcVHcb5Gy-Njyd0l"], ["لغتي", "1v8LTw6V_9oobBx6HSv8e2NqVHSak4Y63"], ["الرياضيات", "1lNZkgm1f1UvwB4of8_9S-LyoYSdWbVU3"], ["المهارات الحياتية", "1hItyMhOTq9bnoeTie1sNfPHY1ao5bp-4"], ["المهارات الرقمية", "1xxQWm92iaracXcxkkzZWEojba9EE0QB8"], ["الدراسات الإسلامية", "17fSVf4IZ9EJoIYr48RjuYprmJskSbaMT"], ["الدراسات الاجتماعية", "1PjPsedOe4rQW4ov5kRx2XTZk1BjTVfmj"]]} });
})();
