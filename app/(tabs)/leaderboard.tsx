import { LeaderboardItem } from "@/components/leaderboard-item";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { useAuth } from "@/contexts/AuthContext";
import type { User } from "@/services/screenTimeService";
import { formatScreenTime, getCurrentUser, getLeaderboard } from "@/services/screenTimeService";
import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, View } from "react-native";

export default function LeaderboardScreen() {
  const { user: authUser } = useAuth();
  const [leaderboard, setLeaderboard] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      if (!authUser) return;

      setLoading(true);
      try {
        const displayName = authUser.displayName || authUser.email?.split("@")[0] || "User";
        const userData = await getCurrentUser(authUser.uid, displayName);
        setCurrentUser(userData);

        const leaderboardData = await getLeaderboard();
        setLeaderboard(leaderboardData);
      } catch (error) {
        console.error("Error loading leaderboard:", error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
    // Refresh every 30 seconds
    const interval = setInterval(loadData, 30000);
    return () => clearInterval(interval);
  }, [authUser]);

  if (loading || !currentUser) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <ThemedView style={styles.header}>
        <ThemedText type="title" style={styles.title}>
          Leaderboard
        </ThemedText>
        <ThemedText style={styles.subtitle}>See how you rank against others</ThemedText>
      </ThemedView>

      <ThemedView style={styles.listContainer}>
        {leaderboard.length === 0 ? (
          <ThemedView style={styles.emptyContainer}>
            <ThemedText style={styles.emptyText}>No leaderboard data available</ThemedText>
          </ThemedView>
        ) : (
          leaderboard.map((user, index) => (
            <LeaderboardItem
              key={user.id}
              rank={index + 1}
              name={user.name}
              screenTime={formatScreenTime(user.screenTime)}
              isCurrentUser={user.id === currentUser.id}
            />
          ))
        )}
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
  },
  emptyContainer: {
    padding: 20,
    alignItems: "center"
  },
  emptyText: {
    opacity: 0.6
  }
});
