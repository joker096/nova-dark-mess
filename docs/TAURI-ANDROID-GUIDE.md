# Tauri в этом проекте: шпаргалка для ИИ-агентов

Файл для тех, кто впервые открывает репозиторий и собирается трогать нативную
часть. Здесь описан реальный стек, правильный доступ к Android JVM и грабли,
на которые уже наступали. Читать перед любой правкой `src-tauri/`.

## 1. Из чего состоит приложение

Nova Dark Messenger — это **Tauri 2** (~2.12) + React/Vite, а не Capacitor и не
React Native.

| Путь | Что это | Можно ли править руками |
| --- | --- | --- |
| `src/` | React/TypeScript-фронтенд (Vite) | да |
| `src-tauri/src/` | Rust-ядро: команды, keychain, сеть | да |
| `src-tauri/tauri.conf.json` | окна, identifier, deep links, сборка | да |
| `src-tauri/capabilities/` | разрешения Tauri 2 | да |
| `src-tauri/gen/android/` | сгенерированный Gradle-проект | только осознанно, см. ниже |
| `src-tauri/gen/apple/` | сгенерированный Xcode-проект | только осознанно |
| `dist/` | результат `npm run build`, его грузит WebView | не коммитить правки |

Идентификатор приложения: `com.messanger.e2e`, окно по умолчанию называется
`main` (лейбл не задан в `tauri.conf.json`, поэтому Tauri использует `main`).
`gen/android` **закоммичен вместе со собранными assets** — не редактируй
`gen/android/app/src/main/assets/**` вручную, они перезаписываются сборкой.

Полезные команды:

```bash
npm run dev                 # только фронтенд в браузере
npm run tauri:dev:android   # tauri android dev
npm run tauri:build:android # сборка APK/AAB
npm run android:aab         # сборка + копирование бандла
npm run lint                # tsc --noEmit
cd src-tauri && cargo check # Rust под хост
```

## 2. Как Tauri запускает Android (главное)

На Android Tauri сам владеет `android_main` и `AndroidApp`. Публичного API
«дай мне Activity» в крейте `tauri` версии 2.12 **нет**:

- `tauri::android::activity()` — не существует;
- `android_activity::activity()` / `android_activity::android_app()` — не
  публичные, а `AndroidApp` передаётся только внутрь `android_main`, который
  Tauri забирает себе;
- `ndk_context` и глобальные костыли не нужны;
- `AppHandle::run_on_main_thread()` даёт main thread, но **не** даёт JNIEnv;
- добавлять `android-activity` отдельной зависимостью не нужно (она и так
  транзитивная у Tauri, а фича `native-activity` тут не требуется).

Официально поддерживаемый путь — взять JNI-хэндл у WebView:

```rust
// src-tauri/src/lib.rs, внутри .setup(|app| { ... })
#[cfg(target_os = "android")]
{
    use tauri::Manager; // нужен для get_webview_window

    match app.get_webview_window("main") {
        Some(window) => {
            if let Err(err) = window.with_webview(|webview| {
                webview.jni_handle().exec(|env, context, _webview| {
                    // env      — &mut JNIEnv, можно делать JNI-вызовы
                    // context  — android.content.Context (JObject), например
                    //            для getFilesDir()/SharedPreferences
                    match env.get_java_vm() {
                        Ok(vm) => crate::keychain::init_android(vm),
                        Err(err) => log::warn!("android: JavaVM unavailable: {err}"),
                    }
                });
            }) {
                log::warn!("android: with_webview failed: {err}");
            }
        }
        None => log::warn!("android: main window not found"),
    }
}
```

Ключевые свойства этого способа:

- `with_webview` вызывается из `setup`, когда окно из конфига уже создано;
- замыкание `exec` выполняется на нужном потоке, `JNIEnv` живёт только внутри
  него — **не сохраняй `JNIEnv` в статику**, сохраняй `JavaVM`;
- `JavaVM` можно хранить в `OnceLock` и потом делать
  `vm.attach_current_thread()` из любой Rust-команды (так сделано в
  `src-tauri/src/keychain.rs`);
