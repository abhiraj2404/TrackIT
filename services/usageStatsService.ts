import { NativeModules, Platform } from "react-native";

// Debug: Log all available native modules
if (__DEV__ && Platform.OS === "android") {
  console.log("Available native modules:", Object.keys(NativeModules));
}

const { UsageStats } = NativeModules;

// Debug: Log UsageStats module
if (__DEV__ && Platform.OS === "android") {
  console.log("UsageStats module:", UsageStats);
  if (UsageStats) {
    console.log("UsageStats methods:", Object.keys(UsageStats));
  }
}

class UsageStatsService {
  /**
   * Check if the native module is available
   */
  private isModuleAvailable(): boolean {
    return Platform.OS === "android" && UsageStats != null;
  }

  /**
   * Check if usage access permission is granted
   */
  async checkPermission(): Promise<boolean> {
    if (!this.isModuleAvailable()) {
      console.warn("UsageStats native module not available");
      return false;
    }
    try {
      return await UsageStats.checkPermission();
    } catch (error) {
      console.error("Error checking permission:", error);
      return false;
    }
  }

  /**
   * Request usage access permission by opening Android Settings
   */
  async requestPermission(): Promise<void> {
    if (!this.isModuleAvailable()) {
      throw new Error("UsageStats API is only available on Android");
    }
    try {
      if (typeof UsageStats.requestPermission !== "function") {
        console.error("UsageStats.requestPermission is not a function. Module:", UsageStats);
        throw new Error("UsageStats.requestPermission is not available");
      }
      await UsageStats.requestPermission();
    } catch (error) {
      console.error("Error requesting permission:", error);
      throw error;
    }
  }

  /**
   * Get today's total screen time in minutes
   */
  async getTodayUsageStats(): Promise<number> {
    if (!this.isModuleAvailable()) {
      console.warn("UsageStats native module not available");
      return 0;
    }
    try {
      if (typeof UsageStats.getTodayUsageStats !== "function") {
        console.error("UsageStats.getTodayUsageStats is not a function. Module:", UsageStats);
        return 0;
      }
      const minutes = await UsageStats.getTodayUsageStats();
      return minutes || 0;
    } catch (error) {
      console.error("Error getting usage stats:", error);
      return 0;
    }
  }
}

export default new UsageStatsService();
