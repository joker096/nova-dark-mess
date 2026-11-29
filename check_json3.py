import json, re
with open('src/locales/en.json') as f:
    content = f.read()

# Check around position 63455
print('Around 63455:')
print(repr(content[63400:63500]))
print('---')

# Also check if the root object closes properly
# Find the last closing brace
last_brace = content.rfind('}')
print(f'Last brace at: {last_brace}')
print(f'Content after last brace: {repr(content[last_brace+1:])}')