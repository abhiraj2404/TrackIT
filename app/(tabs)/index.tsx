import { ScreenTimeCard } from "@/components/screen-time-card";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { WeeklyUsageGraph } from "@/components/weekly-usage-graph";
import { Colors } from "@/constants/theme";
import { useAuth } from "@/contexts/AuthContext";
import { useColorScheme } from "@/hooks/use-color-scheme";
import {
  formatScreenTime,
  getDailyUsageFromFirebase,
  getWeeklyUsageFromFirebase,
  msToMinutes,
  performUpdate,
  startPeriodicScreenTimeUpdates,
  stopPeriodicScreenTimeUpdates
} from "@/services/screenTimeService";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";

export default function HomeScreen() {
  const { user: authUser, logout } = useAuth();
  const [totalDailyUsageMs, setTotalDailyUsageMs] = useState<number>(0);
  const [dailyAverageMs, setDailyAverageMs] = useState<number>(0);
  const [dailyBreakdown, setDailyBreakdown] = useState<{ date: string; day: string; minutes: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const colorScheme = useColorScheme();

  const loadScreenTimeData = useCallback(async () => {
    try {
      setLoading(true);
      await performUpdate();

      // Fetch today's usage
      const todayUsageMs = await getDailyUsageFromFirebase();
      setTotalDailyUsageMs(todayUsageMs);

      // Fetch weekly data for average and graph
      const weeklyData = await getWeeklyUsageFromFirebase();
      setDailyAverageMs(weeklyData.dailyAverage);
      setDailyBreakdown(weeklyData.dailyBreakdown);
    } catch (error) {
      console.error("Failed to load screen time data:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadScreenTimeData();

    // Start periodic updates (every 10 minutes)
    const cleanup = startPeriodicScreenTimeUpdates();

    // Cleanup on unmount
    return () => {
      cleanup();
      stopPeriodicScreenTimeUpdates();
    };
  }, [loadScreenTimeData]);

  const displayName = authUser?.displayName || authUser?.email?.split("@")[0] || "User";
  const todayScreenTime = formatScreenTime(msToMinutes(totalDailyUsageMs));
  const averageScreenTime = formatScreenTime(msToMinutes(dailyAverageMs));

  return (
    <ScrollView style={styles.container}>
      <ThemedView style={styles.header}>
        <ThemedView style={styles.headerTop}>
          <ThemedText type="title" style={styles.welcomeText}>
            Welcome back, {displayName}!
          </ThemedText>
          <View style={styles.headerButtons}>
            <TouchableOpacity onPress={loadScreenTimeData} style={styles.iconButton} disabled={loading}>
              <IconSymbol size={24} name="arrow.clockwise" color={Colors[colorScheme ?? "light"].text} />
            </TouchableOpacity>
            <TouchableOpacity onPress={logout} style={styles.logoutButton}>
              <ThemedText style={styles.logoutText}>Logout</ThemedText>
            </TouchableOpacity>
          </View>
        </ThemedView>
        <ThemedText style={styles.subtitle}>Here's your screen time overview</ThemedText>
      </ThemedView>

      {loading ? (
        <ThemedView style={styles.loadingContainer}>
          <ActivityIndicator size="large" />
          <ThemedText style={styles.loadingText}>Loading screen time data...</ThemedText>
        </ThemedView>
      ) : (
        <>
          <ScreenTimeCard title="Today's Screen Time" time={todayScreenTime} subtitle="Your total usage today" />

          <ScreenTimeCard title="Daily Average" time={averageScreenTime} subtitle="Based on this week" />
          
          <WeeklyUsageGraph data={dailyBreakdown} />
        </>
      )}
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
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8
  },
  welcomeText: {
    flex: 1
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  iconButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.05)"
  },
  logoutButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: "rgba(0,0,0,0.05)"
  },
  logoutText: {
    fontSize: 14,
    color: "#0a7ea4",
    fontWeight: "600"
  },
  subtitle: {
    opacity: 0.7,
    fontSize: 16
  },
  loadingContainer: {
    margin: 20,
    padding: 40,
    alignItems: "center",
    justifyContent: "center"
  },
  loadingText: {
    marginTop: 12,
    opacity: 0.7,
    fontSize: 14
  }
});