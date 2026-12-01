with open('src/locales/ru.json', 'r', encoding='utf-8') as f:
    content = f.read()

old = '"monetizationPayoutHistory": "История выплат",'
new = '''"monetizationPayoutHistory": "История выплат",
  "statsOverview": "Обзор",
  "monetizationScheduleAll": "Весь день",
  "monetizationScheduleDay": "Дневное время (8:00-22:00)",
  "monetizationScheduleEvening": "Вечернее время (18:00-23:00)",
  "monetizationScheduleCustom": "Настроить",
  "monetizationRelevanceBroad": "Широкий охват",
  "monetizationRelevanceBalanced": "Сбалансированно",
  "monetizationRelevanceStrict": "Строгая релевантность",
  "monetizationBlocklistPlaceholder": "Категории, рекламодатели, конкуренты (через запятую)",
  "monetizationSaved": "Настройки монетизации сохранены",'''

content = content.replace(old, new)
with open('src/locales/ru.json', 'w', encoding='utf-8') as f:
    f.write(content)
print('Done RU')