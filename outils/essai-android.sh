#!/usr/bin/env bash
# Lancé par GitHub dans un émulateur : installe l'appli, l'ouvre, vérifie que le premier écran est là.
set -eu
adb install -r android/appli/build/outputs/apk/debug/appli-debug.apk
adb shell am start -W -n io.github.framsudo.planner/.Principale
vu=0
for _ in $(seq 20); do
  sleep 4; adb exec-out screencap -p > android.png
  adb shell uiautomator dump /sdcard/e.xml >/dev/null 2>&1 || true
  if adb shell cat /sdcard/e.xml | grep -Eq "Commencer un planner|Start a planner"; then vu=1; break; fi
done
adb logcat -d | grep -E "chromium|AndroidRuntime" | tail -30 || true
[ "$vu" = 1 ] && echo "ESSAI OK"
