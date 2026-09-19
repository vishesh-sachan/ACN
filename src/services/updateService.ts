import { Platform } from 'react-native';
import Constants from 'expo-constants';
import type { AppUpdateInfo } from 'acn-call-monitor';

const CURRENT_VERSION = Constants.expoConfig?.version ?? '1.0.0';
const DEFAULT_UPDATE_SERVER = 'https://acn.nytkode.com';

export class UpdateService {
  static async checkForUpdates(serverUrl: string = DEFAULT_UPDATE_SERVER): Promise<AppUpdateInfo | null> {
    if (Platform.OS !== 'android') return null;

    try {
      const url = `${serverUrl}/api/v1/app/check-update?version=${CURRENT_VERSION}&platform=android`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);

      const res = await fetch(url, {
        headers: {
          'User-Agent': `ACN-Android/${CURRENT_VERSION}`,
        },
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        if (data && data.hasUpdate && data.downloadUrl) {
          return {
            hasUpdate: true,
            latestVersion: data.latestVersion || '1.0.1',
            currentVersion: CURRENT_VERSION,
            downloadUrl: data.downloadUrl,
            releaseNotes: data.releaseNotes || 'Bug fixes and performance improvements.',
            mandatory: Boolean(data.mandatory),
          };
        }
      }
      return null;
    } catch {
      return null;
    }
  }

  static getCurrentVersion(): string {
    return CURRENT_VERSION;
  }
}
