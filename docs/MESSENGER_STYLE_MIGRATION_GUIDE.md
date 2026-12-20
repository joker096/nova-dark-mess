# Руководство по переносу дизайн-системы и адаптивной верстки Vow на мессенджер

Этот документ описывает пошаговый перенос визуального стиля, цветовой системы (Dark / Light), типографики, микро-анимаций и адаптивной архитектуры **Vow** в отдельное приложение-мессенджер **без конфликтов стилей, ошибок сборки, мигания темы и проблем с мобильной версткой**.

---

## 1. Стек и зависимости

В исходном проекте используется связка:

- **React 19** + **Vite** + **TypeScript**
- **Tailwind CSS v4** (`tailwindcss` + `@tailwindcss/vite`, без устаревшего `tailwind.config.js` для каскада)
- **`lucide-react`** — линейные векторные иконки
- **`motion`** (`motion/react`) — плавные появления модальных окон и шторок (опционально; базовые чат-анимации работают на чистом CSS)

Установка в новом проекте:

```bash
npm install lucide-react motion
npm install -D tailwindcss @tailwindcss/vite
```

Подключение плагина в `vite.config.ts`:

```ts
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
});
```

> **Почему это важно:** попытка перенести наш `index.css` в проект на Tailwind CSS v3 сломает `@import "tailwindcss";` и директиву `@custom-variant dark`. Если на целевом проекте стоит v3 — либо обновите его до `@tailwindcss/vite` v4, либо замените шапку CSS на `@tailwind base; @tailwind components; @tailwind utilities;` и перенесите `darkMode: ['selector', '[data-theme="dark"]']` в `tailwind.config.js`.

---

## 2. Порядок переноса без ошибок (Step-by-step)

Переносите слои строго в этой последовательности:

### Шаг 1. Подготовьте `index.html` (viewport + тема до рендера + шрифты)

Чтобы на iOS/Android работали безопасные зоны (`env(safe-area-inset-*)`), а пользователь не видел белую вспышку перед загрузкой темной темы (FOUC), добавьте в `<head>`:

```html
<!doctype html>
<html lang="ru" class="dark">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <meta name="theme-color" content="#0c0a09" />

    <!-- Синхронная инициализация темы ДО монтирования React -->
    <script>
      (function () {
        try {
          var saved = window.localStorage.getItem('app-theme');
          var theme = saved === 'light' ? 'light' : 'dark';
          var root = document.documentElement;
          root.dataset.theme = theme;
          root.style.colorScheme = theme;
          root.classList.toggle('dark', theme === 'dark');
          root.classList.toggle('light', theme === 'light');
          var meta = document.querySelector('meta[name="theme-color"]');
          if (meta) {
            meta.setAttribute('content', theme === 'light' ? '#f8f7f6' : '#0c0a09');
          }
        } catch (e) {}
      })();
    </script>

    <!-- Шрифты с поддержкой кириллицы и латиницы -->
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Unbounded:wght@600;700;900&subset=cyrillic,cyrillic-ext,latin,latin-ext&display=swap"
      rel="stylesheet"
    />
  </head>
  <body class="bg-[var(--vow-page)] text-[var(--vow-text)] antialiased selection:bg-rose-600 selection:text-white">
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

> **Критично:** `viewport-fit=cover` обязателен, иначе `env(safe-area-inset-bottom)` на iPhone с челкой / Dynamic Island вернет `0px`, и нижняя панель ввода прилипнет к домашнему индикатору.

---

### Шаг 2. Инициализируйте Tailwind v4 и защиту каскада `@layer base`

В самом начале `src/index.css` пропишите:

```css
@import "tailwindcss";
@custom-variant dark (&:where(.dark, .dark *, [data-theme="dark"], [data-theme="dark"] *));
```

**Главное правило переноса без конфликтов:** все глобальные сбросы и базовые размеры элементов (`button`, `input`, `select`, `textarea`, `h1..h3`, мобильный `min-height`, `border-radius`) **должны быть обернуты в `@layer base { ... }`**.

В Tailwind CSS v4 правила вне `@layer` имеют больший приоритет, чем utility-классы. Если вынести `button { border-radius: 0.95rem; }` или `button { min-height: 36px; }` за пределы `@layer base`, они перебьют `rounded-full`, `h-10`, `p-2` и сломают геометрию иконок-кнопок.

```css
@layer base {
  body {
    font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
    word-spacing: 0.035em;
  }

  h1, h2, h3, .font-heading {
    font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
    letter-spacing: -0.01em;
    word-spacing: 0.08em;
    text-wrap: pretty;
  }

  h1 { font-weight: 800; }
  h2, h3 { font-weight: 750; }

  button,
  input,
  select,
  textarea {
    font: inherit;
  }

  button, [role="button"], select {
    border-radius: var(--vow-control-radius);
  }

  button,
  [role="button"],
  a,
  select,
  input[type="checkbox"],
  input[type="radio"] {
    touch-action: manipulation;
  }

  button,
  [role="button"] {
    overflow-wrap: break-word;
    word-break: normal;
    text-wrap: pretty;
    line-height: 1.25;
  }

  /* Защита от авто-зума iOS Safari и слишком мелких кнопок на мобильных */
  @media (max-width: 639px) {
    :where(button:not([role="switch"]), [role="button"]:not([role="switch"])) {
      min-height: 36px;
    }

    :where(input, select) {
      min-height: 42px;
    }

    input,
    select,
    textarea {
      font-size: max(16px, 1em);
    }
  }
}
```

---

### Шаг 3. Базовые правила контейнера (без поломки `position: sticky`)

Используйте `overflow-x: clip` вместо `overflow-x: hidden`. Свойство `hidden` создает новый контекст прокрутки и **ломает `position: sticky`** у шапок списка чатов или группировок по дате.

```css
:root {
  color-scheme: dark;
  text-size-adjust: 100%;
  -webkit-text-size-adjust: 100%;
  font-synthesis: none;
  text-rendering: optimizeLegibility;
  -webkit-tap-highlight-color: transparent;
}

