#!/usr/bin/env python3
"""نقل التعديلات من المنصة الأم (dev) إلى منصة دينا (main) بخطوة واحدة.

الاستخدام (من جذر المشروع، والشجرة نظيفة):
    python3 build/release.py                    # الحالة: ما في dev ولم يصل دينا، مع الترحيلات ونطاقها
    python3 build/release.py send <sha> [<sha>…] # نقل إيداعات محددة (ميزة واحدة) إلى main
    python3 build/release.py send "s360"         # أو بكلمة من عنوان الإيداع
    python3 build/release.py sync               # نقل كل ما في dev (دمج كامل)
    خيارات:  --test   يشغّل t70 وt173 بعد البناء
             --push   يدفع main للمستودعين (almenasa + dina-tools) ثم dev — بأمر المالك فقط

ما تفعله الأداة تلقائياً:
- تحل تعارضات الملفات المولَّدة (dist/platform.js، index.dev.html، docs/MAP.md) وأرقام الإصدار ?v= في الصفحات،
  ثم تعيد البناء. أي تعارض حقيقي في الكود يوقفها ويعرض الملفات.
- تفرز ملفات sql/ المنقولة حسب سطر «-- النطاق:»: العامة تُطبَّق على دينا (بعد التجربة داخل معاملة)،
  و«المنصة الأم فقط» لا تُطبَّق أبداً.
- تتحقق أن config.js يبقى على قاعدة دينا افتراضياً، وتعيد دمج main في dev.
لا تدفع شيئاً بلا --push.
"""
import os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT)
GEN = {'dist/platform.js', 'index.dev.html', 'docs/MAP.md'}
DOCS = {'CLAUDE.md', 'docs/RELEASE.md', 'docs/DB.md', 'docs/CHANGELOG.md'}  # التوثيق: يؤخذ من مصدر النقل
STAMP = re.compile(r"\?v=\d{9,}|window\.DINA_V='\d*'")
URLS = {'almenasa': 'ahmedabdelazem1460-ux/almenasa', 'dina': 'ahmedabdelazem1460-ux/dina-tools'}


def sh(*a, check=True, cap=True):
    r = subprocess.run(a, capture_output=cap, text=True)
    if check and r.returncode: sys.exit(f'✗ فشل: {" ".join(a)}\n{(r.stderr or r.stdout).strip()}')
    return (r.stdout or '').strip()


def git(*a, **k): return sh('git', *a, **k)


def remotes():
    """يعرف اسم كل مستودع من رابطه، ويضيف الناقص (dina-tools) تلقائياً."""
    found = {}
    for line in git('remote', '-v').splitlines():
        name, url = line.split()[:2]
        for key, frag in URLS.items():
            if frag in url.lower(): found.setdefault(key, name)
    if 'dina' not in found:
        git('remote', 'add', 'dina', 'https://github.com/' + URLS['dina']); found['dina'] = 'dina'
    if 'almenasa' not in found: sys.exit('✗ لا يوجد مستودع almenasa بين المستودعات البعيدة')
    return found


def fetch(R):
    for b in ('main', 'dev'):
        git('fetch', '--depth=200', R['almenasa'], f'{b}:refs/remotes/{R["almenasa"]}/{b}', check=False)
    git('fetch', '--depth=200', R['dina'], f'main:refs/remotes/{R["dina"]}/main', check=False)


def scope(path, ref):
    head = git('show', f'{ref}:{path}', check=False).splitlines()[:3]
    for l in head:
        if 'النطاق' in l: return 'core' if 'الأم' in l else 'all'
    n = re.search(r'sql/(\d+)', path)
    return 'all' if n and int(n.group(1)) <= 113 else '?'


def pending(R):
    A = R['almenasa']
    # يستبعد ما نُقل سابقاً بـ cherry-pick (نفس التعديل أو نفس العنوان أو سطر «cherry picked from»)
    out = git('log', '--no-merges', '--reverse', '--cherry-pick', '--right-only', '--format=%h\t%H\t%s', f'{A}/main...{A}/dev')
    on_main = git('log', '--format=%s%n%b', f'{A}/main', '-n', '400')
    res = []
    for l in out.splitlines():
        if not l: continue
        h, full, subj = l.split('\t', 2)
        key = subj.strip()[:28]
        if full in on_main or any(m.startswith(key) for m in on_main.splitlines()): continue
        res.append([h, subj])
    return res


