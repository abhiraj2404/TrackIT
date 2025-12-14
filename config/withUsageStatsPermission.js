const { withAndroidManifest } = require('@expo/config-plugins');

const withUsageStatsPermission = (config) => {
    return withAndroidManifest(config, (config) => {
        // Add the PACKAGE_USAGE_STATS permission
        if (!Array.isArray(config.modResults.manifest[ 'uses-permission' ])) {
            config.modResults.manifest[ 'uses-permission' ] = [];
        }

        // Check if the permission is already present to avoid duplicates
        const usageStatsPermission = 'android.permission.PACKAGE_USAGE_STATS';
        const isPresent = config.modResults.manifest[ 'uses-permission' ].some(
            (permission) => permission.$[ 'android:name' ] === usageStatsPermission
        );

        if (!isPresent) {
            config.modResults.manifest[ 'uses-permission' ].push({
                $: {
                    'android:name': usageStatsPermission,
                    // tools:ignore is recommended because this is a Protected Permission
                    'xmlns:tools': 'http://schemas.android.com/tools',
                    'tools:ignore': 'ProtectedPermissions',
                },
            });
        }

        return config;
    });
};

module.exports = withUsageStatsPermission;