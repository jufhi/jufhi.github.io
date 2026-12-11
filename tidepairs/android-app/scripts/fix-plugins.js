// Runs after `npm install`. @capacitor-community/in-app-review 8.x still asks for
// proguard-android.txt, which the Android Gradle plugin used by Capacitor 9 rejects.
// Swap it for the optimize variant until the plugin ships a Capacitor 9 release.
'use strict';
const fs = require('fs');
const path = require('path');
const f = path.join(__dirname, '..', 'node_modules', '@capacitor-community', 'in-app-review', 'android', 'build.gradle');
if (fs.existsSync(f)) {
  const s = fs.readFileSync(f, 'utf8');
  const out = s.replace("getDefaultProguardFile('proguard-android.txt')", "getDefaultProguardFile('proguard-android-optimize.txt')");
  if (out !== s) { fs.writeFileSync(f, out); console.log('fix-plugins: patched in-app-review proguard file'); }
}
