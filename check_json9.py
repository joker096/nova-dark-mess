with open('src/locales/en.json', 'r', encoding='utf-8') as f:
    content = f.read()

# Find all brace positions
brace_positions = []
for i, ch in enumerate(content):
    if ch in '{}':
        brace_positions.append((i, ch, content[:i].count('\n')+1))

# Print the last 20 braces
for pos, ch, line in brace_positions[-20:]:
    print(f'{pos}: {ch} at line {line}')

# Also check around the settings section
settings_start = content.index('"settings": {')
print(f'\nSettings starts at: {settings_start}')
# Find the matching close brace for settings
depth = 0
for i in range(settings_start, len(content)):
    if content[i] == '{':
        depth += 1
    elif content[i] == '}':
        depth -= 1
        if depth == 0:
            print(f'Settings ends at: {i}, line {content[:i].count(chr(10))+1}')
            print(f'Context: {repr(content[i:i+20])}')
            break

# Check dashboard
dash_start = content.index('"dashboard": {')
print(f'\nDashboard starts at: {dash_start}')
depth = 0
for i in range(dash_start, len(content)):
    if content[i] == '{':
        depth += 1
    elif content[i] == '}':
        depth -= 1
        if depth == 0:
            print(f'Dashboard ends at: {i}, line {content[:i].count(chr(10))+1}')
            print(f'Context: {repr(content[i:i+20])}')
            break