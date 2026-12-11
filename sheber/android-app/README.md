# Шебер Android

Run `npm ci` and `npx cap sync android`, then `cd android && ./gradlew assembleDebug`.
Requires Node 24, Java 21 and Android SDK 37.

The checked-in test.keystore is a public development key, used only for debug builds
so test APK updates can retain local progress. Store distribution requires a private
release key via SHEBER_KEYSTORE_FILE/PASSWORD, SHEBER_KEY_ALIAS/PASSWORD.
