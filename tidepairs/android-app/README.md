# Tide Pairs для Android

Это обёртка Capacitor вокруг веб-игры из `../play`. Игра не копируется вручную:
при `npx cap sync android` она попадает в приложение сама.

- Пакет: `com.spinletgames.tidepairs`
- Реклама AdMob (`@capacitor-community/admob`): баннер, межстраничная и видео за награду, плюс окно согласия UMP.
- Покупка «Убрать рекламу» через Google Play Billing (`cordova-plugin-purchase`), товар `remove_ads`.
- Вся логика рекламы находится в `../play/ads.js`.

## Сборка без компьютера (GitHub Actions)

Файл `.github/workflows/tidepairs-android.yml` собирает тестовый APK и пакет `.aab` для Google Play
при каждом изменении в папке `tidepairs/`. Готовые файлы лежат во вкладке **Actions** → последний запуск → **Artifacts**.

Для подписи используются секреты репозитория `TIDE_KEYSTORE_BASE64`, `TIDE_KEYSTORE_PASSWORD`, `TIDE_KEY_ALIAS`, `TIDE_KEY_PASSWORD`.
Можно взять тот же ключ загрузки, что и для Twisty Orchard (значения те же, только имена с `TIDE_`).
Без секретов APK всё равно собирается, а `.aab` будет неподписанным.

## Сборка на компьютере

Нужны Node.js 24+ и Android Studio.

```bash
cd tidepairs/android-app
npm install
npx cap sync android
npx cap open android
```

## Перед релизом

1. В AdMob создайте **новое** приложение «Tide Pairs» (Android, «ещё не опубликовано») и три блока: баннер, межстраничный, с вознаграждением.
2. ID приложения впишите в `android/app/src/main/AndroidManifest.xml` (сейчас там тестовый ID Google).
3. ID трёх блоков впишите в `../play/ads.js` → `CONFIG.android`, затем поставьте `useTestAds: false`.
   До этого не нажимайте на настоящую рекламу на своём телефоне.
4. В Play Console создайте разовый товар `remove_ads`.
5. `app-ads.txt` в корне сайта общий для всех игр (pub-8462864155117442), менять его не нужно.

## Правила показа рекламы (`ads.js` → `CONFIG`)

- межстраничная реклама с 6-го уровня, не чаще раза в 3 уровня и не чаще раза в 90 секунд;
- после видео за награду межстраничная сразу не показывается;
- баннер виден только на карте уровней;
- после покупки «Убрать рекламу» баннер и межстраничная пропадают, видео за награду остаётся по желанию игрока.