def files_of(sha): return git('show', '--name-only', '--format=', sha).splitlines()


def report_sql(shas, ref):
    sqls = sorted({f for s in shas for f in files_of(s) if f.startswith('sql/') and f.endswith('.sql')})
    if not sqls: print('  القاعدة: لا ترحيلات — لا شيء يُطبَّق على قاعدة دينا.'); return []
    gen = [f for f in sqls if scope(f, ref) == 'all']; core = [f for f in sqls if scope(f, ref) == 'core']; unk = [f for f in sqls if scope(f, ref) == '?']
    if gen: print('  ترحيلات عامة (تُطبَّق على دينا بعد تجربتها داخل معاملة):\n    ' + '\n    '.join(gen))
    if core: print('  ترحيلات للمنصة الأم فقط (لا تُطبَّق على دينا):\n    ' + '\n    '.join(core))
    if unk: print('  ⚠ ترحيلات بلا سطر «-- النطاق:» — حدّد نطاقها قبل النقل:\n    ' + '\n    '.join(unk))
    return gen


def status(R):
    P = pending(R)
    if not P: print('✓ dev ومنصة دينا متطابقتان — لا شيء ينتظر النقل.'); return
    print(f'ينتظر النقل إلى دينا: {len(P)} إيداع\n')
    for sha, subj in P:
        fs = files_of(sha); src = [f for f in fs if f not in GEN and not f.endswith('.html')]
        print(f'  {sha}  {subj[:95]}\n         {len(fs)} ملف' + (f' — أبرزها: {", ".join(src[:4])}' if src else ''))
    print(); report_sql([s for s, _ in P], f'{R["almenasa"]}/dev')
    dm = git('rev-parse', f'{R["dina"]}/main', check=False); am = git('rev-parse', f'{R["almenasa"]}/main', check=False)
    if dm and am and dm != am: print(f'\n⚠ main في dina-tools ({dm[:7]}) يختلف عن main في almenasa ({am[:7]}) — راجع قبل الدفع.')


def resolve_conflicts(docs_side='--theirs'):
    """يحل تعارضات المولَّد وأرقام الإصدار؛ يعيد قائمة التعارضات الحقيقية."""
    real = []
    for f in git('diff', '--name-only', '--diff-filter=U').splitlines():
        if f in GEN:
            git('checkout', '--ours', '--', f); git('add', f); continue
        if f in DOCS:
            git('checkout', docs_side, '--', f); git('add', f); continue
        if f.endswith('.html'):
            blobs = [git('show', f':{i}:{f}', check=False) for i in (1, 2, 3)]
            if all(blobs):
                norm = [STAMP.sub(lambda m: '?v=0000000000' if m.group(0).startswith('?') else "window.DINA_V=''", b) for b in blobs]
                tmp = [f'/tmp/rel_{i}' for i in range(3)]
                for p, b in zip(tmp, norm): open(p, 'w', encoding='utf-8').write(b + '\n')
                r = subprocess.run(['git', 'merge-file', '-p', tmp[1], tmp[0], tmp[2]], capture_output=True, text=True)
                if r.returncode == 0:
                    open(f, 'w', encoding='utf-8').write(r.stdout); git('add', f); continue
        real.append(f)
    return real


