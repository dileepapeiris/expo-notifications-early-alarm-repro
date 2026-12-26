# expo-notifications: an early alarm presents the notification and re-arms it

Reproduction for [expo/expo#56035](https://github.com/expo/expo/issues/56035).

On Android, when the trigger intent of a scheduled `DATE` or `DAILY` notification is delivered before the trigger time
(an alarm waking early), expo-notifications presents the notification right away and arms the alarm again for the same
time. Three early deliveries gave three alerts, then a fourth alert came at the real trigger time.

**Result: reproduced on 12/26/26, 2 of 2 runs (DATE and DAILY).**
