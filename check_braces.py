with open('src/locales/en.json', 'rb') as f:
    content = f.read()

# Count braces in settings
settings_start = content.find(b'"settings": {')
print('Settings starts at:', settings_start)

# Find matching close brace
depth = 0
for i in range(settings_start, len(content)):
    if content[i] == 123:  # {
        depth += 1
    elif content[i] == 125:  # }
        depth -= 1
        if depth == 0:
            print('Settings ends at:', i)
            print('Context:', content[i:i+20])
            break