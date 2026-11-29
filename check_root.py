with open('src/locales/en.json', 'rb') as f:
    content = f.read()

# Find root object end
depth = 0
for i in range(len(content)):
    if content[i] == 123:  # {
        depth += 1
    elif content[i] == 125:  # }
        depth -= 1
        if depth == 0:
            print('Root ends at:', i)
            print('Context:', content[i:i+20])
            break

print('Total length:', len(content))