def build_and_check(test):
    print('· بناء الحزمة…'); print('  ' + sh('python3', 'build/build.py'))
    sh('python3', 'build/build.py', '--check')
    cfg = open('config.js', encoding='utf-8').read()
    if not re.search(r"dina", cfg): sys.exit('✗ config.js لا يشير إلى قاعدة دينا — أوقفتُ النقل.')
    if test:
        srv = subprocess.Popen(['python3', '-m', 'http.server', '8766'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        import time, atexit; atexit.register(srv.terminate); time.sleep(1.5)
        for t in ('t70.js', 't173.js'):
            print(f'· اختبار {t}…'); r = subprocess.run(['node', f'tests/{t}'], capture_output=True, text=True)
            print('  ' + ('✓ نجح' if r.returncode == 0 else '✗ فشل:\n' + (r.stdout + r.stderr)[-1500:]))
            if r.returncode: sys.exit(1)


def transfer(R, args, whole):
    if git('status', '--porcelain', '--untracked-files=no'): sys.exit('✗ الشجرة فيها تعديلات غير مودعة — أودعها أو خبّئها أولاً.')
    A = R['almenasa']; back = git('rev-parse', '--abbrev-ref', 'HEAD')
    P = pending(R)
    if whole: picks = [s for s, _ in P]
    else:
        picks = []
        for a in args:
            hit = [s for s, subj in P if s.startswith(a) or a in subj]
            if not hit: sys.exit(f'✗ «{a}» لا يطابق أي إيداع ينتظر النقل. شغّل الأداة بلا أوامر لرؤية القائمة.')
            picks += [h for h in hit if h not in picks]
    if not picks: print('✓ لا شيء ينتظر النقل.'); return
    print(f'سأنقل {len(picks)} إيداع إلى main:'); [print('  ' + s) for s in picks]
    gen = report_sql(picks, f'{A}/dev')
    git('checkout', '-B', 'main', f'{A}/main')
    if whole:
        r = subprocess.run(['git', 'merge', '--no-ff', '--no-edit', f'{A}/dev', '-m', 'نقل كل ما في dev إلى منصة دينا'], capture_output=True, text=True)
        if r.returncode:
            real = resolve_conflicts()
            if real: git('merge', '--abort', check=False); git('checkout', back); sys.exit('✗ تعارض حقيقي في: ' + ', '.join(real))
            git('commit', '--no-edit')
    else:
        for s in picks:
            r = subprocess.run(['git', 'cherry-pick', '-x', s], capture_output=True, text=True)
            if r.returncode:
                real = resolve_conflicts()
                if real:
                    git('cherry-pick', '--abort', check=False); git('checkout', back)
                    sys.exit(f'✗ تعارض حقيقي عند {s} في: {", ".join(real)}\n  غالباً يعتمد على إيداع سابق لم يُنقل — شغّل الأداة بلا أوامر وانقله معه.')
                if git('diff', '--cached', '--name-only'): git('-c', 'core.editor=true', 'cherry-pick', '--continue')
                else: git('cherry-pick', '--skip')
    try: build_and_check('--test' in sys.argv)
    except SystemExit:
        git('reset', '--hard', check=False); git('checkout', back, check=False)
        print('✗ أُلغي النقل وأُعيدت الفروع كما كانت.'); raise
    if git('status', '--porcelain', '--untracked-files=no'): git('commit', '-am', 'بناء الحزمة بعد النقل إلى دينا')
    print('\n✓ main جاهز محلياً:'); print('  ' + git('log', '--oneline', '-1'))
    git('checkout', back)
    if back == 'dev':
        r = subprocess.run(['git', 'merge', '--no-edit', 'main', '-m', 'دمج main في dev بعد النقل'], capture_output=True, text=True)
        if r.returncode:
            if resolve_conflicts('--ours'): git('merge', '--abort', check=False); print('⚠ لم يُدمج main في dev تلقائياً — يحتاج مراجعة.')
            else: git('commit', '--no-edit'); sh('python3', 'build/build.py'); git('commit', '-am', 'بناء', check=False)
    if '--push' in sys.argv:
        for rem in (R['almenasa'], R['dina']):
            print(f'· دفع main إلى {rem}…'); git('-c', 'push.negotiate=true', 'push', rem, 'main:main')
        if back == 'dev': git('-c', 'push.negotiate=true', 'push', R['almenasa'], 'dev:dev')
        print('✓ نُشر: منصة دينا تتحدث خلال دقائق.')
    else:
        print('\nلم يُدفع شيء. للنشر بعد موافقة المالك:  python3 build/release.py push')
    if gen: print('\n⚠ تذكير: طبّق الترحيلات العامة أعلاه على قاعدة دينا (موصل Supabase) قبل أو مع النشر.')


def push_only(R):
    for rem in (R['almenasa'], R['dina']):
        print(f'· دفع main إلى {rem}…'); git('-c', 'push.negotiate=true', 'push', rem, 'main:main')
    git('-c', 'push.negotiate=true', 'push', R['almenasa'], 'dev:dev', check=False)
    print('✓ تم الدفع.')


if __name__ == '__main__':
    R = remotes(); fetch(R)
    cmd = [a for a in sys.argv[1:] if not a.startswith('--')]
    if not cmd: status(R)
    elif cmd[0] == 'send': transfer(R, cmd[1:], False)
    elif cmd[0] == 'sync': transfer(R, [], True)
    elif cmd[0] == 'push': push_only(R)
    else: sys.exit(__doc__)
