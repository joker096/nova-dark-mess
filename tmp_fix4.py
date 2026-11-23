import re
p = "docs/mess-landing-extracted/index.html"
s = open(p, encoding='utf-8').read()

# Security list items: add data-i18n-sec="0","1","2" to the 3 li elements
# They are: <li class="rv"><svg ...#i-shield...>, <li class="rv"><svg ...#i-key...>, <li class="rv"><svg ...#i-lock...>
s = s.replace('<li class="rv"><svg aria-hidden="true"><use href="#i-shield"/>',
              '<li class="rv" data-i18n-sec="0"><svg aria-hidden="true"><use href="#i-shield"/>', 1)
s = s.replace('<li class="rv"><svg aria-hidden="true"><use href="#i-key"/>',
              '<li class="rv" data-i18n-sec="1"><svg aria-hidden="true"><use href="#i-key"/>', 1)
s = s.replace('<li class="rv"><svg aria-hidden="true"><use href="#i-lock"/>',
              '<li class="rv" data-i18n-sec="2"><svg aria-hidden="true"><use href="#i-lock"/>', 1)

# Bypass levels: add data-i18n-level="0".."4" to the 5 li elements
# They are: <li class="gb rv"><b>1</b>... etc
for i in range(5):
    old = '<li class="gb rv"><b>%d</b>' % (i+1)
    new = '<li class="gb rv" data-i18n-level="%d"><b>%d</b>' % (i, i+1)
    s = s.replace(old, new, 1)

# Compare table rows: add data-i18n-row to each tr
# The rows are in tbody, each starts with <tr><th scope="row">
# We need to add data-i18n-row="0".."7" to each
import re as _re
# Find all <tr><th scope="row"> in the compare table and number them
def add_row_attr(m):
    return m.group(0)  # placeholder, handled below
# Instead, do sequential replacement
tr_pattern = '<tr><th scope="row">'
count = 0
idx = 0
while True:
    pos = s.find(tr_pattern, idx)
    if pos == -1:
        break
    # replace this occurrence
    s = s[:pos] + '<tr data-i18n-row="%d"><th scope="row">' % count + s[pos+len(tr_pattern):]
    idx = pos + len('<tr data-i18n-row="%d"><th scope="row">' % count)
    count += 1
    if count >= 8:
        break

# Premium plan ul lists: add data-i18n-plan
# Basic plan ul: <ul>\n          <li>Сквозное шифрование чатов</li>
# Pro plan ul: <ul>\n          <li>Всё из базового тарифа</li>
s = s.replace('<ul>\n          <li>Сквозное шифрование чатов</li>',
              '<ul data-i18n-plan="premium.basic.features">\n          <li>Сквозное шифрование чатов</li>', 1)
s = s.replace('<ul>\n          <li>Всё из базового тарифа</li>',
              '<ul data-i18n-plan="premium.pro.features">\n          <li>Всё из базового тарифа</li>', 1)

# Download platforms: add data-i18n-dl to each dl element
# <a class="dl gb rv" ... data-platform="android">
s = s.replace('<a class="dl gb rv" href="https://play.google.com/store/apps/details?id=com.messanger.e2e" target="_blank" rel="noopener" data-platform="android">',
              '<a class="dl gb rv" href="https://play.google.com/store/apps/details?id=com.messanger.e2e" target="_blank" rel="noopener" data-platform="android" data-i18n-dl="download.platforms.0">', 1)
# iOS
s = s.replace('<div class="dl soon gb rv" style="--d:.07s" aria-disabled="true"><svg aria-hidden="true"><use href="#i-apple"/>',
              '<div class="dl soon gb rv" style="--d:.07s" aria-disabled="true" data-i18n-dl="download.platforms.1"><svg aria-hidden="true"><use href="#i-apple"/>', 1)
# Desktop
s = s.replace('<div class="dl soon gb rv" style="--d:.14s" aria-disabled="true"><svg aria-hidden="true"><use href="#i-desktop"/>',
              '<div class="dl soon gb rv" style="--d:.14s" aria-disabled="true" data-i18n-dl="download.platforms.2"><svg aria-hidden="true"><use href="#i-desktop"/>', 1)
# Contact (telegram)
s = s.replace('<a class="dl gb rv" href="https://t.me/cvrname/4243" target="_blank" rel="noopener" style="--d:.21s">',
              '<a class="dl gb rv" href="https://t.me/cvrname/4243" target="_blank" rel="noopener" style="--d:.21s" data-i18n-dl="download.platforms.3">', 1)

# FAQ details: add data-i18n-faq="0".."5"
faq_pattern = '<details class="gb rv">'
count = 0
idx = 0
while True:
    pos = s.find(faq_pattern, idx)
    if pos == -1:
        break
    s = s[:pos] + '<details class="gb rv" data-i18n-faq="%d">' % count + s[pos+len(faq_pattern):]
    idx = pos + len('<details class="gb rv" data-i18n-faq="%d">' % count)
    count += 1
    if count >= 6:
        break

open(p,'w',encoding='utf-8').write(s)
print("done")
PYEOF
python3 /tmp/fix4.py