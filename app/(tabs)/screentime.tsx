import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { useThemeColor } from "@/hooks/use-theme-color";
import { performUpdate } from "@/services/screenTimeService";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Alert, AppState, AppStateStatus, ScrollView, StyleSheet, TouchableOpacity } from "react-native";
import { UsageStat, checkUsagePermission, getDailyUsageStats, openUsageSettings } from "../../modules/expo-usage-stats";
// Assuming you have a Firebase logging function
// import { logUsageDataToFirebase } from '@/services/firebaseService';

// Helper function to format milliseconds to HH:MM:SS
const formatTime = (ms: number) => {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
};

export default function ScreenTimeTracker() {
  const [hasPermission, setHasPermission] = useState(false);
  const [usageData, setUsageData] = useState<UsageStat[]>([]);
  const [loading, setLoading] = useState(false);

  // --- Core Data Fetching Function ---
  const fetchAndLogUsage = async () => {
    setLoading(true);

    // Check permission status first
    const isGranted = await checkUsagePermission();
    setHasPermission(isGranted);

    if (!isGranted) {
      setLoading(false);
      return;
    }

    try {

      await performUpdate();
      
      // Calculate today's time range (midnight to now)
      const now = Date.now();
      const today = new Date();
      today.setHours(0, 0, 0, 0); // Set to midnight
      const startOfDay = today.getTime();

      // Get the usage stats from the native module
      const stats = await getDailyUsageStats(startOfDay, now);

      const sortedStats = stats.sort((a: UsageStat, b: UsageStat) => b.totalTimeInForeground - a.totalTimeInForeground);
      setUsageData(sortedStats);
      // console.log("Usage data successfully fetched:", sortedStats);

      // --- FIREBASE INTEGRATION POINT ---
      // You would call your Firebase function here to log the data:
      // await logUsageDataToFirebase(sortedStats);
      // console.log("Usage data successfully logged to Firebase.");
      // -----------------------------------
    } catch (error) {
      console.error("Failed to fetch usage stats:", error);
      Alert.alert("Error", "Could not retrieve app usage data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAndLogUsage();
  }, []);

  // Listen for app state changes to re-check permission when returning from settings
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextAppState: AppStateStatus) => {
      // When app comes to foreground, re-check permission
      if (nextAppState === "active") {
        fetchAndLogUsage();
      }
    });

    return () => {
      subscription.remove();
    };
  }, []);

  const requestPermission = async () => {
    openUsageSettings();
    // No need to alert - the AppState listener will automatically check when user returns
  };

  const tintColor = useThemeColor({}, "tint");

  return (
    <ScrollView style={styles.container}>
      <ThemedView style={styles.header}>
        <ThemedText type="title" style={styles.title}>
          Screen Time
        </ThemedText>
        <ThemedText style={styles.subtitle}>Track your daily app usage</ThemedText>
      </ThemedView>

      {!hasPermission && (
        <ThemedView style={styles.permissionCard}>
          <ThemedText type="subtitle" style={styles.permissionTitle}>
            Permission Required
          </ThemedText>
          <ThemedText style={styles.permissionText}>
            Usage Access permission is required to track your app usage. Please enable it in your device settings.
          </ThemedText>
          <TouchableOpacity style={[styles.button, { backgroundColor: tintColor }]} onPress={requestPermission}>
            <ThemedText style={styles.buttonText}>Grant Usage Access</ThemedText>
          </TouchableOpacity>
        </ThemedView>
      )}

      {hasPermission && (
        <>
          <TouchableOpacity style={[styles.refreshButton, { borderColor: tintColor }]} onPress={fetchAndLogUsage} disabled={loading}>
            {loading ? (
              <ActivityIndicator color={tintColor} />
            ) : (
              <ThemedText style={[styles.refreshButtonText, { color: tintColor }]}>Refresh Usage Stats</ThemedText>
            )}
          </TouchableOpacity>

          {loading && <ActivityIndicator size="large" style={styles.loader} color={tintColor} />}

          {!loading && usageData.length > 0 && (
            <ThemedView style={styles.listContainer}>
              <ThemedText type="subtitle" style={styles.listTitle}>
                Today's App Usage
              </ThemedText>
              {usageData.map((stat, index) => (
                <ThemedView key={index} style={styles.appItem}>
                  <ThemedView style={styles.appInfo}>
                    <ThemedText type="defaultSemiBold" style={styles.appName}>
                      {stat.appName}
                    </ThemedText>
                  </ThemedView>
                  <ThemedView style={styles.timeContainer}>
                    <ThemedText type="defaultSemiBold" style={[styles.timeText, { color: tintColor }]}>
                      {formatTime(stat.totalTimeInForeground)}
                    </ThemedText>
                  </ThemedView>
                </ThemedView>
              ))}
            </ThemedView>
          )}

          {!loading && usageData.length === 0 && (
            <ThemedView style={styles.emptyContainer}>
              <ThemedText style={styles.emptyText}>
                No app usage recorded for today, or the system hasn't fully logged the data yet.
              </ThemedText>
            </ThemedView>
          )}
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
  title: {
    marginBottom: 8
  },
  subtitle: {
    opacity: 0.7,
    fontSize: 16
  },
  permissionCard: {
    margin: 16,
    padding: 20,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3
  },
  permissionTitle: {
    marginBottom: 12,
    opacity: 0.9
  },
  permissionText: {
    marginBottom: 20,
    opacity: 0.7,
    lineHeight: 20
  },
  button: {
    borderRadius: 8,
    padding: 16,
    alignItems: "center"
  },
  buttonText: {
    color: "#000",
    fontSize: 16,
    fontWeight: "600"
  },
  refreshButton: {
    marginHorizontal: 16,
    marginVertical: 8,
    padding: 14,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center"
  },
  refreshButtonText: {
    fontSize: 16,
    fontWeight: "600"
  },
  loader: {
    marginVertical: 20
  },
  listContainer: {
    paddingVertical: 8
  },
  listTitle: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 4
  },
  appItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 4,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2
  },
  appInfo: {
    flex: 1
  },
  appName: {
    fontSize: 16
  },
  timeContainer: {
    alignItems: "flex-end"
  },
  timeText: {
    fontSize: 16
  },
  emptyContainer: {
    margin: 20,
    padding: 20,
    alignItems: "center"
  },
  emptyText: {
    textAlign: "center",
    opacity: 0.6,
    fontSize: 14,
    lineHeight: 20
  }
});
