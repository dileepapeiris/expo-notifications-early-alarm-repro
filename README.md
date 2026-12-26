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
