/**
 * Runtime microphone permission for voice rooms.
 * Android needs the request because RECORD_AUDIO is declared in the manifest.
 * iOS asks from the Info.plist usage text when getUserMedia starts.
 */

import { Alert, Linking, PermissionsAndroid, Platform } from 'react-native';

export async function ensureMicPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') {
    return true;
  }

  const permission = PermissionsAndroid.PERMISSIONS.RECORD_AUDIO;
  if (await PermissionsAndroid.check(permission)) {
    return true;
  }

  const result = await PermissionsAndroid.request(permission, {
    title: 'Allow microphone',
    message: 'BIGB uses the microphone so you can speak in a live study room.',
    buttonPositive: 'Allow',
    buttonNegative: 'Not now',
  });

  if (result === PermissionsAndroid.RESULTS.GRANTED) {
    return true;
  }

  if (result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
    Alert.alert(
      'Microphone is turned off',
      'Turn on Microphone for BIGB in Settings to join a live room.',
      [
        { text: 'Not now', style: 'cancel' },
        { text: 'Open Settings', onPress: () => void Linking.openSettings() },
      ],
    );
  }
  return false;
}
