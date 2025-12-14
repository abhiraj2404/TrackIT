import { PermissionRequest } from "@/components/PermissionRequest";
import { ScreenTimeCard } from "@/components/screen-time-card";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { useAuth } from "@/contexts/AuthContext";
import type { User } from "@/services/screenTimeService";
import { formatScreenTime, getCurrentUser, getWeeklyAverage, getWeeklyTotal, syncUsageStatsToFirebase } from "@/services/screenTimeService";
import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";

export default function HomeScreen() {
  const { user: authUser, logout } = useAuth();
  const [user, setUser] = useState<User | null>(null);
  const [weeklyAverage, setWeeklyAverage] = useState(0);
  const [weeklyTotal, setWeeklyTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      if (!authUser) return;

      setLoading(true);
      try {
        // Sync usage stats from native module to Firebase
        await syncUsageStatsToFirebase(authUser.uid);

        // Fetch user data
        const displayName = authUser.displayName || authUser.email?.split("@")[0] || "User";
        const userData = await getCurrentUser(authUser.uid, displayName);
        setUser(userData);

        // Fetch weekly data
        const avg = await getWeeklyAverage(authUser.uid);
        const total = await getWeeklyTotal(authUser.uid);
        setWeeklyAverage(avg);
        setWeeklyTotal(total);
      } catch (error) {
        console.error("Error loading screen time:", error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
    // Refresh every 30 seconds to update screen time
    const interval = setInterval(loadData, 30000);
    return () => clearInterval(interval);
  }, [authUser]);

  if (loading || !user) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  const displayName = authUser?.displayName || authUser?.email?.split("@")[0] || user.name;
  const todayScreenTime = formatScreenTime(user.screenTime);
  const averageScreenTime = formatScreenTime(weeklyAverage);

  return (
    <ScrollView style={styles.container}>
      <PermissionRequest />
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

      <ScreenTimeCard title="Today's Screen Time" time={todayScreenTime} subtitle="Your total usage today" />

      <ScreenTimeCard title="Weekly Average" time={averageScreenTime} subtitle="Average daily usage this week" />

      <ScreenTimeCard title="Weekly Total" time={formatScreenTime(weeklyTotal)} subtitle="Total usage this week" />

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
  }
});
