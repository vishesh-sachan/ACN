const { withAndroidManifest, withPlugins } = require('@expo/config-plugins');

function withAcnPermissions(config) {
  return withAndroidManifest(config, async (config) => {
    const androidManifest = config.modResults.manifest;

    if (!androidManifest.$) {
      androidManifest.$ = {};
    }
    if (!androidManifest.$['xmlns:tools']) {
      androidManifest.$['xmlns:tools'] = 'http://schemas.android.com/tools';
    }

    if (!androidManifest['uses-permission']) {
      androidManifest['uses-permission'] = [];
    }

    const requiredPermissions = [
      'android.permission.READ_PHONE_STATE',
      'android.permission.READ_CALL_LOG',
      'android.permission.READ_PHONE_NUMBERS',
      'android.permission.RECEIVE_BOOT_COMPLETED',
      'android.permission.INTERNET',
      'android.permission.ACCESS_NETWORK_STATE',
      'android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS',
      'android.permission.POST_NOTIFICATIONS',
      'android.permission.FOREGROUND_SERVICE',
      'android.permission.FOREGROUND_SERVICE_SPECIAL_USE',
      'android.permission.FOREGROUND_SERVICE_DATA_SYNC',
    ];

    requiredPermissions.forEach((permissionName) => {
      const exists = androidManifest['uses-permission'].some(
        (perm) => perm.$['android:name'] === permissionName
      );
      if (!exists) {
        androidManifest['uses-permission'].push({
          $: {
            'android:name': permissionName,
          },
        });
      }
    });

    // Add Foreground Service definition to application tag if not present
    const application = androidManifest.application?.[0];
    if (application) {
      if (!application.service) {
        application.service = [];
      }
      const fgServiceExists = application.service.some(
        (s) => s.$?.['android:name'] === 'com.acn.callmonitor.CallMonitorForegroundService'
      );
      if (!fgServiceExists) {
        application.service.push({
          $: {
            'android:name': 'com.acn.callmonitor.CallMonitorForegroundService',
            'android:exported': 'false',
            'android:foregroundServiceType': 'specialUse',
          },
          property: [
            {
              $: {
                'android:name': 'android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE',
                'android:value': 'Real-time cellular call metadata telemetry and webhook gateway',
              },
            },
          ],
        });
      }
    }

    // Remove any microphone or contact permissions
    const forbiddenPermissions = [
      'android.permission.RECORD_AUDIO',
      'android.permission.READ_CONTACTS',
      'android.permission.WRITE_CONTACTS',
    ];

    forbiddenPermissions.forEach((permName) => {
      androidManifest['uses-permission'].push({
        $: {
          'android:name': permName,
          'tools:node': 'remove',
        },
      });
    });

    return config;
  });
}

module.exports = function withAcnAndroid(config) {
  return withPlugins(config, [withAcnPermissions]);
};
