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
# une notification prévue dans deux minutes, appli fermée, doit s'afficher toute seule
P=io.github.framsudo.planner
adb shell pm grant $P android.permission.POST_NOTIFICATIONS
adb shell input keyevent HOME; sleep 2; adb root; sleep 4; adb wait-for-device
# vraiment fermée : encore ouverte, elle garde sa liste en mémoire et ne lit pas celle qu'on lui met
for _ in $(seq 10); do X=$(adb shell pidof $P | tr -d '\r' || true); [ -z "$X" ] && break; adb shell kill -9 $X || true; sleep 1; done
[ -z "$(adb shell pidof $P | tr -d '\r' || true)" ] && echo "appli fermée" || echo "appli encore ouverte"
H=$(adb shell "date -d @\$((\$(date +%s)+120)) +%Y-%m-%dT%H:%M" | tr -d '\r')
printf '%s' "<?xml version='1.0' encoding='utf-8'?><map><string name=\"liste\">[{&quot;t&quot;:&quot;$H&quot;,&quot;d&quot;:&quot;2027-01-02&quot;,&quot;ti&quot;:&quot;Essai rappel&quot;,&quot;tx&quot;:&quot;Demain&quot;}]</string></map>" > /tmp/n.xml
adb push /tmp/n.xml /data/local/tmp/n.xml; adb shell chmod 644 /data/local/tmp/n.xml
adb shell "run-as $P sh -c 'mkdir -p shared_prefs && cat /data/local/tmp/n.xml > shared_prefs/notifs.xml'"
adb shell am broadcast -a android.intent.action.MY_PACKAGE_REPLACED -n $P/.Notifs
adb shell dumpsys alarm | grep -m3 "$P" || true
n=0; for _ in $(seq 40); do sleep 5; if adb shell dumpsys notification --noredact | grep -q "Essai rappel"; then n=1; break; fi; done
[ "$n" = 1 ] && echo "NOTIF OK" || echo "NOTIF RATEE"
adb shell cmd statusbar expand-notifications; sleep 3; adb exec-out screencap -p > android.png
