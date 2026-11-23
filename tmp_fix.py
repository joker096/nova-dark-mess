import re
p = "docs/mess-landing-extracted/index.html"
s = open(p, encoding='utf-8').read()

repls = [
 ('<div class="eyebrow"><i>01</i> Продукт</div>',
  '<div class="eyebrow"><i>01</i> <span data-i18n="showcase.eyebrow">01 / Продукт</span></div>'),
 ('<h2 id="h-show" class="rv split-words">Один мессенджер. <em class="ac">Четыре</em> мира внутри.</h2>',
  '<h2 id="h-show" class="rv split-words" data-i18n="showcase.title" data-i18n-html>Один мессенджер. <em class="ac">Четыре</em> мира внутри.</h2>'),
 ('<div class="eyebrow"><i>02</i> Возможности</div>',
  '<div class="eyebrow"><i>02</i> <span data-i18n="features.eyebrow">02 / Возможности</span></div>'),
 ('<h2 id="h-feat" class="rv split-words">Всё, что нужно. <em class="ac">И ничего лишнего.</em></h2>',
  '<h2 id="h-feat" class="rv split-words" data-i18n="features.title" data-i18n-html>Всё, что нужно. <em class="ac">И ничего лишнего.</em></h2>'),
 ('<p class="lead rv">Привычный функционал в стиле лучших мессенджеров — но с приватностью, которая не зависит от чьих-то обещаний.</p>',
  '<p class="lead rv" data-i18n="features.lead">Привычный функционал в стиле лучших мессенджеров — но с приватностью, которая не зависит от чьих-то обещаний.</p>'),
 ('<div class="eyebrow"><i>03</i> Старт</div>',
  '<div class="eyebrow"><i>03</i> <span data-i18n="how.eyebrow">03 / Старт</span></div>'),
 ('<h2 id="h-how" class="rv split-words">Три шага — и вы в <em class="ac">безопасном чате</em></h2>',
  '<h2 id="h-how" class="rv split-words" data-i18n="how.title" data-i18n-html>Три шага — и вы в <em class="ac">безопасном чате</em></h2>'),
 ('<div class="eyebrow"><i>04</i> Безопасность</div>',
  '<div class="eyebrow"><i>04</i> <span data-i18n="security.eyebrow">04 / Безопасность</span></div>'),
 ('<h2 id="h-sec" class="rv split-words">Приватность как <em class="ac">архитектура,</em> а не опция</h2>',
  '<h2 id="h-sec" class="rv split-words" data-i18n="security.title" data-i18n-html>Приватность как <em class="ac">архитектура,</em> а не опция</h2>'),
 ('<p class="lead rv" style="margin-top:22px">Мы не просим доверять — мы убираем то, чему приходится доверять.</p>',
  '<p class="lead rv" style="margin-top:22px" data-i18n="security.lead">Мы не просим доверять — мы убираем то, чему приходится доверять.</p>'),
 ('<div class="eyebrow"><i>+</i> Обход блокировок</div>',
  '<div class="eyebrow"><i>+</i> <span data-i18n="bypass.eyebrow">+ / Обход блокировок</span></div>'),
 ('<h2 id="h-byp" class="rv split-words">Пять уровней, чтобы связь <em class="ac">не пропала</em></h2>',
  '<h2 id="h-byp" class="rv split-words" data-i18n="bypass.title" data-i18n-html>Пять уровней, чтобы связь <em class="ac">не пропала</em></h2>'),
 ('<div class="eyebrow"><i>05</i> Сравнение</div>',
  '<div class="eyebrow"><i>05</i> <span data-i18n="compare.eyebrow">05 / Сравнение</span></div>'),
 ('<h2 id="h-cmp" class="rv split-words">Сравнение с <em class="ac">Telegram и Signal</em></h2>',
  '<h2 id="h-cmp" class="rv split-words" data-i18n="compare.title" data-i18n-html>Сравнение с <em class="ac">Telegram и Signal</em></h2>'),
 ('<div class="eyebrow"><i>06</i> Тарифы</div>',
  '<div class="eyebrow"><i>06</i> <span data-i18n="premium.eyebrow">06 / Тарифы</span></div>'),
 ('<h2 id="h-prem" class="rv split-words">Бесплатно — для общения. <em class="ac">Премиум — для стиля.</em></h2>',
  '<h2 id="h-prem" class="rv split-words" data-i18n="premium.title" data-i18n-html>Бесплатно — для общения. <em class="ac">Премиум — для стиля.</em></h2>'),
 ('<div class="eyebrow"><i>07</i> Скачать</div>',
  '<div class="eyebrow"><i>07</i> <span data-i18n="download.eyebrow">07 / Скачать</span></div>'),
 ('<h2 id="h-dl" class="rv split-words">Установите <em class="ac">сегодня</em></h2>',
  '<h2 id="h-dl" class="rv split-words" data-i18n="download.title" data-i18n-html>Установите <em class="ac">сегодня</em></h2>'),
 ('<div class="eyebrow"><i>08</i> FAQ</div>',
  '<div class="eyebrow"><i>08</i> <span data-i18n="faq.eyebrow">08 / FAQ</span></div>'),
 ('<h2 id="h-faq" class="rv split-words">Частые <em class="ac">вопросы</em></h2>',
  '<h2 id="h-faq" class="rv split-words" data-i18n="faq.title" data-i18n-html>Частые <em class="ac">вопросы</em></h2>'),
 ('<h2 id="h-fin" class="rv split-words">Ваши разговоры — <em class="ac">только ваши.</em></h2>',
  '<h2 id="h-fin" class="rv split-words" data-i18n="final.title" data-i18n-html>Ваши разговоры — <em class="ac">только ваши.</em></h2>'),
]

for old,new in repls:
    if old in s:
        s = s.replace(old,new)
    else:
        print("NOT FOUND:", old[:50])

open(p,'w',encoding='utf-8').write(s)
print("done")
PYEOF
python3 /tmp/fix.py