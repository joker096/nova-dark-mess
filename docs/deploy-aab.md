# Инструкция по деплою — сборка обновлённого AAB

Nova Dark Messenger · обновлено 2026-12-16

Как собрать и получить обновлённый `.aab` (Google Play) в любой момент.
Последняя публикация в Play Console — `1.0.81` (versionCode `1000081`, 9 декабря 2026). Текущая рабочая версия `1.0.87` (versionCode `1000087`) уже загружена и находится на проверке. Следующая допустимая версия для новой загрузки — `1.0.88` (versionCode `1000088`). Не используйте повторно versionCode уже загруженного AAB: это относится и к версиям, которые ещё проверяются или не начали полное внедрение.

Релизный скрипт блокирует версии не выше package.json и максимальной уже загруженной версии Play (`1.0.87`) через `HIGHEST_UPLOADED_PLAY_VERSION` в `scripts/deploy-android.ps1`. После каждой новой загрузки обновляйте эту константу по фактическому максимальному versionCode в Play Console.

Перед загрузкой отдельно сравните `versionCode` внутри AAB с максимальным уже загруженным кодом в Play Console. Release script проверяет рост версии относительно package.json, но не может прочитать историю загрузок Play Console.

**Граница проверки и публикации:** PR Android E2E собирает debug APK и проверяет UI в эмуляторе; это не проверка подписанного release AAB и не публикация в магазине. Для первого магазинного этапа используйте `.github/workflows/android.yml` через ручной `workflow_dispatch`: `channel=release`, `track=internal`, `publishToPlay=true`, а `sourceSha` должен точно совпадать с текущим `main`. Workflow проверяет, что на этом SHA успешно завершились CI и Android E2E, а также что `main` не продвинулся после проверки. По умолчанию выбран безопасный трек `internal`; Production требует отдельного явного выбора `track=production`. Не запускайте загрузку в Play до интеграции кандидата в `main` и зелёных проверок на итоговом SHA.

---

## Способ 1 — GitHub Actions вручную (без тега, из браузера)

Workflow `.github/workflows/android.yml` принимает `workflow_dispatch` с полями
`version`, `channel`, `sourceSha`, `track` и `publishToPlay`. При `publishToPlay=false` он только собирает и прикладывает артефакты. Для Internal Testing укажите `channel=release`, `track=internal`, `publishToPlay=true`. Production выбирается отдельно через `track=production`; оба варианта требуют проверки точного SHA в `main`.

1. Откройте: <https://github.com/joker096/nova-dark-mess/actions/workflows/android.yml>
2. Кнопка **«Run workflow»** (справа сверху).
3. Поля:
   - **version** — `1.0.88` (выше `1.0.87`, уже загруженной версии; package.json на текущем main — `1.0.87`);
   - **channel** — `release` (подписанный AAB + APK);
   - **sourceSha** — точный SHA текущего `main`, на котором успешно прошли CI и Android E2E;
   - **track** — `internal` для закрытого теста; `production` использовать только для отдельного публичного релиза;
   - **publishToPlay** — `true` только для загрузки в выбранный трек. Для сборки без загрузки оставить `false`.
4. **Run workflow** → ждите ~15–20 минут.
5. На странице запуска, внизу, появится артефакт **`android-artifacts`** —
   внутри `NovaDarkMessenger-<версия>.aab` (и `.apk`).

## Способ 2 — GitHub CLI из консоли (одна команда в любой момент)

Разово: закоммитить и запушить текущие изменения (если ещё не сделано):

```powershell
git add -A
git commit -m "Security hardening: PQ handshake, Argon2id backups, relay-only ICE, presence privacy"
git push
```

Затем в любой момент — новая версия и сборка:

```powershell
$VERSION = "1.0.88"          # выше уже загруженной рабочей версии 1.0.87 / versionCode 1000087
git commit --allow-empty -m "release: v$VERSION"
git push
gh workflow run android.yml --ref fix/security-ci-presence-android -f version=$VERSION -f channel=release
gh run watch                  # прогресс (Ctrl+C не прерывает сборку)
```

Скачать готовый AAB:

```powershell
gh run download --name android-artifacts --dir dist\android
```

Если `gh` не установлен: `winget install GitHub.cli`, затем `gh auth login`.

## Способ 3 — тег (классический релиз)

Пуш тега `v*` тоже триггерит сборку:

```powershell
$VERSION = "1.0.88"
git commit --allow-empty -m "release: v$VERSION"
git push
git tag v$VERSION
git push origin v$VERSION
```

