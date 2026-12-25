/**
 * Native WebRTC globals required by mediasoup-client on React Native.
 */

import { registerGlobals } from 'react-native-webrtc';

let ready = false;

export function ensureWebRtcGlobals(): void {
  if (ready) {
    return;
  }
  registerGlobals();
  ready = true;
}
