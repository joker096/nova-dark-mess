with open('src/locales/en.json', 'rb') as f:
    content = f.read()

# Check exact bytes around 63455
print('Bytes 63450-63470:')
for i in range(63450, 63470):
    print(f'  {i}: {content[i]} = {chr(content[i]) if 32 <= content[i] < 127 else "."}')

# Also check if there's a null byte or something
print('\nChecking for null bytes...')
null_pos = content.find(b'\x00')
if null_pos >= 0:
    print(f'Null byte at {null_pos}')
else:
    print('No null bytes')
    
# Check for any control characters
for i, b in enumerate(content):
    if b < 32 and b not in (9, 10, 13):  # tab, newline, carriage return
        print(f'Control char at {i}: byte={b}')