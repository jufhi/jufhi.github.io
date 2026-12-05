# Tidepool Trio для Android

Это обёртка Capacitor вокруг веб-игры из `../play`. Игра не копируется вручную:
при `npx cap sync android` она попадает в приложение сама.

Внутри:
- реклама AdMob (`@capacitor-community/admob`): баннер, межстраничная и видео за награду, плюс окно согласия UMP;
- покупка «Убрать рекламу» через Google Play Billing (`cordova-plugin-purchase`), товар `remove_ads`;
- вся логика рекламы находится в `../play/ads.js`.

Пакет: `com.spinletgames.tidepooltrio`.

## Сборка

Сборку делает GitHub Actions (`.github/workflows/android-tidepool.yml`) при каждом изменении в `tidepool/`:
получаются тестовый APK (`tidepool-trio-test-apk`) и файл для Google Play (`tidepool-trio-play-bundle`).
Подпись использует тот же ключ загрузки, что и Twisty Orchard (секреты `TWISTY_KEYSTORE_BASE64`, `TWISTY_KEYSTORE_PASSWORD`,
`TWISTY_KEY_ALIAS`, `TWISTY_KEY_PASSWORD`). Google Play разрешает один ключ загрузки для нескольких приложений.

Вручную на компьютере (Node.js 24 и Android Studio):

```bash
cd tidepool/android-app
npm install
npx cap sync android
npx cap open android
```

## Перед релизом

1. В AdMob создайте **новое приложение** Tidepool Trio и три блока: баннер, межстраничный и с вознаграждением.
2. Впишите ID приложения в `android/app/src/main/AndroidManifest.xml`, а ID блоков в `../play/ads.js`. Сейчас там тестовые ID Google.
3. Для релизной сборки поставьте в `../play/ads.js` значение `useTestAds: false`.
4. В Play Console создайте разовый товар `remove_ads`.
5. `app-ads.txt` общий для всех игр (pub-8462864155117442) и лежит в корне сайта.
6. Политика конфиденциальности: https://jufhi.github.io/tidepool/privacy-policy.html

## Правила показа рекламы

Задаются в `../play/ads.js` → `CONFIG`: межстраничная реклама с 8-го уровня, не чаще раза в 3 уровня и раза в 90 секунд;
баннер только на карте уровней; после покупки «Убрать рекламу» баннер и межстраничная реклама пропадают, видео за награду остаётся по желанию игрока.

Видео за награду в игре: +5 ходов, «Большая волна» (смывает 8 самых маленьких жителей, когда нет места), удвоение монет за уровень, +1 помощник.
