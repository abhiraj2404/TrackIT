import { StyleSheet } from 'react-native';
import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

interface ScreenTimeCardProps {
  title: string;
  time: string;
  subtitle?: string;
}

export function ScreenTimeCard({ title, time, subtitle }: ScreenTimeCardProps) {
  return (
    <ThemedView style={styles.card}>
      <ThemedText type="subtitle" style={styles.title}>{title}</ThemedText>
      <ThemedText type="title" style={styles.time}>{time}</ThemedText>
      {subtitle && <ThemedText style={styles.subtitle}>{subtitle}</ThemedText>}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 20,
    borderRadius: 12,
    marginVertical: 8,
    marginHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  title: {
    marginBottom: 8,
    opacity: 0.7,
  },
  time: {
    fontSize: 48,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  subtitle: {
    marginTop: 4,
    opacity: 0.6,
    fontSize: 14,
  },
});

