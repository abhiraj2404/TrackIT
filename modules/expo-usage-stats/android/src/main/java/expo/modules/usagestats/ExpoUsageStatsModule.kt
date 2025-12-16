package expo.modules.usagestats

import android.app.usage.UsageStats
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

// We explicitly import the parent UsageEvents class and its nested Event class for clarity
import android.app.usage.UsageEvents
import android.app.usage.UsageEvents.Event

class ExpoUsageStatsModule : Module() {

    // Helper function to get Context safely
    private fun getContext(): Context {
        return appContext.reactContext ?: throw IllegalStateException("Application context is not available.")
    }

    // Helper function to get UsageStatsManager safely
    private fun getUsageStatsManager(context: Context): UsageStatsManager {
        return context.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
    }

    // Helper function to retrieve the human-readable app label
    private fun getAppLabel(context: Context, packageName: String): String {
        return try {
            val packageManager = context.packageManager
            // Get the ApplicationInfo for the given package name
            val applicationInfo = packageManager.getApplicationInfo(packageName, 0)
            
            // Get the human-readable label from the ApplicationInfo
            packageManager.getApplicationLabel(applicationInfo).toString()
        } catch (e: Exception) {
            // Fall back to returning the package name itself if fetching the label fails
            packageName
        }
    }


    override fun definition() = ModuleDefinition {
        // The name the module will be imported under in JavaScript/TypeScript
        Name("ExpoUsageStats")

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

        // 3. Get the usage stats for a specified period (Now using accurate event-based calculation)
        AsyncFunction("getDailyUsageStats") {
            startTime: Double, endTime: Double, promise: expo.modules.kotlin.Promise ->

            val context = getContext()
            val usageStatsManager = getUsageStatsManager(context)

            val startTimeLong = startTime.toLong()
            val endTimeLong = endTime.toLong()

            // 1. USE queryEvents: This returns a raw stream of app lifecycle events.
            val events = usageStatsManager.queryEvents(startTimeLong, endTimeLong)
            
            // Map to store: PackageName -> Total Active Time (ms)
            val packageUsageTime = mutableMapOf<String, Long>()
            
            // Map to track the start time of the current active session for each app
            val activeSessions = mutableMapOf<String, Long>()
            
            // Use the fully qualified name for the Event instance
            val currentEvent = android.app.usage.UsageEvents.Event()

            // 2. Iterate through all events to manually calculate screen time
            while (events.hasNextEvent()) {
                events.getNextEvent(currentEvent)

                val packageName = currentEvent.packageName
                val eventType = currentEvent.eventType
                val timeStamp = currentEvent.timeStamp

                when (eventType) {
                    // 🛑 FINAL FIX: Using the simple constant names found in docs
                    Event.ACTIVITY_RESUMED -> {
                        // Mark the start of an active screen session for this package
                        activeSessions[packageName] = timeStamp
                    }
                    
                    // 🛑 FINAL FIX: Using the simple constant names found in docs
                    Event.ACTIVITY_PAUSED -> {
                        // If we have a stored resume time for this package, calculate the duration.
                        val startTime = activeSessions[packageName]
                        if (startTime != null && startTime > 0) {
                            val sessionDuration = timeStamp - startTime
                            
                            // Add the session duration to the package's total usage time
                            val currentTotal = packageUsageTime.getOrDefault(packageName, 0L)
                            packageUsageTime[packageName] = currentTotal + sessionDuration
                            
                            // Reset the session start time for this package
                            activeSessions[packageName] = 0L 
                        }
                    }
                }
            }
            
            // 3. Handle the currently running app (session not yet PAUSED)
            // Iterate over all active sessions that haven't been PAUSED yet (i.e., the app is still running)
            val now = System.currentTimeMillis()
            for ((packageName, startTime) in activeSessions) {
                if (startTime != null && startTime > 0) {
                    val sessionDuration = now - startTime
                    val currentTotal = packageUsageTime.getOrDefault(packageName, 0L)
                    packageUsageTime[packageName] = currentTotal + sessionDuration
                }
            }


            // 4. Convert the final usage map into the format expected by JavaScript
            val results = packageUsageTime
                .filter { it.value > 0 } // Filter out packages with no total calculated time
                .map { (packageName, totalTimeMs) ->
                    val appLabel = getAppLabel(context, packageName) 
                    
                    // totalTimeInForeground now holds the manually calculated, accurate screen time
                    mapOf(
                        "packageName" to packageName,
                        "appName" to appLabel, 
                        "totalTimeInForeground" to totalTimeMs, // <-- ACCURATE CALCULATED TIME
                        "totalTimeVisible" to totalTimeMs, // milliseconds
                        // Using the query end time as a proxy for last use time
                        "lastTimeUsed" to endTimeLong 
                    )
                }

            promise.resolve(results)
        }
    }
}