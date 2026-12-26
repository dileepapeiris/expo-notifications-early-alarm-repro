import * as Notifications from 'expo-notifications';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

const LEAD_MINUTES = 3;

function time(date: Date) {
  return date.toTimeString().slice(0, 8);
}

export default function App() {
  const [log, setLog] = useState<string[]>([]);
  const [scheduled, setScheduled] = useState<Notifications.NotificationRequest[]>([]);

  const add = (line: string) => {
    console.log(`[early-alarm] ${line}`);
    setLog((lines) => [`${time(new Date())}  ${line}`, ...lines]);
  };

  const refresh = async () => setScheduled(await Notifications.getAllScheduledNotificationsAsync());

  useEffect(() => {
    Notifications.requestPermissionsAsync();
    Notifications.setNotificationChannelAsync('default', {
      name: 'Default',
      importance: Notifications.AndroidImportance.HIGH,
    });
    const received = Notifications.addNotificationReceivedListener((notification) => {
      const { identifier } = notification.request;
      add(`received ${identifier.slice(0, 8)} (trigger ${time(new Date(notification.date))})`);
      refresh();
    });
    refresh();
    return () => received.remove();
  }, []);

  const schedule = async (type: 'date' | 'daily') => {
    const at = new Date(Date.now() + LEAD_MINUTES * 60_000);
    const trigger: Notifications.NotificationTriggerInput =
      type === 'date'
        ? { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: 'default' }
        : {
            type: Notifications.SchedulableTriggerInputTypes.DAILY,
            hour: at.getHours(),
            minute: at.getMinutes(),
            channelId: 'default',
          };
    const id = await Notifications.scheduleNotificationAsync({
      content: { title: `${type === 'date' ? 'One-off' : 'Daily'} reminder`, body: `Due at ${time(at)}` },
      trigger,
    });
    add(`scheduled ${type} ${id} for ${time(at)}`);
    refresh();
  };

  const cancelAll = async () => {
    await Notifications.cancelAllScheduledNotificationsAsync();
    await Notifications.dismissAllNotificationsAsync();
    add('cancelled all');
    refresh();
  };

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <Text style={styles.title}>Early alarm repro</Text>
      <Text style={styles.subtitle}>expo/expo#56035 · trigger {LEAD_MINUTES} min ahead</Text>
      <View style={styles.row}>
        <Pressable style={styles.button} onPress={() => schedule('date')}>
          <Text style={styles.buttonText}>Schedule DATE</Text>
        </Pressable>
        <Pressable style={styles.button} onPress={() => schedule('daily')}>
          <Text style={styles.buttonText}>Schedule DAILY</Text>
        </Pressable>
      </View>
      <View style={styles.row}>
        <Pressable style={[styles.button, styles.secondary]} onPress={refresh}>
          <Text style={styles.secondaryText}>Refresh</Text>
        </Pressable>
        <Pressable style={[styles.button, styles.secondary]} onPress={cancelAll}>
          <Text style={styles.secondaryText}>Cancel all</Text>
        </Pressable>
      </View>
      <Text style={styles.heading}>Scheduled ({scheduled.length})</Text>
      {scheduled.map((request) => (
        <Text key={request.identifier} style={styles.mono}>
          {request.identifier} · {request.content.body}
        </Text>
      ))}
      <Text style={styles.heading}>Received ({log.filter((line) => line.includes('received')).length})</Text>
      <ScrollView style={styles.log}>
        {log.map((line, index) => (
          <Text key={index} style={styles.mono}>
            {line}
          </Text>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', paddingTop: 64, paddingHorizontal: 20 },
  title: { fontSize: 26, fontWeight: '700' },
  subtitle: { color: '#666', marginTop: 4, marginBottom: 16 },
  row: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  button: { flex: 1, backgroundColor: '#1f4fd1', paddingVertical: 14, borderRadius: 10, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '600' },
  secondary: { backgroundColor: '#eef1f8' },
  secondaryText: { color: '#1f4fd1', fontWeight: '600' },
  heading: { fontSize: 16, fontWeight: '700', marginTop: 12, marginBottom: 6 },
  mono: { fontFamily: 'monospace', fontSize: 12, color: '#222', marginBottom: 4 },
  log: { flex: 1 },
});
