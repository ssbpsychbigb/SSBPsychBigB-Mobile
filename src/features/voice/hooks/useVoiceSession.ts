/**
 * Join a mediasoup audio room on the phone: mic in, peers out, mute and leave.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Device } from 'mediasoup-client';
import type { types } from 'mediasoup-client';
import { MediaStream, mediaDevices } from 'react-native-webrtc';

import { useAuthStore } from '@/features/auth/store/auth.store';
import { connectChatSocket, getChatSocket } from '@/features/message/lib/chat.socket';
import { ensureMicPermission } from '@/shared/lib/mic-permission';
import {
  IDLE_NETWORK,
  sampleVoiceNetwork,
  type VoiceNetwork,
} from '@/features/voice/lib/voice-network';
import {
  getVoiceSocket,
  voiceConnectTransport,
  voiceConsume,
  voiceCreateTransport,
  voiceJoin,
  voiceLeave,
  voiceMute,
  voiceProduce,
  voiceResume,
  type VoicePeer,
} from '@/features/voice/lib/voice.socket';
import { ensureWebRtcGlobals } from '@/features/voice/lib/webrtc-setup';

type RemoteAudio = {
  peerId: string;
  producerId: string;
  stream: MediaStream;
};

export function useVoiceSession() {
  const token = useAuthStore((state) => state.accessToken);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [roomTitle, setRoomTitle] = useState('');
  const [peers, setPeers] = useState<VoicePeer[]>([]);
  const [muted, setMuted] = useState(true);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [remoteAudio, setRemoteAudio] = useState<RemoteAudio[]>([]);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [network, setNetwork] = useState<VoiceNetwork>(IDLE_NETWORK);
  const [sendTransport, setSendTransport] = useState<types.Transport | null>(
    null,
  );
  const [recvTransport, setRecvTransport] = useState<types.Transport | null>(
    null,
  );

  const deviceRef = useRef<Device | null>(null);
  const sendTransportRef = useRef<types.Transport | null>(null);
  const recvTransportRef = useRef<types.Transport | null>(null);
  const producerRef = useRef<types.Producer | null>(null);
  const consumersRef = useRef<Map<string, types.Consumer>>(new Map());
  const streamRef = useRef<MediaStream | null>(null);
  const roomIdRef = useRef<string | null>(null);
  const leaveRef = useRef<() => Promise<void>>(async () => undefined);

  const cleanupMedia = useCallback(() => {
    producerRef.current?.close();
    producerRef.current = null;
    sendTransportRef.current?.close();
    sendTransportRef.current = null;
    recvTransportRef.current?.close();
    recvTransportRef.current = null;
    consumersRef.current.forEach((consumer) => consumer.close());
    consumersRef.current.clear();
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    deviceRef.current = null;
    setSendTransport(null);
    setRecvTransport(null);
    setRemoteAudio([]);
    setLocalStream(null);
    setNetwork(IDLE_NETWORK);
  }, []);

  const consumeProducer = useCallback(
    async (producerId: string, peerId: string) => {
      if (!token || !recvTransportRef.current || !deviceRef.current) return;
      const result = await voiceConsume(token, {
        transportId: recvTransportRef.current.id,
        producerId,
        rtpCapabilities: deviceRef.current.rtpCapabilities,
      });
      if (!result.ok || !result.consumer) return;
      const consumer = await recvTransportRef.current.consume({
        id: result.consumer.id,
        producerId: result.consumer.producerId,
        kind: result.consumer.kind as 'audio',
        rtpParameters: result.consumer.rtpParameters as never,
      });
      consumersRef.current.set(consumer.id, consumer);
      await voiceResume(token, consumer.id);
      const stream = new MediaStream([consumer.track]);
      setRemoteAudio((prev) => [
        ...prev.filter((row) => row.producerId !== producerId),
        { peerId, producerId, stream },
      ]);
    },
    [token],
  );

  const leave = useCallback(async () => {
    if (token && roomIdRef.current) {
      try {
        await voiceLeave(token);
      } catch {
        /* ignore */
      }
    }
    cleanupMedia();
    roomIdRef.current = null;
    setRoomId(null);
    setRoomTitle('');
    setPeers([]);
    setMuted(true);
  }, [cleanupMedia, token]);

  const join = useCallback(
    async (nextRoomId: string) => {
      if (!token) {
        setError('Sign in to join a voice room.');
        return;
      }
      setJoining(true);
      setError(null);
      try {
        const allowed = await ensureMicPermission();
        if (!allowed) {
          throw new Error('Microphone permission is needed to join.');
        }
        ensureWebRtcGlobals();
        connectChatSocket(token);
        if (roomIdRef.current) await leave();
        const joined = await voiceJoin(token, nextRoomId);
        if (!joined.ok || !joined.rtpCapabilities) {
          throw new Error(joined.error || 'Could not join');
        }
        const device = new Device({ handlerName: 'ReactNative106' });
        await device.load({
          routerRtpCapabilities: joined.rtpCapabilities as never,
        });
        deviceRef.current = device;

        const sendInfo = await voiceCreateTransport(token, 'send');
        if (!sendInfo.ok || !sendInfo.transport) {
          throw new Error(sendInfo.error || 'Send transport failed');
        }
        const nextSend = device.createSendTransport(sendInfo.transport as never);
        sendTransportRef.current = nextSend;
        setSendTransport(nextSend);
        nextSend.on('connect', ({ dtlsParameters }, next, fail) => {
          voiceConnectTransport(token, nextSend.id, dtlsParameters)
            .then(() => next())
            .catch(fail);
        });
        nextSend.on('produce', ({ rtpParameters }, next, fail) => {
          voiceProduce(token, {
            transportId: nextSend.id,
            rtpParameters,
            paused: true,
          })
            .then((res) => {
              if (!res.ok || !res.producerId) {
                fail(new Error(res.error || 'Produce failed'));
                return;
              }
              next({ id: res.producerId });
            })
            .catch(fail);
        });

        const recvInfo = await voiceCreateTransport(token, 'recv');
        if (!recvInfo.ok || !recvInfo.transport) {
          throw new Error(recvInfo.error || 'Recv transport failed');
        }
        const nextRecv = device.createRecvTransport(recvInfo.transport as never);
        recvTransportRef.current = nextRecv;
        setRecvTransport(nextRecv);
        nextRecv.on('connect', ({ dtlsParameters }, next, fail) => {
          voiceConnectTransport(token, nextRecv.id, dtlsParameters)
            .then(() => next())
            .catch(fail);
        });

        const media = (await mediaDevices.getUserMedia({
          audio: true,
          video: false,
        })) as MediaStream;
        streamRef.current = media;
        setLocalStream(media);
        const track = media.getAudioTracks()[0];
        if (!track) {
          throw new Error('Microphone did not start.');
        }
        producerRef.current = await nextSend.produce({
          track: track as never,
        });
        producerRef.current.pause();
        setMuted(true);
        await voiceMute(token, true);

        roomIdRef.current = nextRoomId;
        setRoomId(nextRoomId);
        setRoomTitle(joined.room?.title || nextRoomId);
        setPeers(joined.peers || []);
        for (const peer of joined.peers || []) {
          for (const producer of peer.producers || []) {
            await consumeProducer(producer.producerId, peer.peerId);
          }
        }
      } catch (err) {
        cleanupMedia();
        roomIdRef.current = null;
        setRoomId(null);
        setError((err as Error)?.message || 'Could not join the room.');
      } finally {
        setJoining(false);
      }
    },
    [cleanupMedia, consumeProducer, leave, token],
  );

  const toggleMute = useCallback(async () => {
    if (!token || !producerRef.current) return;
    const next = !muted;
    const track = streamRef.current?.getAudioTracks()[0];
    if (next) {
      producerRef.current.pause();
      if (track) track.enabled = false;
    } else {
      producerRef.current.resume();
      if (track) track.enabled = true;
    }
    setMuted(next);
    await voiceMute(token, next);
  }, [muted, token]);

  useEffect(() => {
    if (!token || !roomId) return undefined;
    const socket = getVoiceSocket(token);
    if (!socket) return undefined;
    const onJoined = (...args: unknown[]) => {
      const payload = (args[0] || {}) as { peer: VoicePeer };
      if (!payload.peer) return;
      setPeers((prev) => {
        if (prev.some((row) => row.peerId === payload.peer.peerId)) return prev;
        return [...prev, payload.peer];
      });
    };
    const onLeft = (...args: unknown[]) => {
      const payload = (args[0] || {}) as { peerId: string };
      setPeers((prev) => prev.filter((row) => row.peerId !== payload.peerId));
      setRemoteAudio((prev) =>
        prev.filter((row) => row.peerId !== payload.peerId),
      );
    };
    const onProducer = (...args: unknown[]) => {
      const payload = (args[0] || {}) as { peerId: string; producerId: string };
      void consumeProducer(payload.producerId, payload.peerId);
    };
    const onMute = (...args: unknown[]) => {
      const payload = (args[0] || {}) as { peerId: string; muted: boolean };
      setPeers((prev) =>
        prev.map((row) =>
          row.peerId === payload.peerId ? { ...row, muted: payload.muted } : row,
        ),
      );
    };
    socket.on('voice:peer-joined', onJoined);
    socket.on('voice:peer-left', onLeft);
    socket.on('voice:new-producer', onProducer);
    socket.on('voice:peer-mute', onMute);
    return () => {
      socket.off('voice:peer-joined', onJoined);
      socket.off('voice:peer-left', onLeft);
      socket.off('voice:new-producer', onProducer);
      socket.off('voice:peer-mute', onMute);
    };
  }, [consumeProducer, roomId, token]);

  useEffect(() => {
    if (!roomId) {
      setNetwork(IDLE_NETWORK);
      return undefined;
    }
    let cancelled = false;
    const tick = () => {
      const online = Boolean(getChatSocket()?.connected);
      void sampleVoiceNetwork(
        [sendTransportRef.current, recvTransportRef.current],
        online,
      ).then((next) => {
        if (!cancelled) setNetwork(next);
      });
    };
    tick();
    const id = setInterval(tick, 2000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [roomId]);

  leaveRef.current = leave;

  useEffect(() => {
    return () => {
      void leaveRef.current();
    };
  }, []);

  return {
    roomId,
    roomTitle,
    peers,
    muted,
    joining,
    error,
    remoteAudio,
    localStream,
    network,
    sendTransport,
    recvTransport,
    join,
    leave,
    toggleMute,
  };
}