- `context` — это `JObject`, локальная ссылка. Если нужен между вызовами,
  делай `env.new_global_ref(context)` и храни `GlobalRef`;
- `jni` версии 0.21 в `[target.'cfg(target_os = "android")'.dependencies]`
  должен совпадать с версией, которую использует wry/Tauri, иначе типы
  `JavaVM`/`JNIEnv` не сойдутся. Сейчас версия одна — 0.21.1.

### Как это проверять без телефона

Установлены Android-target'ы и NDK; Rust-часть под Android компилируется без
устройства:

```bash
cd src-tauri
cargo check --target aarch64-linux-android
```

Это ловит ошибки типов JNI/cfg, но **не** проверяет runtime. Для runtime нужен
`adb devices` (эмулятор или телефон) и `npm run tauri:dev:android`. Не пиши в
отчёте «работает на Android», если был только `cargo check`.

## 2.5. Dev-сервер и HMR на Android

`tauri android dev` берёт `build.devUrl` (`http://localhost:3000`) и запускает
`beforeDevCommand` (`npm run dev`). Важная деталь: на мобильных Tauri **не**
грузит страницу с devUrl напрямую, а открывает её с origin
`http://tauri.localhost` и проксирует запросы на devUrl
(`PROXY_DEV_SERVER = cfg!(all(dev, any(mobile)))`). Поэтому Vite не может сам
вычислить адрес HMR-сокета из `window.location` — ему нужен явный хост.

Что уже настроено:

- `vite.config.ts`: `host: '0.0.0.0'`, `port: 3000`, `strictPort: true` — порт
  обязан совпадать с `devUrl`/Playwright, поэтому при занятом 3000 Vite падает,
  а не уезжает на 3001 (раньше HMR был прибит к `ws://127.0.0.1:3001` и не
  соединялся никогда).
- `vite.config.ts`: если задан `TAURI_DEV_HOST` (его выставляет CLI для
  мобильной сборки), HMR идёт на `ws://$TAURI_DEV_HOST:3000`; в браузере — на
  origin страницы.
- `src-tauri/tauri.conf.json` → `app.security.devCsp`: в `connect-src` добавлены
  `ws:`/`wss:` (только dev), иначе WebView режет сокет на LAN-адрес.

Для физического устройства CLI сам подменяет `localhost` в devUrl на LAN-IP
машины (на Windows берёт public network address) и выставляет `TAURI_DEV_HOST`.

### Вариант A — Wi-Fi (по умолчанию)

1. Телефон и ПК в одной сети, `adb devices` видит устройство.
2. Разрешить входящие подключения на TCP 3000 для `node.exe` в брандмауэре
   Windows (частная сеть).
3. `npm run tauri:dev:android`.
4. Быстрая проверка связности: открыть на телефоне `http://<LAN-IP>:3000` —
   должна открыться та же страница.

### Вариант B — USB + adb reverse (если Wi-Fi изолирует клиентов)

`adb reverse` пробрасывает порт с телефона на хост, тогда всё общение идёт
через loopback устройства. Чтобы Tauri не подставил LAN-IP, хост задаётся
явно:

```bash
# adb на этой машине не в PATH:
ADB="$LOCALAPPDATA/Android/Sdk/platform-tools/adb.exe"
"$ADB" reverse tcp:3000 tcp:3000
"$ADB" reverse --list          # должно появиться tcp:3000 tcp:3000
npm run tauri:dev:android -- --host 127.0.0.1
```

`--host 127.0.0.1` делает `devUrl = http://127.0.0.1:3000` и
`TAURI_DEV_HOST=127.0.0.1`; проброс превращает этот адрес на телефоне в
3000-й порт хоста. Проброс живёт до переподключения устройства — после
отключения/перезагрузки `adb reverse` нужно выполнить снова. Порт 8080
пробрасывать не нужно: `/api` проксирует сам Vite на хосте.

### Как убедиться, что HMR действительно работает

Поменять строку в `src/`, в консоли WebView должно появиться
`[vite] connected.` и страница обновиться. Консоль устройства:

