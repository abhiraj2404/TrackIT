// Define the TypeScript type for the data returned from Kotlin
export type UsageStat = {
  packageName: string;
  appName: string;
  totalTimeInForeground: number; // in milliseconds
  totalTimeVisible: number; // in milliseconds
  lastTimeUsed: number; // timestamp in milliseconds
};

// Define the TypeScript interface for the native module functions
export interface ExpoUsageStatsModuleInterface {
  /** Checks if the app has the PACKAGE_USAGE_STATS permission. */
  checkUsagePermission(): Promise<boolean>;
  
  /** Opens the Android Settings screen for the user to grant the Usage Access permission. */
  openUsageSettings(): void;
  
  /** * Retrieves app usage stats for a given time range.
   * @param startTime Start timestamp in milliseconds.
   * @param endTime End timestamp in milliseconds.
   */
  getDailyUsageStats(startTime: number, endTime: number): Promise<UsageStat[]>;
}