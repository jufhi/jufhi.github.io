# Hollowstrike для Android

Это обёртка Capacitor вокруг веб-игры из `../play`. Игра не копируется вручную:
при `npx cap sync android` она попадает в приложение сама.

Внутри:
- реклама AdMob (`@capacitor-community/admob`): баннер в меню, межстраничная между забегами и видео за награду (воскрешение, удвоение золота), плюс окно согласия UMP;
- покупка «Убрать рекламу» через Google Play Billing (`cordova-plugin-purchase`), товар `remove_ads`;
- вся логика рекламы находится в `../play/ads.js`.

## Сборка без компьютера

GitHub Actions собирает игру сам (`.github/workflows/hollowstrike-android.yml`) при каждом изменении в `hollowstrike/`.
В разделе **Actions → Hollowstrike Android build** появятся два файла:
- `hollowstrike-test-apk` — APK, который можно поставить на телефон;
- `hollowstrike-play-bundle` — `.aab` для Google Play.

Подпись берётся из тех же секретов, что и у Twisty Orchard (`TWISTY_KEYSTORE_BASE64`, `TWISTY_KEYSTORE_PASSWORD`, `TWISTY_KEY_ALIAS`, `TWISTY_KEY_PASSWORD`). Один ключ загрузки можно использовать для нескольких игр.

## Сборка на компьютере

Нужны Node.js 24+ и Android Studio.

```bash
cd hollowstrike/android-app
npm install
npx cap sync android
npx cap open android
```

## Перед релизом

1. В AdMob создайте отдельное приложение «Hollowstrike» (Android, «ещё не опубликовано») и три блока: баннер, межстраничный, с вознаграждением.
2. Замените тестовый ID приложения в `android/app/src/main/AndroidManifest.xml` и три тестовых блока в `../play/ads.js` на свои.
3. Поставьте в `../play/ads.js` значение `useTestAds: false`. До этого не нажимайте на настоящую рекламу на своём телефоне.
4. В Play Console создайте разовый товар `remove_ads`.
5. Файл `app-ads.txt` (pub-8462864155117442) добавлен в корень сайта в PR Twisty Orchard и подходит для всех игр этого аккаунта.
