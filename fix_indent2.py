with open('src/locales/en.json', 'r', encoding='utf-8') as f:
    content = f.read()

# Fix indentation - all entries should have 4 spaces
lines = content.split('\n')
for i, line in enumerate(lines):
    if '"monetization"' in line or '"monetizationDesc"' in line or '"monetizationEnabled"' in line or '"monetizationEnabledDesc"' in line or '"monetizationFloorCpm"' in line or '"monetizationFloorCpmDesc"' in line or '"monetizationSchedule"' in line or '"monetizationScheduleDesc"' in line or '"monetizationRelevance"' in line or '"monetizationRelevanceDesc"' in line or '"monetizationBlocklist"' in line or '"monetizationBlocklistDesc"' in line or '"monetizationPreview"' in line or '"monetizationPreviewDesc"' in line or '"monetizationRevenueNote"' in line or '"monetizationPendingPayout"' in line or '"monetizationPayoutHistory"' in line:
        if line.startswith('  "') and not line.startswith('    "'):
            lines[i] = '    ' + line.lstrip()

content = '\n'.join(lines)
with open('src/locales/en.json', 'w', encoding='utf-8') as f:
    f.write(content)
print('Done')