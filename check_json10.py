with open('src/locales/en.json', 'r', encoding='utf-8') as f:
    content = f.read()

# Check what's after dashboard ends (position 99417)
print('After dashboard end:')
print(repr(content[99417:99430]))

# Also check the root object start
root_start = content.index('{')
print(f'Root starts at: {root_start}')

# The root should end at the last brace
last_brace = content.rindex('}')
print(f'Last brace at: {last_brace}')

# Count braces from root start
depth = 0
for i in range(root_start, len(content)):
    if content[i] == '{':
        depth += 1
    elif content[i] == '}':
        depth -= 1
        if depth == 0:
            print(f'Root ends at: {i}, line {content[:i].count(chr(10))+1}')
            print(f'Context: {repr(content[i:i+20])}')
            break