import { DarkTheme, DefaultTheme, ThemeProvider } from "@react-navigation/native";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef } from "react";
import { ActivityIndicator, AppState, AppStateStatus, NativeModules, View } from "react-native";
import "react-native-reanimated";

import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { syncUsageStatsToFirebase } from "@/services/screenTimeService";

function RootLayoutNav() {
  console.log("RAW NativeModules.UsageStats =", NativeModules.UsageStats);
console.log("Keys =", Object.keys(NativeModules.UsageStats ?? {}));

  const colorScheme = useColorScheme();
  const { user, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const appState = useRef(AppState.currentState);
  const syncIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Sync usage stats periodically when user is authenticated
  useEffect(() => {
    if (!user) return;

    const syncUsageStats = async () => {
      try {
        await syncUsageStatsToFirebase(user.uid);
      } catch (error) {
        console.error("Error syncing usage stats:", error);
      }
    };

    // Sync immediately when user is authenticated
    syncUsageStats();

    // Set up periodic sync every 30 seconds when app is active
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (appState.current.match(/inactive|background/) && nextAppState === "active") {
        // App came to foreground - sync immediately
        syncUsageStats();

        // Start periodic sync
        if (syncIntervalRef.current) {
          clearInterval(syncIntervalRef.current);
        }
        syncIntervalRef.current = setInterval(syncUsageStats, 30000);
      } else if (appState.current === "active" && nextAppState.match(/inactive|background/)) {
        // App went to background - stop periodic sync
        if (syncIntervalRef.current) {
          clearInterval(syncIntervalRef.current);
          syncIntervalRef.current = null;
        }
      }

      appState.current = nextAppState;
    };

    // Initialize sync if app is already active
    if (appState.current === "active") {
      syncIntervalRef.current = setInterval(syncUsageStats, 30000);
    }

    const subscription = AppState.addEventListener("change", handleAppStateChange);

    return () => {
      subscription.remove();
      if (syncIntervalRef.current) {
        clearInterval(syncIntervalRef.current);
      }
    };
  }, [user]);

  useEffect(() => {
    if (loading) return;

    const inAuthGroup = segments[0] === "(tabs)";

    if (!user) {
      // Not authenticated - redirect to login if not already there
      if (segments[0] !== "login") {
        router.replace("/login");
      }
    } else if (user) {
      // Authenticated - redirect to tabs if not already there
      if (!inAuthGroup && segments[0] !== "modal") {
        router.replace("/(tabs)");
      }
    }
  }, [user, loading, segments]);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerShown: false }} initialRouteName="login">
        <Stack.Screen name="login" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="modal" options={{ presentation: "modal", title: "Modal", headerShown: true }} />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootLayoutNav />
    </AuthProvider>
  );
}
