p = "docs/mess-landing-extracted/index.html"
s = open(p, encoding='utf-8').read()

repls = [
 ('<article class="sc-step on" data-i="0">', '<article class="sc-step on" data-i="0" data-i18n-step="0">'),
 ('<article class="sc-step" data-i="1">', '<article class="sc-step" data-i="1" data-i18n-step="1">'),
 ('<article class="sc-step" data-i="2">', '<article class="sc-step" data-i="2" data-i18n-step="2">'),
 ('<article class="sc-step" data-i="3">', '<article class="sc-step" data-i="3" data-i18n-step="3">'),
 ('<li class="step gb rv"><h3>Выберите никнейм</h3>', '<li class="step gb rv" data-i18n-how="0"><h3>Выберите никнейм</h3>'),
 ('<li class="step gb rv" style="--d:.1s"><h3>Сохраните фразу из 12 слов</h3>', '<li class="step gb rv" style="--d:.1s" data-i18n-how="1"><h3>Сохраните фразу из 12 слов</h3>'),
 ('<li class="step gb rv" style="--d:.2s"><h3>Настройте PIN и бэкап</h3>', '<li class="step gb rv" style="--d:.2s" data-i18n-how="2"><h3>Настройте PIN и бэкап</h3>'),
]

for old,new in repls:
    if old in s:
        s = s.replace(old,new)
    else:
        print("NOT FOUND:", old[:50])

open(p,'w',encoding='utf-8').write(s)
print("done")
PYEOF
python3 /tmp/fix3.py