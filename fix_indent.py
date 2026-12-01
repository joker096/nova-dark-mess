with open('src/locales/en.json', 'r', encoding='utf-8') as f:
    content = f.read()

# Fix indentation
content = content.replace('  "monetization": "Monetization",', '    "monetization": "Monetization",')
content = content.replace('  "monetizationDesc": "Manage ad settings and view revenue",', '    "monetizationDesc": "Manage ad settings and view revenue",')
content = content.replace('  "monetizationEnabled": "Enable Ads",', '    "monetizationEnabled": "Enable Ads",')
content = content.replace('  "monetizationEnabledDesc": "Show sponsored posts in your channel (50% revenue share)",', '    "monetizationEnabledDesc": "Show sponsored posts in your channel (50% revenue share)",')
content = content.replace('  "monetizationFloorCpm": "Floor CPM",', '    "monetizationFloorCpm": "Floor CPM",')
content = content.replace('  "monetizationFloorCpmDesc": "Minimum price per 1000 impressions",', '    "monetizationFloorCpmDesc": "Minimum price per 1000 impressions",')
content = content.replace('  "monetizationSchedule": "Schedule",', '    "monetizationSchedule": "Schedule",')
content = content.replace('  "monetizationScheduleDesc": "Hours/days when ads may appear",', '    "monetizationScheduleDesc": "Hours/days when ads may appear",')
content = content.replace('  "monetizationRelevance": "Relevance",', '    "monetizationRelevance": "Relevance",')
content = content.replace('  "monetizationRelevanceDesc": "Broad reach vs Strict relevance",', '    "monetizationRelevanceDesc": "Broad reach vs Strict relevance",')
content = content.replace('  "monetizationBlocklist": "Blocklist",', '    "monetizationBlocklist": "Blocklist",')
content = content.replace('  "monetizationBlocklistDesc": "Categories, advertisers, competitors to exclude",', '    "monetizationBlocklistDesc": "Categories, advertisers, competitors to exclude",')
content = content.replace('  "monetizationPreview": "Preview",', '    "monetizationPreview": "Preview",')
content = content.replace('  "monetizationPreviewDesc": "See how ads look in your channel",', '    "monetizationPreviewDesc": "See how ads look in your channel",')
content = content.replace('  "monetizationRevenueNote": "50% revenue share. Actual payout may vary.",', '    "monetizationRevenueNote": "50% revenue share. Actual payout may vary.",')
content = content.replace('  "monetizationPendingPayout": "Pending Payout",', '    "monetizationPendingPayout": "Pending Payout",')
content = content.replace('  "monetizationPayoutHistory": "Payout History",', '    "monetizationPayoutHistory": "Payout History",')

with open('src/locales/en.json', 'w', encoding='utf-8') as f:
    f.write(content)
print('Done')