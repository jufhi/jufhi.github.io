#!/bin/bash
# Launch every APK twice (fresh install, then again) and record what happens.
mkdir -p results
adb wait-for-device
adb shell getprop ro.build.version.release > results/android.txt
adb shell dumpsys package com.google.android.webview | grep -m2 versionName >> results/android.txt
for apk in apks/*.apk; do
  name=$(basename "$apk" .apk)
  case $name in
    Glowjar) pkg=com.spinletgames.glowjar ;; TidepoolTrio) pkg=com.spinletgames.tidepooltrio ;;
    TidePairs) pkg=com.spinletgames.tidepairs ;; Frostfit) pkg=com.spinletgames.frostfit ;;
    TwistyOrchard) pkg=com.spinletgames.twistyorchard ;; Grimdelve) pkg=com.spinletgames.grimdelve ;;
  esac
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
    grep -E "FATAL|AndroidRuntime|ANR in|Capacitor|chromium|System.err|Ads|WebView|crash|died" "results/$name-run$run-logcat.txt" | grep -v "^.* D " | head -60 >> results/summary.txt
    adb shell am force-stop "$pkg"
  done
done
echo; echo ======== SUMMARY; cat results/summary.txt; cat results/android.txt
exit 0
