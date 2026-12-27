#!/bin/sh
# Delivers the scheduled-notification trigger intent now, as an alarm waking early would. Needs `adb root`.
# usage: scripts/early-trigger.sh <notification id> [due time in ms, sent as the alarm intent carries it]
PKG=com.dileepapeiris.earlyalarm
adb shell am broadcast -a expo.modules.notifications.NOTIFICATION_EVENT \
  -n $PKG/expo.modules.notifications.service.NotificationsService \
  -d expo-notifications://notifications/scheduled/$1/trigger \
  --es type trigger --es identifier "$1" ${2:+--el triggerDate $2}
