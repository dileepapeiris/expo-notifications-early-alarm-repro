# expo-notifications: an early alarm presents the notification and re-arms it

Reproduction for [expo/expo#56035](https://github.com/expo/expo/issues/56035).

On Android, when the trigger intent of a scheduled `DATE` or `DAILY` notification is delivered before the trigger time
(an alarm waking early), expo-notifications presents the notification right away and arms the alarm again for the same
time. Three early deliveries gave three alerts, then a fourth alert came at the real trigger time.

**Result: reproduced on 12/26/26 in 3 of 3 runs (DATE, DAILY, and a DATE rerun of `scripts/reproduce.sh` as committed).**

## Versions

| | |
|---|---|
| expo | 58.1.5 |
| expo-notifications | 58.1.12 (same code on `main` at ae11808, 59.0.3) |
| react-native | 0.88.2 |
| Device | Android 14 emulator, `google_apis` arm64 image (`adb root` needed for the broadcast) |
| Build | release APK |
| Time zone | Asia/Colombo |

Full details: [media/environment.txt](media/environment.txt).

## Run it

```sh
npm install
npx expo prebuild -p android
cd android && ./gradlew :app:assembleRelease && cd ..
adb root
adb install -r android/app/build/outputs/apk/release/app-release.apk
adb shell pm grant com.dileepapeiris.earlyalarm android.permission.POST_NOTIFICATIONS
adb shell am start -n com.dileepapeiris.earlyalarm/.MainActivity
```

Then either:

- run everything: `scripts/reproduce.sh out/date date` (or `daily`). It schedules a notification 3 minutes ahead,
  delivers its trigger early 3 times, waits for the real trigger, and saves screenshots, logcat, alarm dumps and a
  screen recording. The taps assume a 1080×2400 screen.
  The broadcasts also pass the armed due time (`--el triggerDate`); versions without the fix ignore it.
- or by hand: tap **Schedule DATE**, copy the id from the screen, run `scripts/early-trigger.sh <id>` a few times,
  then wait for the due time.

Play Store emulator images can't run `adb root`, and the receiver isn't exported, so use a `google_apis` image.

## What the screen shows

- **Schedule DATE / Schedule DAILY**: schedules a notification 3 minutes from now on the `default` channel.
- **Scheduled (n)**: `getAllScheduledNotificationsAsync()`.
- **Received (n)**: each `addNotificationReceivedListener` call, with the notification's own `date`. Every line is
  also printed to logcat with the `[early-alarm]` prefix.

## Results

| Run | Scheduled for | Early deliveries | Alerts before the due time | Alarm after the early deliveries | Alerts at the due time |
|---|---|---|---|---|---|
| DATE | 18:11:17 | 18:08:27, 18:08:37, 18:08:47 | **3** | still armed for 18:11:17.974 | 1 (18:11:35) |
| DAILY | 18:16:00 | 18:13:47, 18:13:58, 18:14:08 | **3** | still armed for 18:16:00.000 | 1 (18:17:23) |

Expected: the early deliveries present nothing and the alarm stays armed, so exactly one alert arrives at the due time.
Actual: 4 alerts for one notification. Each one is in `notification_alert` in the events log.
The due-time alerts come 17 s and 83 s late because without the exact alarm permission expo-notifications uses
`setAndAllowWhileIdle`, which is inexact. The DAILY body says "Due at 18:16:38", but a daily trigger fires at
the start of the minute.

## Media

### DATE

![DATE: scheduled, after 3 early deliveries, after the due time](media/date/side-by-side.png)

| Steps (GIF) | Notification shade after the due time |
|---|---|
| <img src="media/date/steps.gif" width="300"> | <img src="media/date/08-shade.png" width="300"> |

Screen recording: [media/date/recording.mp4](media/date/recording.mp4). Screenshots: [media/date](media/date).

### DAILY

![DAILY: scheduled, after 3 early deliveries, after the due time](media/daily/side-by-side.png)

| Steps (GIF) | Notification shade after the due time |
|---|---|
| <img src="media/daily/steps.gif" width="300"> | <img src="media/daily/08-shade.png" width="300"> |

Screen recording: [media/daily/recording.mp4](media/daily/recording.mp4). Screenshots: [media/daily](media/daily).

The emulator's `screenrecord` writes variable frame rate video, so the playback clock drifts; the status bar clock is the
real time.

## Logs

DATE run, [media/date/logcat-app.txt](media/date/logcat-app.txt):

```text
12-26 18:08:18.007 I/ReactNativeJS( 6583): [early-alarm] scheduled date e0a596cb-d04c-4001-8ccb-84e4c3f4e970 for 18:11:17
12-26 18:08:27.261 I/ReactNativeJS( 6583): [early-alarm] received e0a596cb (trigger 18:08:27)
12-26 18:08:37.490 I/ReactNativeJS( 6583): [early-alarm] received e0a596cb (trigger 18:08:37)
12-26 18:08:47.770 I/ReactNativeJS( 6583): [early-alarm] received e0a596cb (trigger 18:08:47)
12-26 18:11:35.345 I/ReactNativeJS( 6583): [early-alarm] received e0a596cb (trigger 18:11:35)
```

[media/date/logcat-notification-alert.txt](media/date/logcat-notification-alert.txt) (`adb logcat -b events`):

```text
12-26 18:08:27.470 I/notification_alert(  557): [0|com.dileepapeiris.earlyalarm|0|e0a596cb-d04c-4001-8ccb-84e4c3f4e970|10192,0,1,0]
12-26 18:08:37.700 I/notification_alert(  557): [0|com.dileepapeiris.earlyalarm|0|e0a596cb-d04c-4001-8ccb-84e4c3f4e970|10192,0,1,0]
12-26 18:08:47.982 I/notification_alert(  557): [0|com.dileepapeiris.earlyalarm|0|e0a596cb-d04c-4001-8ccb-84e4c3f4e970|10192,0,1,0]
12-26 18:11:35.560 I/notification_alert(  557): [0|com.dileepapeiris.earlyalarm|0|e0a596cb-d04c-4001-8ccb-84e4c3f4e970|10192,0,1,0]
```

Alarm before and after the three early deliveries ([alarm-before.txt](media/date/alarm-before.txt),
[alarm-after-early.txt](media/date/alarm-after-early.txt)): a new `Alarm` record for the same time.

```text
before: RTC_WAKEUP #8: Alarm{4f46bcc type 0 origWhen 1798288877974 ... com.dileepapeiris.earlyalarm}  origWhen=2026-12-26 18:11:17.974
after:  RTC_WAKEUP #8: Alarm{fabb489 type 0 origWhen 1798288877974 ... com.dileepapeiris.earlyalarm}  origWhen=2026-12-26 18:11:17.974
```

The DAILY run logs are in [media/daily](media/daily).

## Likely cause

[`ExpoSchedulingDelegate.triggerNotification`](https://github.com/expo/expo/blob/ae118081480b974fbb9c0e8fab950496b00e95a4/packages/expo-notifications/android/src/main/java/expo/modules/notifications/service/delegates/ExpoSchedulingDelegate.kt#L77-L81) presents the
notification and reschedules it without checking whether the trigger time has come:

```kotlin
val notificationRequest: NotificationRequest = store.getNotificationRequest(identifier)!!
NotificationsService.receive(context, Notification(notificationRequest))
NotificationsService.schedule(context, notificationRequest)
```

While the trigger time is still ahead, [`DateTrigger.nextTriggerDate()`](https://github.com/expo/expo/blob/ae118081480b974fbb9c0e8fab950496b00e95a4/packages/expo-notifications/android/src/main/java/expo/modules/notifications/notifications/triggers/NotificationTriggers.kt#L103-L112)
returns the same date and [`DailyTrigger.nextTriggerDate()`](https://github.com/expo/expo/blob/ae118081480b974fbb9c0e8fab950496b00e95a4/packages/expo-notifications/android/src/main/java/expo/modules/notifications/notifications/triggers/NotificationTriggers.kt#L66-L77)
returns today's time, so `schedule` arms the same alarm again and it fires once more at the due time.

## After the fix

Fix: [expo/expo#56068](https://github.com/expo/expo/pull/56068). The trigger intent carries the date its alarm was armed
for, and an intent that arrives before that date re-arms the alarm instead of presenting the notification.

Same app, with `expo-notifications` 58.1.12 compiled from source with the change (`buildFromSource`). The early
broadcasts pass the armed date from `dumpsys alarm` (`--el triggerDate`), as the alarm's `PendingIntent` now does.

| Run | Alerts from 3 early deliveries | Alarm after them | Alerts at the due time |
|---|---|---|---|
| DATE | **0** | still armed for 09:23:28.799 | 1 (09:25:20) |
| DAILY | **0** | still armed for 09:29:00.000 | 1 (09:30:28) |

![After the fix, DATE](media/after-fix/date/side-by-side.png)

![After the fix, DAILY](media/after-fix/daily/side-by-side.png)

Recordings: [DATE](media/after-fix/date/recording.mp4), [DAILY](media/after-fix/daily/recording.mp4). Logs and
screenshots: [media/after-fix](media/after-fix).
