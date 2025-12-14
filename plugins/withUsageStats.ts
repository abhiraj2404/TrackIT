import { ConfigPlugin, withAndroidManifest } from "@expo/config-plugins";

const withUsageStats: ConfigPlugin = (config) => {
  // Add permission to AndroidManifest
  config = withAndroidManifest(config, (config) => {
    const androidManifest = config.modResults;
    const { manifest } = androidManifest;

    if (!manifest["uses-permission"]) {
      manifest["uses-permission"] = [];
    }

    // Check if permission already exists
    const hasPermission = manifest["uses-permission"].some(
      (perm: any) => perm.$["android:name"] === "android.permission.PACKAGE_USAGE_STATS"
    );

    if (!hasPermission) {
      // Add PACKAGE_USAGE_STATS permission
      manifest["uses-permission"].push({
        $: {
          "android:name": "android.permission.PACKAGE_USAGE_STATS"
        }
      });
    }

    return config;
  });

  return config;
};

export default withUsageStats;
