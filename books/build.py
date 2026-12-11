#!/usr/bin/env python3
"""يبني نسخة المنصة من الكتب التفاعلية والمعمل: python3 books/build.py <madarisera|dina> <src> <out>
المصدر مثبّت بإيداعات محددة. يُستبدل سطر المصمم باسم المنصة بإذن صاحبه (واتساب ٧/١٢/٢٠٢٦: «بإمكانك تغيير ما تشاء»).
كتب الإنجليزي لا تُنسخ (ملك دار نشر خارجية). الدراسات الإسلامية أُضيفت 2026-12-11 بعد إضافتها في موقع صاحبها. التطبيقات وملفات «دون إنترنت» لا تُنسخ."""
import os, re, shutil, subprocess, sys

REPOS = {
    'arabic': '998c3d06b4923883c7491f2f0fc3a16ee490b5d1', 'arabic-mid': '1df60af7a4fe315c11e5a4dae2b73206f608353a',
    'arabic-s2': '8d30f439009c7f989e0f0d1aa852f56c8642f942', 'islamic': '7fc1748154d4edf2ff2b52912fc0f7ce1239f28e',
    'islamic-mid': '8ae357ef5824a6b12846f602c8a3653f2018fc09', 'math': '222bb2bd06bdb8ba55da6b0fa66bfceedbcfed44',
    'math-mid': 'e69d7aa83db9a023eb9ac9032e422a73e2ed7d93', 'math-s2': 'ccf452edabd25e6caec6fb11bb2c637a96a71d2c',
    'science-mid': 'd3d4b6c058cdf74d78df30b96284e157e880aec3', 'science-s2': '36c7f0c268cf0198de913bb69b03d95222bc76e2',
    'science5': '0347f5fb111ed3e2dec06962c5e439587b6fa236', 'social': '45681396c365ab74ac052afada1fb86561773629',
    'Book': '36b7064f54ca7c38277d3b96e30c6c2b91228452',
}
BRANDS = {'madarisera': ('مدارسيرا', 'https://madarisera.com/library.html'),
          'dina': ('مدارس دينا', 'https://dinaschool.madarisera.com/library.html')}
TEXT = ('.html', '.js', '.json', '.css', '.svg', '.webmanifest', '.txt', '.xml')
SKIP_DIR = {'.git', '.github', 'tools', 'node_modules'}
# يُرفع مع كل تغيير في النسخة المنشورة حتى تُحدّث الأجهزة ما حفظته
CACHE_BUMP = 1002
HIDE = '<style>a[href^="#noapp"],a[href$=".apk"],a[href$="offline.zip"],a[href$="-offline.html"]{display:none!important}</style>'
OFFLINE = re.compile(r'islamic\d+-s[12]\.html')  # نسخ «دون إنترنت» للدراسات الإسلامية (ملف واحد كبير) لا تُنسخ
LEFT = re.compile('الشيخي(?![ء-ي])|falkalil', re.I)  # «الشيخين» كلمة في كتاب النحو لا تُلمس


def fetch(src):
    for name, sha in REPOS.items():
        d = os.path.join(src, name)
        if os.path.isdir(os.path.join(d, '.git')):
            continue
        subprocess.run(['git', 'init', '-q', d], check=True)
        subprocess.run(['git', '-C', d, 'fetch', '-q', '--depth', '1', f'https://github.com/Falkalil/{name}.git', sha], check=True)
        subprocess.run(['git', '-C', d, 'checkout', '-q', 'FETCH_HEAD'], check=True)


def back_button(text, brand, home):
    btn = (f'<a id="libBack" href="{home}" aria-label="العودة إلى مكتبة {brand}" style="position:fixed;z-index:30;right:8px;'
           'top:calc(8px + env(safe-area-inset-top));min-height:36px;display:inline-flex;align-items:center;padding:0 12px;border-radius:99px;'
           'background:rgba(8,43,90,.88);color:#fff;font:700 13px/1 Tajawal,sans-serif;text-decoration:none">📚 المكتبة</a>')
    i = text.rfind('</body>')
    return text[:i] + btn + text[i:] if i >= 0 else text + btn