```bash
PID=$("$ADB" shell pidof com.messanger.e2e | tr -d '\r')
"$ADB" forward tcp:9222 localabstract:webview_devtools_remote_$PID
# затем chrome://inspect в Chrome на ПК
```

### Грабли: dev-прокси и rustls

Если на Android dev-сборка показывает `chrome-error://chromewebdata/`, а в
logcat есть:

```
thread 'tokio-rt-worker' panicked: No rustls crypto provider is configured
custom protocol timed out: channel is empty and sending half is closed
```

это не сеть и не adb. `tauri-plugin-updater` тянет `reqwest` с фичей
`rustls-no-provider`, а dev-прокси на мобильных создаёт клиент `reqwest` при
старте — без установленного process-wide провайдера конструктор падает, и
`tauri.localhost` не может загрузить devUrl. Провайдер ставится первым делом в
`run()` (`src-tauri/src/lib.rs`), зависимость — `rustls` с фичей `ring` в
`Cargo.toml`.

### Статус проверки

Проверено на эмуляторе Pixel_10_Pro_XL (x86_64, Android 37): dev-APK +
`adb reverse tcp:3000 tcp:3000`, WebView открыт на `http://127.0.0.1:3000/`.
В logcat:

```
D Tauri/Console: File: http://127.0.0.1:3000/@vite/client - Msg: [vite] connecting...
D Tauri/Console: File: http://127.0.0.1:3000/@vite/client - Msg: [vite] connected.
```

То есть HMR-сокет с Android WebView через `adb reverse` действительно
соединяется. **Не** проверено: путь через `tauri.localhost` с
`TAURI_DEV_HOST` — собранный с фиксом rustls APK (345 МБ debug) не
установился на эмулятор: `INSTALL_FAILED_INSUFFICIENT_STORAGE` при ~690 МБ
свободных (у AVD 5.8 ГБ userdata). Для полной проверки нужен телефон или AVD
с большим диском. Физическое устройство в этой сессии не подключалось
(`adb devices` пуст).

## 3. Как устроен keychain на Android

`src-tauri/src/keychain.rs`:

- на Windows/macOS/Linux — крейт `keyring`;
- на iOS — `security-framework` (iOS Keychain);
- на Android — JNI + `AndroidKeyStore`. В `setup` через
  `jni_handle().exec(...)` сохраняются **два** глобальных хэндла: `JavaVM` и
  `GlobalRef` на app `Context` (нужен для `getFilesDir()`).

`keychain_available()` на Android возвращает `true` только после захвата обоих.
Если хэндлы не получены, фронтенд (`src/lib/storage/keychain.ts`) уходит в
localStorage-fallback, а не делает вид, что секрет лежит в Keystore.

Схема хранения (реализована в `keychain.rs`, Kotlin-мост не нужен):

1. На каждый account генерируется AES-256 ключ в AndroidKeyStore
   (`KeyGenerator.getInstance("AES", "AndroidKeyStore")` +
   `KeyGenParameterSpec`: `PURPOSE_ENCRYPT | PURPOSE_DECRYPT`, GCM, no padding).
   Ключ неизвлекаемый, alias = account.
2. Значение шифруется `Cipher.getInstance("AES/GCM/NoPadding")` со случайным IV
   на каждый `init`.
3. На диск пишется только шифртекст:
   `<filesDir>/keystore/<hex(account)>.bin`, формат
   `MAGIC "NVKS" | u32 BE iv_len | iv | ciphertext`. Запись идёт через
   временный файл + `rename`, чтобы обрыв не оставил обрезанный блоб.
4. `get` читает файл, достаёт ключ по alias и расшифровывает; `NotFound` — это
   «секрета нет», а любая другая ошибка IO возвращается как ошибка (иначе
   приложение решит, что секрета нет, и осиротит данные).
5. `remove` удаляет блоб и alias из Keystore.

Историческая ловушка: раньше строка сохранялась как `SecretKeySpec` через
`KeyStore.setEntry`. Keystore хранит неизвлекаемые ключи, а не произвольные
блобы, поэтому этот вариант падал. Не возвращай его.