Версия берётся из имени тега (`v1.0.88` → `1.0.88`).

## Способ 4 — локальная сборка (без CI)

Скрипт сам читает `src-tauri/gen/android/keystore.properties` (gitignored);
явные параметры или `ANDROID_KEYSTORE_*` / `KEYSTORE_*` перекрывают его.
Перед сборкой скрипт выставляет `CARGO_TARGET_*_LINKER`/`CC_*` на NDK-clang —
иначе cargo на Windows берёт первый `cc` из PATH (MinGW) и падает с
`ld.exe: unrecognized option '--eh-frame-hdr'`.

```powershell
# 1. Новый одобренный Upload Key хранится вне репозитория: F:\AISTUDIO\AndroidSigning\messandanger-upload-2026.jks (alias messandanger).
#    Создавать новый НЕЛЬЗЯ — Play его не примет.

# 2. Собрать (lint + тесты + подпись включены)
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\deploy-android.ps1 -Version 1.0.88 -Channel release
```

Результат: `dist\android\NovaDarkMessenger-1.0.88.aab` (+ APK).
Быстрая сборка без проверок: добавить `-SkipTests -SkipLint`.

Скрипт проверяет, что AAB подписан **тем же** ключом, что указан в
`keystore.properties`/`ANDROID_KEYSTORE_PATH`, и отказывается молча
переподписывать релиз другим ключом.

### Новый ключ загрузки Google Play

Старый Upload Key недоступен из-за утраты пароля. В Google Play Console отправлен
запрос на сброс Upload Key с новым PEM-сертификатом. Google указал дату активации:
**13 декабря 2026 года, 14:14 (Asia/Tbilisi)**. До этого времени не загружайте
новый AAB в Play. Сам AAB можно собрать заранее, но отправлять его следует
только после указанного времени и проверки, что Console показывает новый
сертификат как действующий.

Новый Upload Key:
- JKS хранится вне репозитория: `messandanger-upload-2026.jks`.
- Alias: `messandanger`.
- SHA-1: `FB:7A:94:21:B4:CE:82:1D:7B:43:94:2B:4F:BF:08:BB:C5:68:3D:44`.
- SHA-256: `EB:4E:9B:87:7D:A0:3E:CF:F2:A6:0D:D4:91:C0:A2:39:61:60:08:58:8A:A4:BA:47:D7:E5:F9:90:EE:B5:F8:AC`.

Сертификат App Signing, которым Google подписывает APK для пользователей,
не менялся. Меняется только Upload Key, которым разработчик подписывает
загружаемый AAB.

Для GitHub Actions нужны четыре Repository Secrets:
`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`,
`ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`. В качестве JKS используйте
только новый файл из защищённого локального хранилища. Не коммитьте JKS,
PEM с приватными данными или пароли.

Локальный `src-tauri/gen/android/keystore.properties` должен указывать на
новый JKS и содержать его новые store/key пароли. Эти значения остаются
локальными и не добавляются в Git.

---

## Перед сборкой: быстрые проверки

### Поддержка 16-КБ страниц Android

Приложение содержит Rust shared library. Для NDK r27 флаги 16-КБ ELF
выравнивания задаются в `.cargo/config.toml` для всех Android ABI. Не удаляйте
эти настройки при смене NDK; Android NDK r28+ включает выравнивание по
умолчанию. Скрипт релизной сборки проверяет `LOAD`-сегменты каждой `.so` в AAB
и прерывает выпуск, если встречается выравнивание меньше 16 КБ.

Android Gradle Plugin 9.3.1 обеспечивает 16-КБ выравнивание shared libraries
в bundle. Для ручной проверки конфигурации AAB используйте `bundletool dump
config --bundle=<файл.aab>` и убедитесь, что указано `PAGE_ALIGNMENT_16K`.

Официальная инструкция: <https://developer.android.com/guide/practices/page-sizes>.

```powershell
npm run lint         # tsc — должен быть чист
npm run test         # засчитывайте только полный результат на текущем HEAD SHA
npm run build        # vite-сборка фронтенда
npm run audit:i18n   # паритет 20 локалей — PASSED
```

Полный чеклист релиза: `docs/release-checklist.md`.

## Настройка Internal Testing в Play Console

В Play Console заранее настройте трек **Internal testing** и добавьте адреса тестировщиков или Google Group, которой разрешён доступ к сборкам. Workflow загружает подписанный AAB в выбранный трек, но не создаёт список тестировщиков и не меняет настройки доступа в Play Console. После загрузки проверьте статус релиза и доступность opt-in-ссылки для тестовой группы.

