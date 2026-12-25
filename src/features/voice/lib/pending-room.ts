/**
 * Remembers a voice room a guest tried to open, so login can return there.
 */

let pendingRoomId: string | null = null;

export function setPendingVoiceRoom(roomId: string | null): void {
  pendingRoomId = roomId;
}

export function takePendingVoiceRoom(): string | null {
  const next = pendingRoomId;
  pendingRoomId = null;
  return next;
}

export function peekPendingVoiceRoom(): string | null {
  return pendingRoomId;
}
