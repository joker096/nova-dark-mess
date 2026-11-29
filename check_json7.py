with open('src/locales/en.json', 'r', encoding='utf-8') as f:
    content = f.read()

# Count braces
open_braces = content.count('{')
close_braces = content.count('}')
print(f'Open braces: {open_braces}')
print(f'Close braces: {close_braces}')
print(f'Difference: {open_braces - close_braces}')

# Check around line 1525
lines = content.split('\n')
print(f'\nLine 1520-1530:')
for i in range(1519, 1530):
    if i < len(lines):
        print(f'{i+1}: {lines[i]}')