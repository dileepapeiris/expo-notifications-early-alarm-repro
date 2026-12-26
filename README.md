# expo-notifications: an early alarm presents the notification and re-arms it

Reproduction for [expo/expo#56035](https://github.com/expo/expo/issues/56035).

On Android, when the trigger intent of a scheduled `DATE` or `DAILY` notification is delivered before the trigger time
(an alarm waking early), expo-notifications presents the notification right away and arms the alarm again for the same
time. Three early deliveries gave three alerts, then a fourth alert came at the real trigger time.

**Result: reproduced on 12/26/26, 2 of 2 runs (DATE and DAILY).**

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
- or by hand: tap **Schedule DATE**, copy the id from the screen, run `scripts/early-trigger.sh <id>` a few times,
  then wait for the due time.

Play Store emulator images can't run `adb root`, and the receiver isn't exported, so use a `google_apis` image.

## What the screen shows

- **Schedule DATE / Schedule DAILY**: schedules a notification 3 minutes from now on the `default` channel.
- **Scheduled (n)**: `getAllScheduledNotificationsAsync()`.
- **Received (n)**: each `addNotificationReceivedListener` call, with the notification's own `date`. Every line is
  also printed to logcat with the `[early-alarm]` prefix.