**Статус проверки:** код компилируется под `aarch64-linux-android`, но
runtime-проверки на устройстве/эмуляторе не было (`adb devices` пуст). Не
пиши «keystore работает на Android», пока не выполнен set/get round-trip
после перезапуска приложения.

## 4. Биометрия и WebAuthn — почему переключатель не работал

`src/lib/security/biometric.ts` использует Web Authentication API
(`navigator.credentials.create/get`). Это нормально для браузера и десктопа,
но **в Android WebView у Tauri origin `tauri.localhost`** не является валидным
RP ID, поэтому platform authenticator там недоступен: `create()` падает, и
включить «отпечаток» невозможно. Это не баг вёрстки и не проблема JNI.

Правильный путь для мобильного приложения — официальный
`tauri-plugin-biometric` (нативный `BiometricPrompt` на Android и
`LAContext` на iOS), с сохранением WebAuthn-ветки для браузера:

```ts
const isNative = '__TAURI_INTERNALS__' in window;
// native: checkStatus()/authenticate() из @tauri-apps/plugin-biometric
// web:    текущий WebAuthn-код
```

Плагину нужны: cargo-зависимость + `npm install` + `.plugin(...)` в
`lib.rs` + разрешения в `src-tauri/capabilities/`. Без устройства/эмулятора
это можно только скомпилировать, но не подтвердить работу.

## 5. Tauri-команды и разрешения

- Новую Rust-команду (`#[tauri::command]`) нужно добавить в
  `invoke_handler![...]` в `src-tauri/src/lib.rs`, иначе фронтенд получит
  «command not found».
- В Tauri 2 доступ к командам/плагинам регулируется файлами в
  `src-tauri/capabilities/`. Если плагин добавлен, а capability не обновлён,
  вызов из JS будет отклонён.
- Плагины проекта: `tauri-plugin-deep-link`, `tauri-plugin-log` (только в
  debug). Deep links: схемы в `tauri.conf.json` → `plugins.deep-link`.

## 5.5. Фоновый режим и трей (десктоп)

На десктопе закрытие главного окна не завершает приложение: `CloseRequested`
отменяется, окно скрывается (`window.hide()`), а иконка в трее даёт «Показать»
и «Выйти». Зачем: `useChannelGrantDaemon` работает в webview, и пока приложение
живёт в трее, платные каналы продолжают выдавать ключи подписчикам.

Реализация: `tauri = { features = ["tray-icon"] }`, `TrayIconBuilder` и
`.on_window_event(...)` в `src-tauri/src/lib.rs`; на Android/iOS блок отключён
через `#[cfg(desktop)]`. Мобильные ОС сами решают, когда приостанавливать
webview — там фоновый daemon не гарантируется.

## 6. Частые ошибки агентов в этом репозитории

1. Искать `AndroidApp`/`activity()` в `tauri` — его нет; используй
   `with_webview` + `jni_handle`.
2. Добавлять `android-activity` в `Cargo.toml` «чтобы получить Activity» —
   не помогает и конфликтует с фичами.
3. Сохранять `JNIEnv` в `static` — нельзя, только `JavaVM`.
4. Проверять Android только через `cargo check` и заявлять, что фича работает.
5. Путать WebAuthn с нативной биометрией в Tauri-приложении.
6. Редактировать `src-tauri/gen/android/app/src/main/assets/**` — это
   артефакты сборки.
7. Забывать `cfg(target_os = "android")`: код должен компилироваться и под
   Windows/Linux/macOS, где JNI-типов нет.
8. Возвращать `true` из `keychain_available()` без реально
   инициализированного стора — фронтенд поверит и потеряет секрет при ошибке.

## 7. Ссылки

- Tauri 2, мобильные плагины: <https://v2.tauri.app/develop/plugins/develop-mobile/>
- Tauri 2, биометрия: <https://v2.tauri.app/plugin/biometric/>
- Обсуждение доступа к Android context в Tauri (решение через
  `jni_handle().exec`): <https://github.com/tauri-apps/tauri/issues/13267>
- Android Keystore: <https://developer.android.com/privacy-and-security/keystore>
