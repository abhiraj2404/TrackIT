// Export the types
export * from './src/ExpoUsageStats.types';

// Export the module functions
export { 
  checkUsagePermission, 
  openUsageSettings, 
  getDailyUsageStats 
} from './src/ExpoUsageStatsModule';

// You can also export the default if it exists
// export { default as ExpoUsageStats } from './src/ExpoUsageStatsModule';