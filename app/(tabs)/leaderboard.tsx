import { LeaderboardItem } from "@/components/leaderboard-item";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { Colors } from "@/constants/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useThemeColor } from "@/hooks/use-theme-color";
import { formatScreenTime, getCurrentUser, getLeaderboard, getWeeklyLeaderboard, performUpdate, User } from "@/services/screenTimeService";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";

export default function LeaderboardScreen() {
  const [leaderboard, setLeaderboard] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [viewMode, setViewMode] = useState<'daily' | 'weekly'>('daily');
  
  const colorScheme = useColorScheme();
  const tintColor = useThemeColor({}, "tint");

  const fetchData = useCallback(async () => {
    try {
      if (!refreshing) setLoading(true); // Don't show full spinner on pull-to-refresh
      await performUpdate(); // first perform update
      const [users, current] = await Promise.all([
        viewMode === 'daily' ? getLeaderboard() : getWeeklyLeaderboard(),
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
  }, [viewMode, refreshing]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    
    // fetchData will be called because refreshing changed, or we call it explicitly
    // But since fetchData depends on refreshing, let's just trigger it manually or let effect handle it?
    // Better to just call the logic.
    // Actually, simple way:
  }, []);
  
  // Fix refresh logic to be simpler
  useEffect(() => {
    if (refreshing) {
      performUpdate();
      fetchData();
    }
  }, [refreshing, fetchData]);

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
            <ThemedText style={styles.subtitle}>
              {viewMode === 'daily' ? "Today's Rankings" : "Weekly Rankings"}
            </ThemedText>
          </View>
          <TouchableOpacity onPress={() => { setLoading(true); fetchData(); }} style={styles.iconButton} disabled={loading}>
             <IconSymbol size={24} name="arrow.clockwise" color={Colors[colorScheme ?? "light"].text} />
          </TouchableOpacity>
        </View>

        <View style={styles.segmentContainer}> 
           <TouchableOpacity 
             style={[styles.segmentButton, viewMode === 'daily' && { backgroundColor: tintColor }]} 
             onPress={() => setViewMode('daily')}
           >
             <ThemedText style={[styles.segmentText, viewMode === 'daily' && styles.activeSegmentText]}>Daily</ThemedText>
           </TouchableOpacity>
           <TouchableOpacity 
             style={[styles.segmentButton, viewMode === 'weekly' && { backgroundColor: tintColor }]} 
             onPress={() => setViewMode('weekly')}
           >
             <ThemedText style={[styles.segmentText, viewMode === 'weekly' && styles.activeSegmentText]}>Weekly</ThemedText>
           </TouchableOpacity>
        </View>
      </ThemedView>

      <ThemedView style={styles.listContainer}>
        {leaderboard.length === 0 ? (
          <ThemedText style={styles.emptyText}>
            {viewMode === 'daily' ? "No data available for today yet." : "No data available for this week yet."}
          </ThemedText>
        ) : (
          leaderboard.map((user, index) => (
            <LeaderboardItem
              key={user.id}
              rank={index + 1}
              name={user.name}
              screenTime={formatScreenTime(user.screenTime)}
              isCurrentUser={currentUser ? user.id === currentUser.id : false}
              avatar={user.avatar}
              updatedAt={user.updatedAt}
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
    marginBottom: 4
  },
  subtitle: {
    opacity: 0.7,
    fontSize: 14,
    marginBottom: 4
  },
  segmentContainer: {
    flexDirection: 'row',
    backgroundColor: 'rgba(0,0,0,0.05)',
    borderRadius: 8,
    padding: 4,
    marginTop: 16
  },
  segmentButton: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 6
  },
  segmentText: {
    fontWeight: '600',
    opacity: 0.7
  },
  activeSegmentText: {
    opacity: 1,
    color: '#000'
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