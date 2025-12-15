import { LeaderboardItem } from "@/components/leaderboard-item";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { formatScreenTime, getCurrentUser, getLeaderboard, User } from "@/services/screenTimeService";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View } from "react-native";

import { IconSymbol } from "@/components/ui/icon-symbol";
import { Colors } from "@/constants/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { TouchableOpacity } from "react-native";

export default function LeaderboardScreen() {
  const [leaderboard, setLeaderboard] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const colorScheme = useColorScheme();

  const fetchData = useCallback(async () => {
    try {
      setLoading(true); // Show loading spinner on manual refresh too if desired, or just use refreshing state
      const [users, current] = await Promise.all([
        getLeaderboard(),
        getCurrentUser()
      ]);
      setLeaderboard(users);
      setCurrentUser(current);
    } catch (error) {
      console.error("Error fetching leaderboard:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchData();
  }, [fetchData]);

  if (loading && !refreshing && leaderboard.length === 0) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <ScrollView 
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <ThemedView style={styles.header}>
        <View style={styles.headerTop}>
          <View>
            <ThemedText type="title" style={styles.title}>
              Leaderboard
            </ThemedText>
            <ThemedText style={styles.subtitle}>See how you rank against others today</ThemedText>
          </View>
          <TouchableOpacity onPress={fetchData} style={styles.iconButton} disabled={loading}>
             <IconSymbol size={24} name="arrow.clockwise" color={Colors[colorScheme ?? "light"].text} />
          </TouchableOpacity>
        </View>
      </ThemedView>

      <ThemedView style={styles.listContainer}>
        {leaderboard.length === 0 ? (
          <ThemedText style={styles.emptyText}>No data available for today yet.</ThemedText>
        ) : (
          leaderboard.map((user, index) => (
            <LeaderboardItem
              key={user.id}
              rank={index + 1}
              name={user.name}
              screenTime={formatScreenTime(user.screenTime)} // screenTime is now string in UI but number in service? Wait, let's check service.
              isCurrentUser={currentUser ? user.id === currentUser.id : false}
              avatar={user.avatar}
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
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start'
  },
  iconButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.05)",
    marginLeft: 10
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
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center'
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 40,
    opacity: 0.6
  }
});
