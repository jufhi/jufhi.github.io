#!/bin/bash
# Launch every APK twice (fresh install, then again) and record what happens.
mkdir -p results
adb wait-for-device
adb shell getprop ro.build.version.release > results/android.txt
adb shell dumpsys package com.google.android.webview | grep -m2 versionName >> results/android.txt
for apk in apks/*.apk; do
  name=$(basename "$apk" .apk)
  pkg=$(aapt2 dump badging "$apk" 2>/dev/null | sed -n "s/package: name='\([^']*\)'.*/\1/p")
  [ -z "$pkg" ] && pkg=$($ANDROID_HOME/build-tools/*/aapt dump badging "$apk" 2>/dev/null | sed -n "s/package: name='\([^']*\)'.*/\1/p" | head -1)
  echo "=== $name ($pkg)"
  adb install -r "$apk" > "results/$name-install.txt" 2>&1
  for run in 1 2; do
    adb logcat -c; adb logcat -b crash -c
    adb shell monkey -p "$pkg" -c android.intent.category.LAUNCHER 1 > /dev/null 2>&1
    for s in 4 12 25; do
      sleep $((s - ${prev:-0})); prev=$s
      adb exec-out screencap -p > "results/$name-run$run-${s}s.png"
    done
    prev=0
    pid=$(adb shell pidof "$pkg")
    echo "$name run $run: pid='$pid'" | tee -a results/summary.txt
    adb logcat -d > "results/$name-run$run-logcat.txt"
    adb logcat -d -b crash > "results/$name-run$run-crash.txt"
    grep -E "FATAL|AndroidRuntime|ANR in|Capacitor/Console|chromium|E Capacitor" "results/$name-run$run-logcat.txt" | head -80 >> results/summary.txt
    adb shell am force-stop "$pkg"
  done
done
exit 0
