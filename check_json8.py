with open('src/locales/en.json', 'r', encoding='utf-8') as f:
    content = f.read()

# Find the extra closing brace by tracking nesting
depth = 0
for i, ch in enumerate(content):
    if ch == '{':
        depth += 1
    elif ch == '}':
        depth -= 1
        if depth < 0:
            print(f'Extra closing brace at position {i}, line {content[:i].count(chr(10))+1}')
            print(f'Context: {repr(content[max(0,i-50):i+50])}')
            break
else:
    print(f'Final depth: {depth}')

# Also check for unmatched braces in the other direction
depth = 0
for i in range(len(content)-1, -1, -1):
    ch = content[i]
    if ch == '}':
        depth += 1
    elif ch == '{':
        depth -= 1
        if depth < 0:
            print(f'Unmatched open brace at position {i}, line {content[:i].count(chr(10))+1}')
            print(f'Context: {repr(content[max(0,i-50):i+50])}')
            break