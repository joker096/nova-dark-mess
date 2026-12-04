# Nova Dark Messenger — UI/UX Improvement Plan (Telegram Parity)

## 1. Текущее состояние (выполнено)

### ✅ Компоузер чата (ChatScreen, ChatComposer, NovaComposer)
- Единая система размеров кнопок: `w-10 h-10 sm:w-11 sm:h-11` (40px mobile / 44px desktop)
- Переключение микрофон → кнопка отправки при наличии текста
- Меню вложений, эмодзи-бар, send options — через `COMPOSER_ZINDEX` (слои 10/30)
- VoiceMemoInput: убран полноэкранный `fixed z-[100]` overlay, запись теперь inline-панель

### ✅ Навигация
- BottomNav: FAB и табы через адаптивные размеры
- App.tsx Left Rail: все 5 навигационных кнопок адаптивные
- NovaIconButton: все размеры (32/36/44) приведены к `w-10 h-10 sm:w-11 sm:h-11`

### ✅ Settings примитивы
- `settingsPrimitives.tsx`: `min-w-[56px] min-h-[56px]` (>= 44×44px зона касания)

---

## 2. Дальнейший план улучшений

### Фаза 1: Критические проблемы наложения кнопок (P0)

| # | Компонент | Проблема | Решение | Файл |
|---|-----------|----------|---------|------|
| 1.1 | ChannelScreen | Кнопки заголовка (Поиск, Подписка, Обсуждение, Ещё) могут наезжать на имя канала на узких экранах | Обернуть в `flex-nowrap` или скрывать менее важные при `md:hidden` | `src/components/ChannelScreen.tsx` |
| 1.2 | ChatScreen | Кнопка «Назад» mobile и аватар профиля могут перекрывать друг друга при `lg:hidden` | Проверить z-index стека, добавить `z-10` на навигационную группу | `src/components/chat/ChatHeader.tsx` |
| 1.3 | ChatScreen | Индикатор swipe-back (левый край) и индикатор ответа/пина (правый край) при одновременном свайпе могут накладываться на bubble | Добавить `pointer-events-none` и `z-0` явное, ограничить `max-w` | `src/components/ChatScreen.tsx:5480-5210` |
| 1.4 | ProfileScreen | Quick actions grid (4 колонки) на узких экранах может сжимать иконки | Добавить `min-w-[56px]` на каждую карточку quick action | `src/components/ProfileScreen.tsx:914` |

### Фаза 2: Адаптивность размеров кнопок (P1)

| # | Компонент | Текущее | Целевое | Файл |
|---|-----------|---------|---------|------|
| 2.1 | ChannelScreen | 14 мест с `w-11 h-11` хардкод | Заменить на `COMPOSER_BUTTON.base` | `src/components/ChannelScreen.tsx` |
| 2.2 | ChatScreen | 12 мест с `w-11 h-11` (индикаторы, overlay) | Заменить на адаптивные размеры | `src/components/ChatScreen.tsx` |
| 2.3 | ProfileScreen | 8 мест с `w-11 h-11` (аватар, кнопки навигации) | Заменить на адаптивные размеры | `src/components/ProfileScreen.tsx` |
| 2.4 | SettingsModal | 9 мест с `w-11 h-11` (иконки в тайлах) | Заменить на адаптивные размеры | `src/components/SettingsModal.tsx` |

### Фаза 3: Gesture-взаимодействия (по Telegram) (P1)

| # | Функция | Описание | Приоритет |
|---|---------|----------|-----------|
| 3.1 | Swipe-to-reply на сообщении | Свайп вправо на bubble → открывает инлайн-предпросмотр ответа | 🟡 Medium |
| 3.2 | Swipe-to-pin (лево) | Свайп влево → закрепление сообщения | 🟡 Medium |
| 3.3 | Двойной тап ❤️ | Быстрая реакция сердечком на пульсирующий анимации | 🔴 High |
| 3.4 | Long-press контекстное меню на строке чата | Pin, Archive, Mute, Delete, Mark Read | 🔴 High |
| 3.5 | Pull-to-refresh на списке чатов | Тянуть вниз → обновление списка | 🟢 Low |

### Фаза 4: Визуальная иерархия и обратная связь (P2)

| # | Улучшение | Описание |
|---|-----------|----------|
| 4.1 | Haptic feedback | Добавить вибрацию на все нажатия кнопок (light/medium/heavy) |
| 4.2 | Pressed state | `active:scale-95` на всех кнопках, включая `NovaIconButton` |
| 4.3 | Ripple effect | Wellen-эффект на нажатие (как в Material Design / Telegram) |
| 4.4 | Badge positioning | Бейджи未读 на иконках навигации не должны наезжать на соседние кнопки |

### Фаза 5: Accessibility (P2)

| # | Улучшение | Описание |
|---|-----------|----------|
| 5.1 | Focus ring | Явный `focus-visible:ring-2` на всех кнопках |
| 5.2 | ARIA labels | Все иконк-кнопки имеют `aria-label` |
| 5.3 | Keyboard nav | Tab-порядок логичен, Escape закрывает все overlay |
| 5.4 | Screen reader | Озвучивание состояний кнопок (активен/неактивен, открыт/закрыт) |

---

## 3. Файлы, требующие внимания в первую очередь

### Критические (кнопки могут наезжать друг на друга)
```
src/components/ChannelScreen.tsx   — заголовок канала, кнопки действий с постами
src/components/ChatScreen.tsx      — индикаторы свайпа, overlay view-once
src/components/ProfileScreen.tsx   — quick actions grid, аватарная навигация
src/components/SettingsModal.tsx   — тайлы настроек, иконки в разделах
```

### Средние (размеры неадаптивны)
```
src/components/chat/ChatComposer.tsx   — частично обновлено, осталось 3 места
src/components/BottomNav.tsx           — обновлено FAB, остались иконки меню
src/lib/ui/NovaIconButton.tsx          — обновлено, все размеры адаптивны
```

---

## 4. Метрики приёмки для следующих изменений

| Метрика | Целевое значение |
|---------|-----------------|
| Минимальная зона касания кнопки | 44×44 CSS px |
| z-index слоёв компоузера | не более 7 уровней, задокументированы |
| Адаптивные размеры | `sm:` префикс на всех кнопках компоузера |
| Наложения кнопок | нулевые при открытии любого меню компоузера |
| TypeScript | 0 ошибок в изменённых файлах |

---

## 5. Предложенный порядок реализации

1. **Неделя 1**: Фаза 1 — исправить наложения в ChannelScreen, ChatScreen, ProfileScreen
2. **Неделя 2**: Фаза 2 — заменить хардкод `w-11 h-11` на `COMPOSER_BUTTON` во всех компонентах
3. **Неделя 3**: Фаза 3 — swipe-to-reply, двойной тап ❤️, контекстное меню строки чата
4. **Неделя 4**: Фаза 4-5 — haptic feedback, pressed states, accessibility

---

*Последнее обновление: $(date)*