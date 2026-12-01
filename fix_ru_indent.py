with open('src/locales/ru.json', 'r', encoding='utf-8') as f:
    content = f.read()

# Fix indentation - all entries should have 4 spaces
lines = content.split('\n')
for i, line in enumerate(lines):
    stripped = line.lstrip()
    if stripped.startswith('"monetization') or stripped.startswith('"editDiscussionGroup"'):
        # Should be exactly 4 spaces
        lines[i] = '    ' + stripped

content = '\n'.join(lines)
with open('src/locales/ru.json', 'w', encoding='utf-8') as f:
    f.write(content)
print('Done')