with open('src/locales/en.json', 'rb') as f:
    content = f.read()

print('Length:', len(content))
print('Bytes at 63450-63470:', content[63450:63470])
print('Bytes at 63430-63470:', content[63430:63470])

# Also check for BOM or other invisible chars
print('First 10 bytes:', content[:10])