import { requireNativeModule } from 'expo-modules-core';
import { ExpoUsageStatsModuleInterface } from './ExpoUsageStats.types';

// The module name here must match the Kotlin 'Name("ExpoUsageStats")' definition
const UsageStatsModule: ExpoUsageStatsModuleInterface = requireNativeModule('ExpoUsageStats');

// Re-export the functions from the module for easy access
export const checkUsagePermission = UsageStatsModule.checkUsagePermission;
export const openUsageSettings = UsageStatsModule.openUsageSettings;
export const getDailyUsageStats = UsageStatsModule.getDailyUsageStats;

// You can export the entire module as default if preferred
export default UsageStatsModule;