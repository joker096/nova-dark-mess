with open('src/locales/en.json', 'rb') as f:
    content = f.read()

# Try to decode with different encodings
try:
    decoded = content.decode('utf-8')
    print('UTF-8 decode OK, length:', len(decoded))
except UnicodeDecodeError as e:
    print('UTF-8 decode error:', e)

# Check for any non-ASCII bytes
for i, b in enumerate(content):
    if b > 127:
        print(f'Non-ASCII at {i}: byte={b} char={chr(b) if b < 256 else "?"} context={content[max(0,i-10):i+10]}')