Для автоматической загрузки нужен GitHub Actions Secret `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON`, а у соответствующего service account должны быть права Google Play Developer API на приложение `com.messanger.e2e`. Ключ подписи берётся из Actions Secrets и проверяется перед сборкой. Не храните JKS, пароли или JSON service account в репозитории.

Tauri формирует Android `versionCode` из версии приложения: `major × 1,000,000 + minor × 1,000 + patch`. Скрипт релизной сборки проверяет версию относительно `package.json` и максимальной уже загруженной версии Play; перед загрузкой всё равно сверьте `versionCode` с Play Console.

## Требования CI (один раз проверить)

Settings → Secrets and variables → Actions:

| Secret | Обязателен | Что внутри |
|---|---|---|
| `ANDROID_KEYSTORE_BASE64` | да (release) | base64 всего `.jks` — CI раскодирует его в `$RUNNER_TEMP` |
| `ANDROID_KEYSTORE_PASSWORD` | да | пароль хранилища |
| `ANDROID_KEY_ALIAS` | да | существующий Play alias `messandanger` |
| `ANDROID_KEY_PASSWORD` | да | пароль ключа |
| `ANDROID_KEYSTORE_PATH` | нет | только если `.jks` реально существует на runner |
| `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` | да (только Play публикация) | service account JSON для Google Play Developer API; значение хранить только в GitHub Actions Secrets |

`ANDROID_KEYSTORE_PATH` из GitHub Secrets не может указывать на файл,
которого нет на runner. Поэтому основной вариант — base64:

```powershell
[Convert]::ToBase64String(
  [IO.File]::ReadAllBytes("F:\AISTUDIO\AndroidSigning\messandanger-upload-2026.jks")
) | Set-Clipboard
```

Вставьте результат в `ANDROID_KEYSTORE_BASE64`. Не коммитьте `.jks`,
`keystore.properties` и пароли.

Для текущей разработки и Debug E2E эти Secrets и Variables не нужны. Для Play публикации настройте `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON`; если `ANDROID_APPLICATION_ID` не задан, workflow использует существующий опубликованный package ID `com.messanger.e2e`. Не меняйте package ID: смена создаст отдельное приложение и не обновит существующие установки. Debug-сборка использует суффикс `.debug`. Значение service account храните только в GitHub Actions Secrets.

Проверить, что AAB подписан ожидаемым ключом:

```powershell
keytool -printcert -jarfile dist\android\NovaDarkMessenger-<версия>.aab
keytool -list -v -keystore "F:\AISTUDIO\AndroidSigning\messandanger-upload-2026.jks" -alias messandanger
```

SHA-256 fingerprints должны совпадать. Скрипт также проверяет фиксированный SHA-1
зарегистрированного Play upload key. Если Google Play официально одобрит upload key
reset, обновите ожидаемые SHA-1/SHA-256 в обоих release scripts и пройдите полный CI.

## После сборки

1. **Google Play Production**: сейчас публикация отключена в PR-ветке. Полученный AAB — только артефакт сборки; не считайте его опубликованным приложением. Для магазина потребуется отдельное разрешение, постоянный package ID, правильный ключ подписи, настройка Play Console и проверенный релизный процесс.
2. **Проверить подпись**: `keytool -printcert -jarfile dist\android\NovaDarkMessenger-<версия>.aab`.
3. **Быстрый smoke-тест на устройстве**:
   ```powershell
   adb install -r dist\android\NovaDarkMessenger-<версия>.apk
   ```
   Проверить: онбординг, `nova://`-ссылка, камера/микрофон в звонке,
   новые тумблеры Settings → Privacy (presence, «Hide my IP in calls»).
4. **RELEASE_NOTES.md** — скрипт `release-notes.ps1` обновляет его сам
   на шаге 2 локальной сборки; при CI-сборке заполните вручную.
5. Следующую загрузку в Play делайте с **увеличенной версией**
   (`1.0.87` → `1.0.88` …), иначе Play отклонит AAB как дубль `versionCode`.

## Что попало в этот релиз (справка)

- Гибридный пост-квантовый handshake (ML-KEM-768) с запретом отката версии.
- Argon2id для новых `.nova-backup` (legacy PBKDF2 читается).
- Relay-only ICE («Hide my IP in calls») + честные бейджи в звонке.
- Presence privacy: opt-in, хеширование, TTL.
- Честный лендинг (без ML-KEM-заявлений, score 8.5, «50 км» и т.п.).