def rebrand(text, brand, is_html):
    text = re.sub(r'تصميم\s*:?\s*(?:أ\.\s*)?فهد\s+الشيخي', brand, text)
    text = re.sub(r'(?:أ\.\s*)?فهد\s+الشيخي', brand, text)
    # روابط التطبيقات والملفات المنزّلة تُخفى، وروابط الموقع تصير داخلية
    text = re.sub(r'https://github\.com/Falkalil/[^\s"\'`<>)]*', '#noapp', text, flags=re.I)
    text = re.sub(r'https://falkalil\.github\.io/Book/?', '/', text, flags=re.I)
    text = re.sub(r'https://falkalil\.github\.io/', '/', text, flags=re.I)
    text = re.sub(r'falkalil\.github\.io', '', text, flags=re.I)
    if is_html:
        i = text.rfind('</head>')
        text = text[:i] + HIDE + text[i:] if i >= 0 else HIDE + text
    return text


def main():
    key, src, out = sys.argv[1], sys.argv[2], sys.argv[3]
    brand, home = BRANDS[key]
    fetch(src)
    shutil.rmtree(out, ignore_errors=True)
    n, bad, backs = 0, [], []
    for repo in REPOS:
        if repo == 'Book':
            continue
        base = os.path.join(src, repo)
        for root, dirs, files in os.walk(base):
            dirs[:] = [d for d in dirs if d not in SKIP_DIR]
            for f in files:
                low = f.lower()
                if low.endswith(('.apk', '.zip', '.md', '.py', '.sh')) or 'offline' in low and low.endswith('.html') or OFFLINE.fullmatch(low):
                    continue
                s = os.path.join(root, f)
                d = os.path.join(out, repo, os.path.relpath(s, base))
                if os.path.getsize(s) > 24 * 1024 * 1024:
                    bad.append('كبير: ' + d)
                    continue
                os.makedirs(os.path.dirname(d), exist_ok=True)
                if low.endswith(TEXT):
                    t = open(s, encoding='utf-8', errors='surrogateescape', newline='').read()
                    t = rebrand(t, brand, low.endswith('.html'))
                    rel = os.path.relpath(d, out).replace(os.sep, '/')
                    if re.fullmatch(r'[\w-]+/(?:grade[\w-]*/|lab/)?index\.html', rel) and ('id="book"' in t or '/lab/' in rel):
                        t = back_button(t, brand, home)
                        backs.append(rel)
                    if low == 'sw.js':
                        t, k = re.subn(r"(const\s+[A-Z_]*CACHE[A-Z_]*\s*=\s*['\"][\w-]*v)(\d+)", lambda m: m.group(1) + str(int(m.group(2)) + CACHE_BUMP), t)
                        if not k:
                            bad.append('عامل خدمة بلا رقم نسخة: ' + d)
                    if LEFT.search(t):
                        bad.append('بقي الاسم: ' + d)
                    open(d, 'w', encoding='utf-8', errors='surrogateescape', newline='').write(t)
                else:
                    shutil.copyfile(s, d)
                n += 1
    media = os.path.join(out, '_lib')
    os.makedirs(os.path.join(media, 'covers'), exist_ok=True)
    for f in os.listdir(os.path.join(src, 'Book', 'covers')):
        if f.endswith('.jpg') and not f.startswith(('english', 'topgoal', 'supergoal')):
            shutil.copyfile(os.path.join(src, 'Book', 'covers', f), os.path.join(media, 'covers', f))
    shutil.copyfile(os.path.join(src, 'Book', 'poster.jpg'), os.path.join(media, 'poster.jpg'))
    # الفيديو يُقص قبل لقطة اسم المصمم في آخره
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', os.path.join(src, 'Book', 'features.mp4'), '-t', '73',
                    '-c:v', 'libx264', '-crf', '27', '-preset', 'veryfast', '-c:a', 'aac', '-movflags', '+faststart',
                    os.path.join(media, 'features.mp4')], check=True)
    open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(
        f'<!DOCTYPE html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url={home}"><title>مكتبة {brand}</title><a href="{home}">مكتبة {brand}</a>')
    total = sum(len(f) for _, _, f in os.walk(out))
    print(f'{key}: {n} ملفاً من الكتب، المجموع {total}، زر المكتبة في {len(backs)} صفحة')
    if bad or total > 20000:
        print('\n'.join(bad[:20]))
        sys.exit('فشل البناء')


if __name__ == '__main__':
    main()
