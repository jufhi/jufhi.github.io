# Grimdelve для Android

Это обёртка Capacitor вокруг веб-игры из `../play`. Игра не копируется вручную:
при `npx cap sync android` она попадает в приложение сама.

Внутри:
- В AdMob используется только добровольное видео за награду с проверкой согласия UMP. За забег можно один раз воскреснуть и один раз удвоить заработанное золото.
- Разовая покупка «Бонусы без видео» через Google Play Billing сохраняет оба лимита. Покупатели «Убрать рекламу» получают её автоматически по прежнему идентификатору `remove_ads`.
- вся логика рекламы находится в `../play/ads.js`.

## Сборка без компьютера

GitHub Actions собирает игру сам (`.github/workflows/grimdelve-android.yml`) при каждом изменении в `grimdelve/`.
В разделе **Actions → Grimdelve Android build** появятся два файла:
- `grimdelve-test-apk` — APK, который можно поставить на телефон;
- `grimdelve-play-bundle` — `.aab` для Google Play.

Подпись берётся из тех же секретов, что и у Twisty Orchard (`TWISTY_KEYSTORE_BASE64`, `TWISTY_KEYSTORE_PASSWORD`, `TWISTY_KEY_ALIAS`, `TWISTY_KEY_PASSWORD`). Один ключ загрузки можно использовать для нескольких игр.

## Сборка на компьютере

Нужны Node.js 24+ и Android Studio.

```bash
cd grimdelve/android-app
npm install
npx cap sync android
npx cap open android
```

## Перед релизом

1. В AdMob создайте отдельное приложение «Grimdelve» (Android, «ещё не опубликовано») и один блок с вознаграждением.
2. Замените тестовый ID приложения в `android/app/src/main/AndroidManifest.xml` и тестовый блок с вознаграждением в `../play/ads.js` на свои.
3. Поставьте в `../play/ads.js` значение `useTestAds: false`. До этого не нажимайте на настоящую рекламу на своём телефоне.
4. В Play Console настройте разовый непотребляемый товар `remove_ads`. Проверьте оплату, отмену и восстановление на тестовом устройстве. Новые покупки золота отключены, обработка старых транзакций сохранена.
5. Файл `app-ads.txt` (pub-8462864155117442) добавлен в корень сайта в PR Twisty Orchard и подходит для всех игр этого аккаунта.
