with open('src/locales/en.json', 'r') as f:
    content = f.read()

# Find the end of settings in original
idx = content.find('"settings": {')
print('Settings starts at:', idx)

depth = 0
for i in range(idx, len(content)):
    if content[i] == '{':
        depth += 1
    elif content[i] == '}':
        depth -= 1
        if depth == 0:
            print('Settings ends at:', i)
            print('Context:', repr(content[i:i+50]))
            break