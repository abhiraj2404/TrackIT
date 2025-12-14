import { LeaderboardItem } from "@/components/leaderboard-item";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { formatScreenTime, getCurrentUser, getLeaderboard } from "@/services/screenTimeService";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet } from "react-native";

export default function LeaderboardScreen() {
  const [leaderboard, setLeaderboard] = useState(getLeaderboard());
  const [currentUser] = useState(getCurrentUser());

  useEffect(() => {
    // In a real app, you would fetch this data from an API
    setLeaderboard(getLeaderboard());
  }, []);

  return (
    <ScrollView style={styles.container}>
      <ThemedView style={styles.header}>
        <ThemedText type="title" style={styles.title}>
          Leaderboard
        </ThemedText>
        <ThemedText style={styles.subtitle}>See how you rank against others</ThemedText>
      </ThemedView>

      <ThemedView style={styles.listContainer}>
        {leaderboard.map((user, index) => (
          <LeaderboardItem
            key={user.id}
            rank={index + 1}
            name={user.name}
            screenTime={formatScreenTime(user.screenTime)}
            isCurrentUser={user.id === currentUser.id}
          />
        ))}
      </ThemedView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1
  },
  header: {
    padding: 20,
    paddingTop: 60,
    paddingBottom: 10
  },
  title: {
    marginBottom: 8
  },
  subtitle: {
    opacity: 0.7,
    fontSize: 16
  },
  listContainer: {
    paddingVertical: 8
  }
});
