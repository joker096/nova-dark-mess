with open('src/locales/en.json', 'r', encoding='utf-8') as f:
    content = f.read()

# Replace all the incorrectly indented lines with proper 4-space indentation
replacements = {
    '      "monetization": "Monetization",': '    "monetization": "Monetization",',
    '    "monetizationDesc": "Manage ad settings and view revenue",': '    "monetizationDesc": "Manage ad settings and view revenue",',
    '  "monetizationEnabled": "Enable Ads",': '    "monetizationEnabled": "Enable Ads",',
    '  "monetizationEnabledDesc": "Show sponsored posts in your channel (50% revenue share)",': '    "monetizationEnabledDesc": "Show sponsored posts in your channel (50% revenue share)",',
    '  "monetizationFloorCpm": "Floor CPM",': '    "monetizationFloorCpm": "Floor CPM",',
    '  "monetizationFloorCpmDesc": "Minimum price per 1000 impressions",': '    "monetizationFloorCpmDesc": "Minimum price per 1000 impressions",',
    '  "monetizationSchedule": "Schedule",': '    "monetizationSchedule": "Schedule",',
    '  "monetizationScheduleDesc": "Hours/days when ads may appear",': '    "monetizationScheduleDesc": "Hours/days when ads may appear",',
    '  "monetizationRelevance": "Relevance",': '    "monetizationRelevance": "Relevance",',
    '  "monetizationRelevanceDesc": "Broad reach vs Strict relevance",': '    "monetizationRelevanceDesc": "Broad reach vs Strict relevance",',
    '  "monetizationBlocklist": "Blocklist",': '    "monetizationBlocklist": "Blocklist",',
    '  "monetizationBlocklistDesc": "Categories, advertisers, competitors to exclude",': '    "monetizationBlocklistDesc": "Categories, advertisers, competitors to exclude",',
    '  "monetizationPreview": "Preview",': '    "monetizationPreview": "Preview",',
    '  "monetizationPreviewDesc": "See how ads look in your channel",': '    "monetizationPreviewDesc": "See how ads look in your channel",',
    '  "monetizationRevenueNote": "50% revenue share. Actual payout may vary.",': '    "monetizationRevenueNote": "50% revenue share. Actual payout may vary.",',
    '  "monetizationPendingPayout": "Pending Payout",': '    "monetizationPendingPayout": "Pending Payout",',
    '  "monetizationPayoutHistory": "Payout History",': '    "monetizationPayoutHistory": "Payout History",',
    '  "editDiscussionGroup": "Edit discussion group",': '    "editDiscussionGroup": "Edit discussion group",',
}

for old, new in replacements.items():
    content = content.replace(old, new)

with open('src/locales/en.json', 'w', encoding='utf-8') as f:
    f.write(content)
print('Done')