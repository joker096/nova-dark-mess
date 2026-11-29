import json, re
with open('src/locales/en.json') as f:
    content = f.read()

# Check each settings occurrence
positions = [3044, 21911, 40168, 66898, 89400, 90809]
for i, pos in enumerate(positions):
    print(f'Occurrence {i+1} at {pos}:')
    print(repr(content[max(0,pos-50):pos+100]))
    print('---')