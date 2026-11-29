import json, re
with open('src/locales/en.json') as f:
    content = f.read()
matches = [(m.start(), m.group()) for m in re.finditer(r'"settings"\s*:', content)]
for pos, match in matches:
    print(f'Position {pos}: {match}')