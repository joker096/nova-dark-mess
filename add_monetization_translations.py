with open('src/locales/en.json', 'r', encoding='utf-8') as f:
    content = f.read()

# Add monetization translations
old = '"monetizationPayoutHistory": "Payout History",'
new = '''"monetizationPayoutHistory": "Payout History",
  "statsOverview": "Overview",
  "monetizationScheduleAll": "All Day",
  "monetizationScheduleDay": "Daytime (8am-10pm)",
  "monetizationScheduleEvening": "Evening (6pm-11pm)",
  "monetizationScheduleCustom": "Custom",
  "monetizationRelevanceBroad": "Broad Reach",
  "monetizationRelevanceBalanced": "Balanced",
  "monetizationRelevanceStrict": "Strict Relevance",
  "monetizationBlocklistPlaceholder": "Categories, advertisers, competitors (comma-separated)",
  "monetizationSaved": "Monetization settings saved",'''

content = content.replace(old, new)
with open('src/locales/en.json', 'w', encoding='utf-8') as f:
    f.write(content)
print('Done EN')