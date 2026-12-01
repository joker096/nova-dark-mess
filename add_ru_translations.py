with open('src/locales/ru.json', 'r', encoding='utf-8') as f:
    content = f.read()

old = '"manageAdmins": "Manage admins",\n    "editDiscussionGroup": "Edit discussion group"'
new = '''"manageAdmins": "Manage admins",
    "monetization": "Монетизация",
    "monetizationDesc": "Настройки рекламы и просмотр доходов",
    "monetizationEnabled": "Включить рекламу",
    "monetizationEnabledDesc": "Показывать спонсорские посты в канале (50% от выручки)",
    "monetizationFloorCpm": "Мин. CPM",
    "monetizationFloorCpmDesc": "Минимальная цена за 1000 показов",
    "monetizationSchedule": "Расписание",
    "monetizationScheduleDesc": "Часы/дни, когда может показываться реклама",
    "monetizationRelevance": "Релевантность",
    "monetizationRelevanceDesc": "Широкий охват ↔ Строгая релевантность",
    "monetizationBlocklist": "Черный список",
    "monetizationBlocklistDesc": "Категории, рекламодатели, конкуренты для исключения",
    "monetizationPreview": "Превью",
    "monetizationPreviewDesc": "Посмотреть, как реклама выглядит в канале",
    "monetizationRevenueNote": "50% выручки автору. Финальная выплата может отличаться.",
    "monetizationPendingPayout": "Ожидаемая выплата",
    "monetizationPayoutHistory": "История выплат",
    "editDiscussionGroup": "Edit discussion group"'''

content = content.replace(old, new)
with open('src/locales/ru.json', 'w', encoding='utf-8') as f:
    f.write(content)
print('Done')