html {
  scroll-padding-top: 5rem;
  scrollbar-gutter: stable;
  overflow-x: clip;
  overflow-y: auto;
  max-width: 100vw;
  width: 100%;
}

body {
  min-width: 320px;
  min-height: 100vh;
  min-height: 100dvh;
  overscroll-behavior-x: none;
  overflow-x: clip;
  overflow-y: visible;
  max-width: 100vw;
  width: 100%;
}

#root {
  isolation: isolate;
  width: 100%;
  max-width: 100%;
  overflow-x: clip;
  background:
    radial-gradient(ellipse 85% 48% at 50% -12%, rgb(233 64 87 / 10%), transparent 62%),
    radial-gradient(ellipse 65% 42% at 88% 14%, rgb(139 92 246 / 7%), transparent 56%),
    var(--vow-page);
}

@supports (padding: max(0px)) {
  #root {
    padding-bottom: env(safe-area-inset-bottom);
  }
}

:where(button, [role="button"], a, input, select, textarea, summary):focus-visible {
  outline: 2px solid var(--vow-focus, #fb7185);
  outline-offset: 3px;
}

:where(input, select, textarea),
img {
  max-width: 100%;
}
```

---

### Шаг 4. Настройте переключатель темы (`utils/theme.ts` + `ThemeProvider`)

Чтобы светлая и темная темы синхронно переключали и CSS-переменные (`[data-theme="light"]`), и Tailwind-классы (`dark:`):

```ts
export const THEME_STORAGE_KEY = 'app-theme';
export const THEME_CHANGE_EVENT = 'app:theme-changed';
export type ThemeMode = 'dark' | 'light';

export function applyThemeToDocument(theme: ThemeMode): void {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  root.classList.toggle('dark', theme === 'dark');
  root.classList.toggle('light', theme === 'light');

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', theme === 'light' ? '#f8f7f6' : '#0c0a09');
  }
}
```

---

## 3. Дизайн-токены и палитра (Dark + Light, WCAG AA >= 4.5:1)

Скопируйте эти переменные в `src/index.css`. Все цвета текста проверены на читаемость в обеих темах.

### 3.1. Основные токены приложения и мессенджера

```css
:root {
  /* Общие поверхности и текст (Dark-first, теплый графит stone) */
  --vow-page: #0a0909;
  --vow-surface: #171414;
  --vow-surface-raised: #221e1d;
  --vow-text: #f5f5f4;
  --vow-text-secondary: #e7e5e4;
  --vow-text-subtle: #d6d3d1;
  --vow-text-muted: #a8a29e;
  --vow-border: rgb(255 255 255 / 11%);
  --vow-line: rgb(255 255 255 / 9%);
  --vow-field: #221e1d;
  --vow-brand-text: #E94057;
  --vow-accent: #fb7185;
  --vow-accent-strong: #e11d48;
  --vow-accent-soft: rgb(251 113 133 / 12%);
  --vow-focus: #fb7185;

  /* Геометрия и тени */
  --vow-card-radius: 1.5rem;
  --vow-control-radius: 0.95rem;
  --vow-surface-shadow: 0 18px 48px -34px rgb(0 0 0 / 72%);
  --vow-shadow-card: 0 18px 48px -34px rgb(0 0 0 / 70%);
  --vow-shadow-accent: 0 12px 32px -22px rgb(232 68 104 / 55%);

  /* Хром шапки и нижней навигации */
  --vow-header-bg: rgb(14 12 11 / 78%);
  --vow-header-shadow: inset 0 -1px 0 rgb(255 255 255 / 6%), 0 12px 34px -26px rgb(0 0 0 / 80%);
  --vow-bottom-nav-bg: rgb(22 19 18 / 82%);
  --vow-bottom-nav-shadow: inset 0 1px 0 rgb(255 255 255 / 14%), 0 20px 50px -16px rgb(0 0 0 / 74%);

  /* Анимация и тайминги */
  --vow-motion-fast: 140ms;
  --vow-motion-standard: 220ms;
  --vow-motion-emphasis: 360ms;
  --vow-btn-duration: 160ms;
  --vow-ease-out: cubic-bezier(0.16, 1, 0.3, 1);
  --vow-ease-spring: cubic-bezier(0.2, 0.8, 0.2, 1);
  --vow-btn-ease: cubic-bezier(0.2, 0.8, 0.2, 1);

  /* Специфичные токены мессенджера */
  --vow-chat-shell-bg: #1b1817;
  --vow-chat-shell-shadow: 0 22px 56px -34px rgb(0 0 0 / 75%), 0 2px 10px -4px rgb(0 0 0 / 45%);
  --vow-chat-sidebar-bg: #151312;
  --vow-chat-header-bg: #1c1917;
  --vow-chat-subbar-bg: #161413;
  --vow-chat-canvas-bg: #12100f;
  --vow-chat-footer-bg: #191615;
  --vow-chat-border: rgb(255 255 255 / 10%);

  /* Пузыри: Отправитель (теплый малиновый градиент) и Собеседник (поднятый камень) */
  --vow-chat-sender-solid: #c81e45;
  --vow-chat-sender-bg: linear-gradient(135deg, #d42645 0%, #b8183b 100%);
  --vow-chat-sender-fg: #ffffff;
  --vow-chat-sender-meta: #ffe4e6;
  --vow-chat-sender-border: rgb(255 255 255 / 14%);
  --vow-chat-sender-shadow: 0 8px 20px -10px rgb(212 38 69 / 46%);

  --vow-chat-receiver-bg: #262322;
  --vow-chat-receiver-fg: #f5f5f4;
  --vow-chat-receiver-border: rgb(255 255 255 / 13%);
  --vow-chat-receiver-shadow: 0 4px 14px -8px rgb(0 0 0 / 52%);

  /* Поле ввода (Composer) */
  --vow-chat-composer-bg: #262220;
  --vow-chat-composer-border: rgb(255 255 255 / 20%);
  --vow-chat-composer-border-mobile: rgb(255 255 255 / 26%);
  --vow-chat-input-fg: #fafaf9;
  --vow-chat-input-placeholder: #bdb7b2;
  --vow-field-inset-shadow: inset 0 1px 2px rgb(0 0 0 / 26%);
}

/* Светлая тема */
:root[data-theme="light"] {
  color-scheme: light;
  --vow-page: #f8f7f6;
  --vow-surface: #ffffff;
  --vow-surface-raised: #f1efed;
  --vow-text: #1c1917;
  --vow-text-secondary: #292524;
  --vow-text-subtle: #44403c;
  --vow-text-muted: #57534e;
  --vow-border: rgb(41 37 36 / 12%);
  --vow-line: rgb(68 44 52 / 12%);
  --vow-field: #ffffff;
  --vow-brand-text: #c81e45;
  --vow-accent: #d93661;
  --vow-accent-strong: #c92b53;
  --vow-accent-soft: rgb(217 54 97 / 9%);
  --vow-focus: #be123c;
  --vow-surface-shadow: 0 18px 48px -34px rgb(92 55 65 / 26%);
  --vow-shadow-card: 0 16px 42px -34px rgb(68 35 43 / 30%);

  --vow-header-bg: rgb(255 255 255 / 82%);
  --vow-header-shadow: inset 0 -1px 0 rgb(68 44 52 / 8%), 0 10px 28px -22px rgb(68 44 52 / 22%);
  --vow-bottom-nav-bg: rgb(255 255 255 / 86%);
  --vow-bottom-nav-shadow:
    inset 0 1px 0 #ffffff,
    0 18px 44px -16px rgb(68 44 52 / 26%),
    0 2px 8px -2px rgb(68 44 52 / 8%);

  --vow-chat-shell-bg: #ffffff;
  --vow-chat-shell-shadow: 0 20px 50px -34px rgb(41 37 36 / 22%), 0 2px 10px -4px rgb(41 37 36 / 8%);
  --vow-chat-sidebar-bg: #faf9f7;
  --vow-chat-header-bg: #ffffff;
  --vow-chat-subbar-bg: #f7f5f3;
  --vow-chat-canvas-bg: #f3f1ef;
  --vow-chat-footer-bg: #faf9f8;
  --vow-chat-border: rgb(41 37 36 / 13%);

  --vow-chat-sender-solid: #c81e45;
  --vow-chat-sender-bg: linear-gradient(135deg, #c81e45 0%, #a81538 100%);
  --vow-chat-sender-fg: #ffffff;
  --vow-chat-sender-meta: #ffe4e6;
  --vow-chat-sender-border: rgb(168 21 56 / 22%);
  --vow-chat-sender-shadow: 0 6px 16px -8px rgb(200 30 69 / 28%);

  --vow-chat-receiver-bg: #ffffff;
  --vow-chat-receiver-fg: #1c1917;
  --vow-chat-receiver-border: rgb(41 37 36 / 14%);
  --vow-chat-receiver-shadow: 0 2px 8px -3px rgb(28 25 23 / 8%);

  --vow-chat-composer-bg: #ffffff;
  --vow-chat-composer-border: rgb(41 37 36 / 24%);
  --vow-chat-composer-border-mobile: rgb(41 37 36 / 30%);
  --vow-chat-input-fg: #1c1917;
  --vow-chat-input-placeholder: #57534e;
  --vow-field-inset-shadow: inset 0 1px 2px rgb(28 25 23 / 5%);
}

:root[data-theme="light"] #root {
  background:
    radial-gradient(ellipse 85% 46% at 50% -10%, rgb(225 29 72 / 5.5%), transparent 62%),
    radial-gradient(ellipse 60% 38% at 88% 12%, rgb(124 58 237 / 4%), transparent 56%),
    var(--vow-page);
  color: var(--vow-text);
}
```

### 3.2. Базовые классы кнопок и контролов

```css
/* Тактильная микро-анимация нажатия */
.vow-motion-button {
  transition:
    transform var(--vow-motion-fast) var(--vow-ease-spring),
    background-color var(--vow-motion-fast) ease,
    border-color var(--vow-motion-fast) ease,
    box-shadow var(--vow-motion-fast) ease,
    color var(--vow-motion-fast) ease;
}

.vow-motion-button:active:not(:disabled) {
  transform: scale(0.97);
}

.vow-motion-button:disabled {
  cursor: not-allowed;
}

/* Основная кнопка действия (Отправить / Начать чат / Подтвердить) */
.vow-btn-primary {
  background-image: linear-gradient(180deg, #ff516b 0%, #e94057 54%, #d42645 100%);
  color: #ffffff;
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 34%),
    inset 0 -1px 0 rgb(0 0 0 / 16%),
    0 10px 26px -10px rgb(233 64 87 / 58%);
}

@media (hover: hover) and (pointer: fine) {
  .vow-btn-primary:hover:not(:disabled) {
    background-image: linear-gradient(180deg, #ff6179 0%, #f04b62 54%, #dc2f4d 100%);
    box-shadow:
      inset 0 1px 0 rgb(255 255 255 / 42%),
      inset 0 -1px 0 rgb(0 0 0 / 16%),
      0 14px 32px -10px rgb(233 64 87 / 72%);
  }
}

:root[data-theme="light"] .vow-btn-primary {
  background-image: linear-gradient(180deg, #ef4960 0%, #dc2d4b 56%, #c41d3c 100%);
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 38%),
    inset 0 -1px 0 rgb(0 0 0 / 12%),
    0 10px 24px -10px rgb(200 30 69 / 45%);
}

/* Вторичная кнопка */
.vow-btn-secondary {
  background-image: linear-gradient(180deg, rgb(48 43 42 / 94%) 0%, rgb(31 27 26 / 98%) 100%);
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 12%),
    inset 0 -1px 0 rgb(0 0 0 / 28%),
    0 8px 20px -12px rgb(0 0 0 / 60%);
}

:root[data-theme="light"] .vow-btn-secondary {
  background-image: linear-gradient(180deg, #ffffff 0%, #f5f3f1 100%);
  box-shadow:
    inset 0 1px 0 #ffffff,
    inset 0 -1px 0 rgb(41 37 36 / 5%),
    0 8px 18px -12px rgb(41 37 36 / 20%),
    0 1px 3px rgb(41 37 36 / 6%);
}

/* Матовая стеклянная кнопка-иконка (Назад, Поиск, Меню) */
.vow-icon-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 0.875rem;
  background-image: linear-gradient(180deg, rgb(46 41 40 / 88%) 0%, rgb(30 26 25 / 95%) 100%);
  border: 1px solid rgb(255 255 255 / 12%);
  color: var(--vow-text-secondary);
  backdrop-filter: blur(14px) saturate(150%);
  -webkit-backdrop-filter: blur(14px) saturate(150%);
  box-shadow: inset 0 1px 0 rgb(255 255 255 / 13%), 0 5px 14px -6px rgb(0 0 0 / 52%);
}

:root[data-theme="light"] .vow-icon-btn {
  background-image: linear-gradient(180deg, #ffffff 0%, #f6f4f3 100%);
  border-color: rgb(68 44 52 / 14%);
  color: var(--vow-text-secondary);
  box-shadow:
    inset 0 1px 0 #ffffff,
    0 4px 12px -5px rgb(41 37 36 / 16%),
    0 1px 2px rgb(41 37 36 / 6%);
}

/* Расширение области нажатия на сенсорных экранах до >= 42-44px без раздувания верстки */
@media (pointer: coarse) {
  .vow-icon-btn::after {
    content: '';
    position: absolute;
    inset: -6px;
  }
}
```

---

## 4. Адаптивная архитектура мессенджера

Главный секрет адаптивности мессенджера в том, чтобы на экранах `< 768px` (телефоны) и на планшетах/десктопах `>= 768px` интерфейс не сжимал две колонки до нечитаемого состояния, а переключался между **одноколоночным стеком** и **Split-Pane макетом**.

### 4.1. Оболочка Split-Pane + формула высоты (`100dvh`)

Никогда не задавайте `h-screen` (`100vh`) на мобильных — адресная строка Safari/Chrome съедает низ, и поле ввода уезжает за экран. Используйте `100dvh` и `env(safe-area-inset-bottom)`.

```tsx
const hasActiveChat = Boolean(activeThreadId);

// 1. Сайдбар списка диалогов:
// - на телефоне (< md): скрыт, когда открыт чат; иначе на всю ширину
// - на планшете/ПК (>= md): всегда виден, фиксированная ширина 320px (md:w-80)
const sidebarVisibilityClass = hasActiveChat
  ? 'hidden md:flex w-full md:w-80 shrink-0 border-e border-[var(--vow-chat-border)]'
  : 'flex w-full md:w-80 shrink-0 md:border-e md:border-[var(--vow-chat-border)]';

// 2. Окно переписки:
// - обязателен min-w-0, иначе длинные строки/код сломают flex-контейнер
const chatWindowVisibilityClass = hasActiveChat
  ? 'flex flex-1 min-w-0'
  : 'hidden md:flex flex-1 min-w-0';

// 3. Адаптивная высота контейнера:
const chatHeightClass = hasActiveChat
  ? 'h-[calc(100dvh-6.5rem-env(safe-area-inset-bottom))] flex-1 min-h-0 max-h-full lg:h-[82vh] lg:min-h-[580px]'
  : 'h-[calc(100dvh-9rem-env(safe-area-inset-bottom))] flex-1 min-h-0 max-h-full lg:h-[82vh] lg:min-h-[580px]';
```

Разметка контейнера:

```tsx
<div
  className={`vow-chat-layout vow-screen w-full max-w-5xl mx-auto ${chatHeightClass} flex rounded-2xl sm:rounded-3xl overflow-hidden border border-[var(--vow-chat-border)]`}
>
  <aside className={`${sidebarVisibilityClass} flex-col vow-chat-sidebar`}>
    {/* Поиск, фильтры, список чатов */}
  </aside>

  <main className={`${chatWindowVisibilityClass} flex-col relative vow-chat-pane`}>
    {/* Липкая шапка, лента сообщений flex-1 overflow-y-auto, композер */}
  </main>
</div>
```

CSS для оболочки:

```css
.vow-chat-layout {
  background-color: var(--vow-chat-shell-bg, var(--vow-surface));
  border-color: var(--vow-chat-border, var(--vow-line)) !important;
  box-shadow: var(--vow-chat-shell-shadow, var(--vow-surface-shadow));
}

.vow-chat-layout > * {
  min-width: 0; /* Защита от горизонтального выпирания flex-колонок */
}

.vow-chat-sidebar { background-color: var(--vow-chat-sidebar-bg); }
.vow-chat-pane    { background-color: var(--vow-chat-shell-bg); }
.vow-chat-header  { background-color: var(--vow-chat-header-bg); border-bottom: 1px solid var(--vow-chat-border); }
.vow-chat-feed    {
  background-color: var(--vow-chat-canvas-bg);
  scrollbar-width: thin;
  scrollbar-color: rgb(168 162 158 / 28%) transparent;
}
.vow-chat-composer-bar {
  background-color: var(--vow-chat-footer-bg);
  border-top: 1px solid var(--vow-chat-border);
}

@media (max-width: 640px) {
  .vow-chat-layout {
    border-radius: 1.25rem !important;
  }
}

@media (max-width: 380px) {
  .vow-chat-layout {
    border-radius: 1rem !important;
  }
  .vow-chat-layout [role="log"] {
    padding: 0.75rem;
  }
}
```

---

### 4.2. Строка чата в списке (`.vow-chat-thread-row`)

Чтобы имена, превью сообщений, время и счетчик непрочитанных не наезжали друг на друга даже при ширине `320px` или на длинных переводах:

- Внешняя строка: `min-h-[56px] w-full flex items-center gap-2.5 px-2.5 py-1.5`
- Текстовый блок: `flex-1 min-w-0 text-start`
- Правые метаданные (время, галочка, счетчик непрочитанных): `shrink-0 tabular-nums`
- Имя и превью: `truncate min-w-0` + `dir="auto"` (для смешанных RTL/LTR сообщений)

```css
.vow-chat-thread-row {
  background-color: transparent;
  transition: background-color 140ms ease;
}
.vow-chat-thread-row:hover {
  background-color: rgb(255 255 255 / 4%);
}
:root[data-theme="light"] .vow-chat-thread-row:hover {
  background-color: rgb(28 25 23 / 4%);
}
.vow-chat-thread-row--selected {
  background-color: rgb(233 64 87 / 12%);
}
:root[data-theme="light"] .vow-chat-thread-row--selected {
  background-color: #fff1f3;
}
.vow-avatar-online-ring {
  box-shadow: 0 0 0 2px #10b981;
}
:root[data-theme="light"] .vow-avatar-online-ring {
  box-shadow: 0 0 0 2px #059669;
}
```

---

### 4.3. Пузыри сообщений, статусы прочтения и «печатает...»

Для четкого разделения «своих» и «чужих» сообщений и безопасного переноса сверхдлинных ссылок/слов (без горизонтального скролла):

```css
.vow-chat-bubble {
  padding: 0.6875rem 1rem;
  border-radius: 1.25rem;
  font-size: 0.9375rem;
  line-height: 1.5;
  letter-spacing: -0.004em;
  overflow-wrap: anywhere;
  word-break: break-word;
}

@media (min-width: 640px) {
  .vow-chat-layout .vow-chat-bubble {
    padding: 0.75rem 1.125rem;
    line-height: 1.52;
  }
}

/* Логический острый уголок хвоста (работает одинаково в LTR и RTL!) */
.vow-chat-bubble--sender {
  background-color: var(--vow-chat-sender-solid);
  background-image: var(--vow-chat-sender-bg);
  color: var(--vow-chat-sender-fg);
  border: 1px solid var(--vow-chat-sender-border);
  box-shadow: var(--vow-chat-sender-shadow);
  border-end-end-radius: 0.375rem;
}

.vow-chat-bubble--receiver {
  background-color: var(--vow-chat-receiver-bg);
  color: var(--vow-chat-receiver-fg);
  border: 1px solid var(--vow-chat-receiver-border);
  box-shadow: var(--vow-chat-receiver-shadow);
  border-end-start-radius: 0.375rem;
}

/* Галочки статуса доставки / прочтения */
.vow-read-receipt {
  transition: color 160ms ease, opacity 160ms ease, transform 160ms var(--vow-btn-ease);
}
.vow-read-receipt--sent      { color: var(--vow-text-muted); }
.vow-read-receipt--delivered { color: var(--vow-text-subtle); }
.vow-read-receipt--read      { color: #6ee7b7; }

:root[data-theme="light"] .vow-read-receipt--sent      { color: #57534e !important; }
:root[data-theme="light"] .vow-read-receipt--delivered { color: #44403c !important; }
:root[data-theme="light"] .vow-read-receipt--read      { color: #065f46 !important; }
```

Анимация появления нового сообщения (только композиторные свойства `transform` + `opacity`, 60fps без пересчета layout):

```css
@keyframes vow-message-enter {
  0% {
    opacity: 0;
    transform: translate3d(0, 8px, 0) scale(0.975);
  }
  100% {
    opacity: 1;
    transform: translate3d(0, 0, 0) scale(1);
  }
}

.vow-message-enter {
  animation: vow-message-enter 200ms var(--vow-ease-out) both;
  will-change: transform, opacity;
}

.vow-chat-bubble--sender.vow-message-enter   { transform-origin: bottom right; }
.vow-chat-bubble--receiver.vow-message-enter { transform-origin: bottom left; }
[dir="rtl"] .vow-chat-bubble--sender.vow-message-enter   { transform-origin: bottom left; }
[dir="rtl"] .vow-chat-bubble--receiver.vow-message-enter { transform-origin: bottom right; }
```

Индикатор «Собеседник печатает...»:

```css
@keyframes vow-typing-wave {
  0%, 60%, 100% { transform: translate3d(0, 0, 0); opacity: 0.42; }
  30%           { transform: translate3d(0, -3px, 0); opacity: 1; }
}

.vow-chat-typing-bubble {
  padding: 0.5625rem 0.875rem;
  border-radius: 1.25rem;
  border-end-start-radius: 0.375rem;
  background-color: var(--vow-chat-receiver-bg);
  border: 1px solid var(--vow-chat-receiver-border);
  box-shadow: var(--vow-chat-receiver-shadow);
}

.vow-typing-dots { display: inline-flex; align-items: center; gap: 0.25rem; }
.vow-typing-dot {
  width: 0.375rem;
  height: 0.375rem;
  border-radius: 9999px;
  background-color: var(--vow-brand-text);
  will-change: transform, opacity;
  animation: vow-typing-wave 1.15s cubic-bezier(0.32, 0.72, 0, 1) infinite;
}
.vow-typing-dot:nth-child(2) { animation-delay: 150ms; }
.vow-typing-dot:nth-child(3) { animation-delay: 300ms; }
```

---

### 4.4. Композер (поле ввода сообщения + защита iOS/IME)

```css
.vow-chat-composer-shell {
  background-color: var(--vow-chat-composer-bg);
  border: 1px solid var(--vow-chat-composer-border);
  border-radius: 1.125rem;
  box-shadow: var(--vow-field-inset-shadow);
  transition:
    border-color 160ms var(--vow-btn-ease),
    box-shadow 160ms var(--vow-btn-ease),
    background-color 160ms ease;
}

.vow-chat-composer-shell:focus-within {
  border-color: rgb(233 64 87 / 78%) !important;
  box-shadow: 0 0 0 3px rgb(233 64 87 / 16%), var(--vow-field-inset-shadow) !important;
}

.vow-chat-composer-input,
.vow-chat-composer-shell :where(input, textarea) {
  background-color: transparent !important;
  border: 0 !important;
  box-shadow: none !important;
  color: var(--vow-chat-input-fg) !important;
  caret-color: #E94057;
  font-size: 1rem; /* ровно 16px на телефонах — отключает авто-зум iOS Safari! */
  line-height: 1.45;
}

@media (min-width: 640px) {
  .vow-chat-layout .vow-chat-composer-input {
    font-size: 0.9375rem;
    line-height: 1.5;
  }
}

.vow-chat-composer-input::placeholder,
.vow-chat-composer-shell :where(input, textarea)::placeholder {
  color: var(--vow-chat-input-placeholder) !important;
  opacity: 1;
}

.vow-chat-composer-shell :where(input, textarea):focus,
.vow-chat-composer-shell :where(input, textarea):focus-visible {
  outline: none !important;
  border: 0 !important;
  box-shadow: none !important;
}
```

В JSX для поля ввода обязательно:
1. `dir="auto"` — корректное направление текста на любом языке.
2. `min-w-0 flex-1` — инпут сжимается, не выталкивая кнопку «Отправить».
3. Обработка IME (`e.nativeEvent.isComposing || e.nativeEvent.keyCode === 229`), чтобы нажатие `Enter` при выборе иероглифа/подсказки не отправляло недописанное сообщение.
4. Отдельная строка ошибки **над** строкой композера, а не внутри нее (чтобы панель ввода никогда не переносилась в 2 этажа).

---

### 4.5. Защита от наложений в шапках, баннерах и карточках внутри чата

Паттерн из Vow, который гарантирует отсутствие перекрытий на `320px–768px`:

- Для любой строки с текстом + бейджем/счетчиком используйте **`flex-wrap items-center gap-x-1.5 gap-y-0.5`** на контейнере заголовка и **`min-w-0 flex-1`** на родителе текста.
- Фиксированные элементы (иконки, аватары, кнопки «Назад», время) всегда помечайте **`shrink-0`**.
- У двухколоночных сеток `grid-cols-2` на экстремально узких экранах (`<= 380px`) сбрасывайте сетку в 1 колонку:

```css
@media (max-width: 380px) {
  .vow-screen .grid.grid-cols-2 {
    grid-template-columns: minmax(0, 1fr);
  }
  .vow-screen :where(button, input, select, textarea) {
    min-width: 0;
    max-width: 100%;
  }
}
```

---

## 5. Модалки (Bottom-Sheet), нижняя панель и RTL / Reduced Motion

### 5.1. Адаптивные модальные окна

На десктопе — по центру; на мобильных (`< 640px`) автоматически превращаются в выезжающую снизу шторку (Bottom Sheet) с учетом нижней безопасной зоны:

```tsx
<div className="vow-modal-backdrop fixed inset-0 z-50 flex items-end justify-center bg-stone-950/80 p-0 backdrop-blur-sm sm:items-center sm:p-4">
  <div
    role="dialog"
    aria-modal="true"
    className="max-h-[calc(100dvh-0.75rem)] sm:max-h-[90dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-3xl sm:rounded-3xl border border-[var(--vow-border)] bg-[var(--vow-surface)] p-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] text-start shadow-2xl sm:p-5"
  >
    {/* Контент модалки */}
  </div>
</div>
```

```css
.vow-modal-backdrop {
  background-color: rgb(12 10 9 / 78%) !important;
  backdrop-filter: blur(14px) saturate(115%);
  -webkit-backdrop-filter: blur(14px) saturate(115%);
}

:root[data-theme="light"] .vow-modal-backdrop {
  background-color: rgb(28 25 23 / 42%) !important;
}

.vow-modal-backdrop [role="dialog"] {
  overscroll-behavior: contain;
}
```

### 5.2. Поддержка RTL (арабский, иврит) без дублирования CSS

Вместо `ml-*`, `mr-*`, `pl-*`, `pr-*`, `left-*`, `right-*`, `text-left` всегда используйте **логические свойства Tailwind CSS**:

| Вместо | Используйте |
|---|---|
| `ml-2` / `mr-2` | `ms-2` / `me-2` |
| `pl-8` / `pr-8` | `ps-8` / `pe-8` |
| `left-2.5` / `right-2.5` | `start-2.5` / `end-2.5` |
| `text-left` / `text-right` | `text-start` / `text-end` |
| `border-r` | `border-e` |
| Стрелка «Назад» `<ArrowLeft />` | Добавьте класс `rtl:rotate-180` |

И минимальное CSS-дополнение:

```css
[dir="rtl"] .vow-chat-layout {
  flex-direction: row-reverse;
  direction: rtl;
}

[dir="rtl"] .vow-rtl-back-icon {
  transform: rotate(180deg);
}

[dir="rtl"] .vow-chat-layout [role="log"] {
  text-align: start;
}
```

### 5.3. Уважение к настройкам системы (`prefers-reduced-motion`) и режиму экономии заряда

```css
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    scroll-behavior: auto !important;
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    transition-delay: 0ms !important;
  }

  .vow-modal-backdrop {
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
  }
}

/* Опциональный класс экономии заряда на корневом html/body */
:root.vow-battery-saver,
body.vow-battery-saver {
  *,
  *::before,
  *::after {
    scroll-behavior: auto !important;
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    transition-delay: 0ms !important;
  }
}
```

---

## 6. Типичные ошибки при переносе (как их избежать)

1. **Проблема:** `rounded-full` или `h-10` у кнопок не работают.  
   **Причина:** Правило `button { border-radius: ...; min-height: ... }` оказалось вне `@layer base`.  
   **Решение:** Всегда держите элементные селекторы (`button`, `input`, `h1..h3`) строго внутри `@layer base`.

2. **Проблема:** При клике по полю ввода на iPhone вся страница приближается и появляется горизонтальный скролл.  
   **Причина:** `font-size` у `<input>` меньше `16px`.  
   **Решение:** Оставьте `font-size: 1rem` (или `max(16px, 1em)`) на `< 640px`.

3. **Проблема:** Заголовки `sticky top-0` внутри ленты перестали прилипать.  
   **Причина:** Где-то выше по дереву стоит `overflow: hidden` или `overflow-x: hidden`.  
   **Решение:** На `html`, `body`, `#root` используйте `overflow-x: clip`.

4. **Проблема:** Классы `dark:bg-...` / `dark:text-...` игнорируются при переключении `data-theme="dark"`.  
   **Причина:** В Tailwind v4 по умолчанию `dark:` смотрит на системную `@media (prefers-color-scheme: dark)`.  
   **Решение:** Добавьте строку `@custom-variant dark (&:where(.dark, .dark *, [data-theme="dark"], [data-theme="dark"] *));` сразу под `@import "tailwindcss";`.

5. **Проблема:** На ширине `768px` (split-view: сайдбар 320px + чат 448px) бейджи и заголовки обрезаются или наползают на кнопки.  
   **Причина:** Отсутствие `min-w-0` на flex-потомках и жесткий `whitespace-nowrap` без переноса для групп бейджей.  
   **Решение:** Ставьте `min-w-0 flex-1` на текстовый блок, `shrink-0` на иконки/счетчики и `flex-wrap` на группы тегов/бейджей.

---

## 7. Чеклист приемки после переноса

Перед релизом прогоните приложение через эти проверки:

- [ ] **Сборка и типы:** `npx tsc --noEmit` и `npm run build` завершаются с кодом `0` без предупреждений Tailwind.
- [ ] **Нет FOUC:** Переключите на светлую/темную тему, обновите страницу (`F5`) — фон и `meta[name="theme-color"]` применяются мгновенно без мерцания.
- [ ] **Брейкпоинты без горизонтального скролла (`document.documentElement.scrollWidth <= window.innerWidth`):**
  - `320×568` (узкий телефон)
  - `360×800` / `390×844` (типовой мобильный список + открытый диалог)
  - `768×1024` (планшет split-pane: список `320px` + окно чата `448px`)
  - `1024×768` и `1440×900` (десктоп)
- [ ] **Клавиатура на мобильном:** При фокусе в композер страница не приближается (iOS), нижняя кнопка отправки не обрезается, ошибка валидации рендерится отдельной строкой сверху.
- [ ] **Тач-цели:** Все кнопки в шапке и списке диалогов имеют кликабельную область не менее `44×44px` (визуально или через `::after`).
- [ ] **RTL + Длинные слова:** Вставьте 80-символьный URL без пробелов в пузырь сообщения и переключите `<html dir="rtl">` — пузырь не раздвигает экран, кнопка «Назад» и хвосты баблов отражаются зеркально.
- [ ] **Reduced Motion:** При включении `Emulate CSS media feature prefers-reduced-motion: reduce` в DevTools все бесконечные пульсации и переходы отключаются.
