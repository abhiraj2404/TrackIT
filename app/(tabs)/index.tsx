import { ScreenTimeCard } from "@/components/screen-time-card";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { useAuth } from "@/contexts/AuthContext";
import {
  formatScreenTime,
  getDailyUsageFromFirebase,
  getWeeklyUsageFromFirebase,
  msToMinutes,
  startPeriodicScreenTimeUpdates,
  stopPeriodicScreenTimeUpdates
} from "@/services/screenTimeService";
import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, TouchableOpacity } from "react-native";

export default function HomeScreen() {
  const { user: authUser, logout } = useAuth();
  const [totalDailyUsageMs, setTotalDailyUsageMs] = useState<number>(0);
  const [dailyAverageMs, setDailyAverageMs] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadScreenTimeData = async () => {
      try {
        setLoading(true);

        // Fetch today's usage
        const todayUsageMs = await getDailyUsageFromFirebase();
        setTotalDailyUsageMs(todayUsageMs);

        // Fetch weekly data for average
        const weeklyData = await getWeeklyUsageFromFirebase();
        setDailyAverageMs(weeklyData.dailyAverage);
      } catch (error) {
        console.error("Failed to load screen time data:", error);
      } finally {
        setLoading(false);
      }
    };

    loadScreenTimeData();

    // Start periodic updates (every 10 minutes)
    const cleanup = startPeriodicScreenTimeUpdates();

    // Cleanup on unmount
    return () => {
      cleanup();
      stopPeriodicScreenTimeUpdates();
    };
  }, []);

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
          <TouchableOpacity onPress={logout} style={styles.logoutButton}>
            <ThemedText style={styles.logoutText}>Logout</ThemedText>
          </TouchableOpacity>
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
        </>
      )}

      <ThemedView style={styles.statsContainer}>
        <ThemedText type="subtitle" style={styles.statsTitle}>
          Quick Stats
        </ThemedText>
        <ThemedView style={styles.statRow}>
          <ThemedText style={styles.statLabel}>Apps Used</ThemedText>
          <ThemedText type="defaultSemiBold">12</ThemedText>
        </ThemedView>
        <ThemedView style={styles.statRow}>
          <ThemedText style={styles.statLabel}>Most Used</ThemedText>
          <ThemedText type="defaultSemiBold">Social Media</ThemedText>
        </ThemedView>
        <ThemedView style={styles.statRow}>
          <ThemedText style={styles.statLabel}>Pickups</ThemedText>
          <ThemedText type="defaultSemiBold">45 times</ThemedText>
        </ThemedView>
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
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8
  },
  welcomeText: {
    flex: 1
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
  statsContainer: {
    margin: 16,
    padding: 20,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3
  },
  statsTitle: {
    marginBottom: 16
  },
  statRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.1)"
  },
  statLabel: {
    opacity: 0.7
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
