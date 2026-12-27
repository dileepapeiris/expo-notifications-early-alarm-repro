#!/bin/zsh
# Schedules a notification 3 minutes ahead, fires its trigger 3 times early, then waits for the real trigger.
# Taps assume a 1080x2400 screen with the app open. Needs `adb root`.
# usage: scripts/reproduce.sh <out dir> <date|daily>
O=$1; KIND=$2; PKG=com.dileepapeiris.earlyalarm
mkdir -p $O
shot() { adb exec-out screencap -p > $O/$1.png; echo "$(date +%T) screenshot $1" >> $O/steps.txt; }
adb logcat -c; adb logcat -b events -c
adb logcat -v time 'ReactNativeJS:I' 'expo-notifications:*' '*:S' > $O/logcat-app.txt &
LC1=$!
adb logcat -b events -v time > $O/logcat-events-all.txt &
LC2=$!
adb shell screenrecord --time-limit 170 /sdcard/part1.mp4 &
SR=$!
sleep 2
shot 01-app-open
if [ $KIND = date ]; then adb shell input tap 288 426; else adb shell input tap 791 426; fi
sleep 3
ID=$(grep -o 'scheduled [a-z]* [0-9a-f-]\{36\}' $O/logcat-app.txt | tail -1 | awk '{print $3}')
echo "$(date +%T) scheduled $KIND id=$ID" >> $O/steps.txt
adb shell dumpsys alarm | grep -A3 "$PKG" | grep -E 'RTC_WAKEUP|origWhen|when' | head -4 > $O/alarm-before.txt
DUE=$(grep -o 'origWhen [0-9]*' $O/alarm-before.txt | head -1 | awk '{print $2}')
shot 02-scheduled
for i in 1 2 3; do
  sleep 6
  echo "$(date +%T) early broadcast $i" >> $O/steps.txt
  ${0:h}/early-trigger.sh $ID $DUE >> $O/broadcasts.txt 2>&1
  sleep 4
  shot 0$((i+2))-after-early-$i
done
adb shell dumpsys alarm | grep -B2 -A8 "$PKG" > $O/alarm-after-early.txt
adb shell dumpsys notification --noredact | grep -E "NotificationRecord|pkg=$PKG" > $O/notifications-after-early.txt
echo "$ID" > $O/id.txt
wait $SR
adb shell screenrecord --time-limit 180 /sdcard/part2.mp4 &
SR=$!
EARLY=$(grep -c "received" $O/logcat-app.txt)
for t in $(seq 150); do [ $(grep -c "received" $O/logcat-app.txt) -gt $EARLY ] && break; sleep 2; done
echo "$(date +%T) real trigger received" >> $O/steps.txt
sleep 4
shot 06-after-real-trigger
adb shell input tap 288 582
sleep 2
shot 07-refreshed
adb shell cmd statusbar expand-notifications; sleep 2; shot 08-shade; adb shell cmd statusbar collapse
wait $SR
kill $LC1 $LC2
adb pull /sdcard/part1.mp4 $O/ >/dev/null; adb pull /sdcard/part2.mp4 $O/ >/dev/null
grep notification_alert $O/logcat-events-all.txt > $O/logcat-notification-alert.txt
echo done
