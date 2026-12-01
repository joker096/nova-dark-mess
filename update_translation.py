with open('src/locales/en.json', 'r', encoding='utf-8') as f:
    content = f.read()

old = '"manageAdmins": "Manage admins",\n  "editDiscussionGroup": "Edit discussion group"'
new = '''"manageAdmins": "Manage admins",
  "monetization": "Monetization",
  "monetizationDesc": "Manage ad settings and view revenue",
  "monetizationEnabled": "Enable Ads",
  "monetizationEnabledDesc": "Show sponsored posts in your channel (50% revenue share)",
  "monetizationFloorCpm": "Floor CPM",
  "monetizationFloorCpmDesc": "Minimum price per 1000 impressions",
  "monetizationSchedule": "Schedule",
  "monetizationScheduleDesc": "Hours/days when ads may appear",
  "monetizationRelevance": "Relevance",
  "monetizationRelevanceDesc": "Broad reach vs Strict relevance",
  "monetizationBlocklist": "Blocklist",
  "monetizationBlocklistDesc": "Categories, advertisers, competitors to exclude",
  "monetizationPreview": "Preview",
  "monetizationPreviewDesc": "See how ads look in your channel",
  "monetizationRevenueNote": "50% revenue share. Actual payout may vary.",
  "monetizationPendingPayout": "Pending Payout",
  "monetizationPayoutHistory": "Payout History",
  "editDiscussionGroup": "Edit discussion group"'''

content = content.replace(old, new)
with open('src/locales/en.json', 'w', encoding='utf-8') as f:
    f.write(content)
print('Done')