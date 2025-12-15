package expo.modules.usagestats

import android.app.usage.UsageStats
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class ExpoUsageStatsModule : Module() {
  override fun definition() = ModuleDefinition {
    // The name the module will be imported under in JavaScript/TypeScript
    Name("ExpoUsageStats")

    // Helper function to get Context safely
    fun getContext(): Context {
        return appContext.reactContext ?: throw IllegalStateException("Application context is not available.")
    }

    // Helper function to get UsageStatsManager safely
    fun getUsageStatsManager(context: Context): UsageStatsManager {
        return context.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
    }

    // 1. Check if the user has granted the special Usage Access permission
    AsyncFunction("checkUsagePermission") { promise: expo.modules.kotlin.Promise ->
      val context = getContext()
      val appOps = context.getSystemService(Context.APP_OPS_SERVICE) as android.app.AppOpsManager
      val mode = appOps.checkOpNoThrow(
          android.app.AppOpsManager.OPSTR_GET_USAGE_STATS, 
          android.os.Process.myUid(), 
          context.packageName
      )
      
      if (mode == android.app.AppOpsManager.MODE_ALLOWED) {
          promise.resolve(true)
      } else {
          promise.resolve(false)
      }
    }

    // 2. Open the Usage Access Settings screen for the user to grant permission
    Function("openUsageSettings") {
      val context = getContext()
      val intent = Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS)
      // FLAG_ACTIVITY_NEW_TASK is required when starting an Activity from a context that is not an Activity
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK) 
      context.startActivity(intent)
    }

    // 3. Get the usage stats for a specified period
    AsyncFunction("getDailyUsageStats") { 
      startTime: Double, endTime: Double, promise: expo.modules.kotlin.Promise ->
      
      val context = getContext()
      val usageStatsManager = getUsageStatsManager(context)
      
      val startTimeLong = startTime.toLong()
      val endTimeLong = endTime.toLong()

      // Query usage stats for the specified time range.
      val usageStatsList: List<UsageStats> = usageStatsManager.queryUsageStats(
        UsageStatsManager.INTERVAL_DAILY, 
        startTimeLong,
        endTimeLong
      )

      // Convert the native List of UsageStats objects to a JSON-serializable List of Maps
      val results = usageStatsList
        .filter { it.totalTimeInForeground > 0 } // Filter out apps with no foreground time
        .map { usageStats ->
          mapOf(
            "packageName" to usageStats.packageName,
            "totalTimeInForeground" to usageStats.totalTimeInForeground, // milliseconds
            "lastTimeUsed" to usageStats.lastTimeUsed // timestamp in milliseconds
          )
        }

      promise.resolve(results)
    }
  }
}