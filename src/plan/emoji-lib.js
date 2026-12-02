/* مكتبة الأيقونات (إيموجي) المشتركة: A.EMOJI (تصنيفات جاهزة) + A.emojiPick(input, onPick) نافذة اختيار قابلة لأي استخدام لاحق
   (موسوعة دينا، البنود، الأنشطة…). لا تعتمد على أي بيانات مدرسة. بحث بالكلمة، آخر المستخدمة تُحفظ على الجهاز. */
(function () {
  const A = window.APP; if (!A) return; const { $, esc } = A;
  const E = (s) => s.trim().split(/\s+/);
  A.EMOJI = [
    { k: 'study', n: 'دراسة وتعليم', e: E('📚 📖 📘 📗 📙 📕 📓 📒 📝 ✏️ 🖊️ ✍️ 🎓 🏫 🧑‍🏫 👨‍🏫 👩‍🏫 🎒 📐 📏 🧮 🗂️ 📋 📌 📎 🔖 🗒️ 🧾 💡 🧠 🏅 🏆 🥇 🎖️ 🌟 ⭐ ✅ 🎯') },
    { k: 'subj', n: 'المواد الدراسية', e: E('🧮 ➕ ➗ 📊 📈 📉 🔬 🧪 ⚗️ 🧬 ⚛️ 🔭 🪐 🌍 🗺️ 🧭 🏛️ 🕌 🕋 📿 ☪️ 🇬🇧 🇸🇦 🔤 🔠 🔡 🅰️ 🗣️ 💬 📜 🖥️ 💻 ⌨️ 🖱️ 🤖 🔎 🧩 ♟️ 🎨 🖌️ 🎭 🎵 🎶 ⚽ 🏃 🥋 ⛹️') },
    { k: 'skills', n: 'مهارات وتفكير', e: E('🧠 💭 🤔 🔍 🔑 🗝️ 🛠️ 🔧 ⚙️ 🧰 🚀 🌱 🌿 🌳 🌈 ☀️ 🌙 ⭐ ✨ 🔥 💪 🤝 👏 🙌 👍 🙏 ❤️ 💙 💚 🧡 💛 🤲') },
    { k: 'school', n: 'مدرسة وإدارة', e: E('🏫 🚌 🔔 ⏰ ⌛ 📅 🗓️ 🗒️ 📢 📣 📬 📨 📧 📞 ☎️ 📱 🖨️ 📁 📂 🗃️ 🗄️ 🔒 🔓 🆔 📍 🧑‍💼 👥 👪 👨‍👩‍👧 🩺 🍎 🥪 🧃 🚸 ⚠️ ℹ️ ❓ ❗') },
    { k: 'fun', n: 'ألعاب وأنشطة', e: E('🎮 🕹️ 🎲 🎯 🎪 🎨 🎬 📷 🎤 🎧 🎸 🥁 🎹 🏀 ⚽ 🏐 🏓 🏊 🚴 ♟️ 🧸 🎈 🎉 🎊 🎁 🏕️ ⛺ 🔭 🚀 ✈️ 🚗 🚂 🛶') },
    { k: 'nature', n: 'طبيعة وحيوانات', e: E('🐱 🐶 🐻 🐼 🦁 🐯 🐘 🦒 🐪 🦅 🦉 🐦 🐢 🐟 🐬 🦋 🐝 🐞 🌸 🌼 🌻 🌹 🍀 🌵 🌴 🍃 🌊 ⛰️ 🏜️ ☁️ ⛅ 🌧️ ❄️ ⚡ 🌋') },
    { k: 'food', n: 'طعام', e: E('🍎 🍌 🍇 🍉 🍓 🍊 🥕 🥦 🌽 🍞 🥛 🍚 🍗 🥚 🍕 🍔 🍪 🍫 🍰 🥤 💧 🍵 ☕ 🍯 🥜 🥗') },
    { k: 'faces', n: 'وجوه ومشاعر', e: E('😀 😃 😄 😁 😊 🙂 😍 🤩 😎 🤓 🥳 😇 🤗 😌 😴 🤔 😮 😢 😡 👧 👦 🧒 👩 👨 🧑 👶') },
    { k: 'sym', n: 'رموز وأشكال', e: E('🔵 🟦 🔷 🔹 🟢 🟩 🟡 🟨 🟠 🟧 🔴 🟥 🟣 🟪 ⚫ ⚪ ◼️ ◻️ ▶️ ⏩ ⬆️ ⬇️ ⬅️ ➡️ ↩️ 🔄 ✔️ ❌ ➕ ➖ ♻️ 🔰 🔶 💠') }
  ];
  const RK = 'emoji_recent';
  const recent = () => { try { return JSON.parse(localStorage.getItem(RK) || '[]'); } catch (_) { return []; } };
  const remember = e => { try { const r = [e].concat(recent().filter(x => x !== e)).slice(0, 16); localStorage.setItem(RK, JSON.stringify(r)); } catch (_) { } };
  // كلمات للبحث (عربي) لأشهر الأيقونات
  const KW = { '📚': 'كتب مراجعة', '🧮': 'رياضيات حساب', '✍️': 'لغتي كتابة', '🔬': 'علوم مجهر', '🇬🇧': 'انجليزي لغة', '🕌': 'اسلامية مسجد دين', '🧭': 'اجتماعيات بوصلة', '💻': 'رقمية حاسب', '💡': 'حياتية فكرة', '🧬': 'احياء', '⚗️': 'كيمياء', '⚛️': 'فيزياء', '🏛️': 'تاريخ', '🪐': 'فضاء ارض', '🔎': 'بحث', '📊': 'احصاء ادارة', '🎯': 'هدف قدرات', '🗓️': 'جدول تقويم اختبار', '📝': 'اختبار ملاحظات', '🏆': 'تميز كأس', '🎓': 'تخرج', '🧠': 'تفكير ذكاء' };
  const css = `.em-m{display:grid;gap:8px}.em-t{display:flex;gap:6px;flex-wrap:wrap}.em-t button{border:2px solid #DCE7F3;background:#fff;border-radius:999px;padding:4px 12px;min-height:36px;font:inherit;font-size:13px;font-weight:700;cursor:pointer;color:#40526a}.em-t button[aria-pressed="true"]{background:#082B5A;border-color:#082B5A;color:#fff}
    .em-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(44px,1fr));gap:4px;max-height:42vh;overflow:auto;padding:4px;border:1px solid #DCE7F3;border-radius:12px;background:#F7FAFD}.em-g button{font-size:26px;line-height:1;min-height:44px;border:0;background:transparent;border-radius:10px;cursor:pointer}.em-g button:hover{background:#E8F4FB}
    .em-t button:focus-visible,.em-g button:focus-visible{outline:3px solid #3AB1DB;outline-offset:1px}`;
  /* A.emojiPick(inputEl, onPick?) — يفتح نافذة اختيار ويكتب الاختيار في الحقل ويستدعي onPick(emoji) */
  A.emojiPick = function (input, onPick) {
    if (!document.getElementById('emoji-css')) { const s = document.createElement('style'); s.id = 'emoji-css'; s.textContent = css; document.head.appendChild(s); }
    let cat = recent().length ? 'recent' : 'study', q = '';
    const m = A.modal(`<h3>اختر أيقونة</h3><div class="em-m"><input class="in" id="emQ" placeholder="ابحث (مثال: رياضيات، كتب، مسجد)" aria-label="بحث"><div class="em-t" id="emT" role="group" aria-label="التصنيف"></div><div class="em-g" id="emG" role="listbox" aria-label="الأيقونات"></div>
      <div class="row" style="gap:8px;justify-content:space-between;align-items:center"><label class="small">أو الصق أيقونة: <input class="in" id="emC" maxlength="8" style="width:90px" aria-label="أيقونة مخصصة"></label><button class="btn ghost" id="emX">إغلاق</button></div></div>`, { sticky: true });
    const all = () => [...new Set(A.EMOJI.flatMap(c => c.e))];
    const list = () => { if (q) return all().filter(e => (KW[e] || '').includes(q) || e === q); return cat === 'recent' ? recent() : (A.EMOJI.find(c => c.k === cat) || A.EMOJI[0]).e; };
    const draw = () => {
      $('#emT').innerHTML = (recent().length ? [['recent', 'الأخيرة']] : []).concat(A.EMOJI.map(c => [c.k, c.n])).map(([k, n]) => `<button type="button" data-c="${k}" aria-pressed="${k === cat && !q}">${esc(n)}</button>`).join('');
      $('#emG').innerHTML = list().map(e => `<button type="button" data-e="${esc(e)}" aria-label="${esc(e)}">${e}</button>`).join('') || '<span class="small muted">لا نتائج</span>';
      document.querySelectorAll('#emT [data-c]').forEach(b => b.onclick = () => { cat = b.dataset.c; q = ''; $('#emQ').value = ''; draw(); });
      document.querySelectorAll('#emG [data-e]').forEach(b => b.onclick = () => done(b.dataset.e));
    };
    const done = e => { remember(e); if (input) { input.value = e; input.dispatchEvent(new Event('input', { bubbles: true })); input.dispatchEvent(new Event('change', { bubbles: true })); } if (onPick) onPick(e); m.close(); };
    $('#emQ').oninput = ev => { q = ev.target.value.trim(); draw(); };
    $('#emC').onchange = ev => { const v = ev.target.value.trim(); if (v) done(v); };
    $('#emX').onclick = () => m.close(); draw();
  };
})();
