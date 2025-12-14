import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { useThemeColor } from "@/hooks/use-theme-color";
import usageStatsService from "@/services/usageStatsService";
import { useEffect, useState } from "react";
import { Alert, Linking, Platform, StyleSheet, TouchableOpacity } from "react-native";

export function PermissionRequest() {
  const [hasPermission, setHasPermission] = useState(false);
  const [checking, setChecking] = useState(true);
  const tintColor = useThemeColor({}, "tint");
  const backgroundColor = useThemeColor({}, "background");

  useEffect(() => {
    checkPermission();
    // Check permission periodically when component is mounted
    const interval = setInterval(checkPermission, 2000);
    return () => clearInterval(interval);
  }, []);

  const checkPermission = async () => {
    const has = await usageStatsService.checkPermission();
    setHasPermission(has);
    setChecking(false);
  };

  const requestPermission = async () => {
    try {
      await usageStatsService.requestPermission();
      // Check again after a delay to see if user granted permission
      setTimeout(checkPermission, 1500);
    } catch (error: any) {
      console.error("Error requesting permission:", error);
      // Fallback: try to open settings directly
      try {
        await Linking.openSettings();
      } catch (linkError) {
        Alert.alert("Error", "Failed to open settings. Please enable Usage Access manually in Android Settings.");
      }
    }
  };

  // Only show on Android
  if (Platform.OS !== "android") {
    return null;
  }

  if (checking) {
    return null;
  }

  if (hasPermission) {
    return null;
  }

  return (
    <ThemedView style={[styles.container, { backgroundColor: backgroundColor === "#fff" ? "#1a1a1a" : "#2a2a2a" }]}>
      <ThemedText type="title" style={styles.title}>
        Enable Usage Access
      </ThemedText>
      <ThemedText style={styles.description}>
        To track your screen time accurately, please grant usage access permission. This allows the app to see which apps you use and for
        how long.
      </ThemedText>
      <TouchableOpacity style={[styles.button, { backgroundColor: tintColor }]} onPress={requestPermission} activeOpacity={0.8}>
        <ThemedText style={styles.buttonText} lightColor="#fff" darkColor="#000">
          Open Settings
        </ThemedText>
      </TouchableOpacity>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    margin: 16,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3
  },
  title: {
    marginBottom: 8
  },
  description: {
    marginBottom: 16,
    opacity: 0.7,
    fontSize: 14,
    lineHeight: 20
  },
  button: {
    padding: 14,
    borderRadius: 8,
    alignItems: "center"
  },
  buttonText: {
    fontWeight: "600",
    fontSize: 16
  }
});
