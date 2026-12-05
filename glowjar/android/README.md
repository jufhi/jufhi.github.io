# Glowjar для Android

Обёртка Capacitor вокруг веб-игры из `../play`. При `npx cap sync android` игра сама копируется в приложение.

Внутри всё то же, что у Twisty Orchard:
- реклама AdMob (`@capacitor-community/admob`): баннер, межстраничная и видео за награду, плюс окно согласия UMP;
- покупка «Убрать рекламу» через Google Play Billing (`cordova-plugin-purchase`), товар `remove_ads`;
- вся логика рекламы в `../play/ads.js`.

Пакет приложения: `com.spinletgames.glowjar`.

## Сборка

Собирается автоматически на GitHub Actions (файл `.github/workflows/glowjar-android.yml`): тестовый APK и `.aab` для Google Play.
Подпись берётся из тех же секретов, что и у Twisty Orchard (`TWISTY_KEYSTORE_BASE64` и другие): один ключ загрузки можно использовать для нескольких игр.

Вручную на компьютере (нужны Node.js 24+ и Android Studio):

```bash
cd glowjar/android
npm install
npx cap sync android
npx cap open android
```

## Перед релизом

1. В AdMob создайте **отдельное приложение** Glowjar и три блока: баннер, межстраничный, с вознаграждением.
2. Впишите ID приложения в `android/app/src/main/AndroidManifest.xml`, а ID блоков в `../play/ads.js`. Сейчас там тестовые ID Google.
3. Поставьте в `../play/ads.js` значение `useTestAds: false`.
4. В Play Console создайте разовый товар `remove_ads`.
5. `app-ads.txt` в корне сайта общий для всех игр, менять его не нужно.

## Правила показа рекламы (`../play/ads.js` → `CONFIG`)

- межстраничная реклама с 6-го уровня, не чаще раза в 3 уровня и не чаще раза в 90 секунд, только после победы;
- баннер только в меню уровней;
- видео за награду: удвоить монеты, пополнить помощников, лишняя банка, когда ходов нет;
- после покупки «Убрать рекламу» баннер и межстраничная реклама пропадают, видео за награду остаётся по желанию.
