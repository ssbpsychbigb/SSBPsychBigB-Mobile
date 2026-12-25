/**
 * Full-screen photo and video viewer.
 * Photos support pinch zoom, double-tap zoom, and swipe-to-close.
 * Video uses our own controls — not the system player bar.
 */

import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  GestureDetector,
  GestureHandlerRootView,
  ScrollView,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { BadgeCheck, Pause, Play, Volume2, VolumeX, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Video, { type OnLoadData, type OnProgressData, type VideoRef } from 'react-native-video';

import { ms, s, vs } from '@/shared/lib/responsive';
import { AppText, AvatarFace } from '@/shared/ui';

export type FeedMediaPost = {
  name: string;
  initials: string;
  avatarColor: string;
  avatarUri?: string;
  verified?: boolean;
  timeLabel: string;
  caption: string;
  tags: string[];
  likesLabel: string;
  commentsLabel: string;
};

export type FeedMediaViewerProps = {
  visible: boolean;
  uris: string[];
  initialIndex?: number;
  videoUri?: string | null;
  post?: FeedMediaPost;
  onAuthorPress?: () => void;
  onClose: () => void;
};

const MIN_SCALE = 1;
const MAX_SCALE = 4;
const DOUBLE_TAP_SCALE = 2.5;
const DISMISS_DISTANCE = 112;
const DISMISS_VELOCITY = 900;

function clock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds || 0));
  const minutes = Math.floor(safe / 60);
  const rest = safe % 60;
  return `${minutes}:${String(rest).padStart(2, '0')}`;
}

function clamp(value: number, min: number, max: number) {
  'worklet';
  return Math.min(max, Math.max(min, value));
}

export function FeedMediaViewer({
  visible,
  uris,
  initialIndex = 0,
  videoUri,
  post,
  onAuthorPress,
  onClose,
}: FeedMediaViewerProps) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [frame, setFrame] = useState({ width, height });
  const [index, setIndex] = useState(initialIndex);
  const [zoomed, setZoomed] = useState(false);
  const start = Math.min(Math.max(initialIndex, 0), Math.max(uris.length - 1, 0));
  const dismissY = useSharedValue(0);
  const chromeHidden = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      setIndex(start);
      setZoomed(false);
      dismissY.value = 0;
      chromeHidden.value = 0;
    }
  }, [chromeHidden, dismissY, start, visible]);

  const backdropStyle = useAnimatedStyle(() => {
    const progress = Math.min(1, Math.abs(dismissY.value) / 280);
    return { opacity: 1 - progress * 0.78 };
  });
  const stageStyle = useAnimatedStyle(() => {
    const shrink = Math.min(0.08, Math.abs(dismissY.value) / 1400);
    return {
      transform: [{ translateY: dismissY.value }, { scale: 1 - shrink }],
    };
  });
  const chromeStyle = useAnimatedStyle(() => {
    const fade = Math.min(1, Math.abs(dismissY.value) / 72);
    return { opacity: chromeHidden.value ? 0 : 1 - fade };
  });

  return (
    <Modal
      animationType="fade"
      navigationBarTranslucent
      onRequestClose={onClose}
      statusBarTranslucent
      transparent
      visible={visible}>
      <GestureHandlerRootView style={styles.root}>
        <Animated.View pointerEvents="none" style={[styles.backdrop, backdropStyle]} />
        <Animated.View
          onLayout={(event) => {
            const nextWidth = Math.round(event.nativeEvent.layout.width);
            const nextHeight = Math.round(event.nativeEvent.layout.height);
            setFrame((current) =>
              current.width === nextWidth && current.height === nextHeight
                ? current
                : { width: nextWidth, height: nextHeight },
            );
          }}
          style={[styles.media, stageStyle]}>
          {videoUri ? (
            <ViewerVideo uri={videoUri} />
          ) : (
            <ScrollView
              contentOffset={{ x: start * width, y: 0 }}
              decelerationRate="fast"
              horizontal
              onMomentumScrollEnd={(event) => {
                const next = Math.round(event.nativeEvent.contentOffset.x / width);
                setIndex(Math.min(uris.length - 1, Math.max(0, next)));
                setZoomed(false);
                dismissY.value = 0;
              }}
              pagingEnabled
              scrollEnabled={!zoomed && uris.length > 1}
              showsHorizontalScrollIndicator={false}>
              {uris.map((uri, slide) => (
                <ZoomPhoto
                  active={slide === index}
                  chromeHidden={chromeHidden}
                  dismissY={dismissY}
                  height={frame.height || height}
                  key={`${uri}-${slide}`}
                  onClose={onClose}
                  onZoomChange={setZoomed}
                  uri={uri}
                  width={frame.width || width}
                />
              ))}
            </ScrollView>
          )}
          {uris.length > 1 && !videoUri ? (
            <View pointerEvents="none" style={styles.dots}>
              {uris.map((uri, dot) => (
                <View key={`${uri}-${dot}`} style={[styles.dot, dot === index ? styles.dotOn : null]} />
              ))}
            </View>
          ) : null}
        </Animated.View>

        {post ? <PostDetails post={post} /> : null}

        <Animated.View style={[styles.topBar, { top: insets.top + vs(8) }, chromeStyle]}>
          <IconButton label="Close" onPress={onClose}>
            <X color="#FFFFFF" size={ms(18)} strokeWidth={2.4} />
          </IconButton>
          {post ? (
            <Pressable
              accessibilityRole={onAuthorPress ? 'link' : undefined}
              disabled={!onAuthorPress}
              onPress={onAuthorPress}
              style={styles.authorHit}>
              <View style={[styles.avatar, { backgroundColor: post.avatarColor }]}>
                <AvatarFace label={post.initials} size={ms(34)} uri={post.avatarUri} />
              </View>
              <View style={styles.authorText}>
                <View style={styles.nameRow}>
                  <AppText numberOfLines={1} style={styles.name} weight="bold">
                    {post.name}
                  </AppText>
                  {post.verified ? (
                    <BadgeCheck color="#4C9AFF" size={ms(14)} strokeWidth={2.2} />
                  ) : null}
                </View>
                <AppText numberOfLines={1} style={styles.meta} variant="caption">
                  {post.timeLabel}
                </AppText>
              </View>
            </Pressable>
          ) : null}
          {uris.length > 1 && !videoUri ? (
            <View style={styles.counter}>
              <AppText style={styles.counterText} variant="caption" weight="semibold">
                {index + 1}/{uris.length}
              </AppText>
            </View>
          ) : null}
        </Animated.View>
      </GestureHandlerRootView>
    </Modal>
  );
}

function IconButton({
  label,
  onPress,
  children,
}: {
  label: string;
  onPress: () => void;
  children: ReactNode;
}) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [styles.iconBtn, { opacity: pressed ? 0.72 : 1 }]}>
      {children}
    </Pressable>
  );
}

function ViewerVideo({ uri }: { uri: string }) {
  const videoRef = useRef<VideoRef>(null);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [chrome, setChrome] = useState(true);
  const [trackWidth, setTrackWidth] = useState(0);

  useEffect(() => {
    if (paused || !chrome) {
      return;
    }
    const timer = setTimeout(() => setChrome(false), 2400);
    return () => clearTimeout(timer);
  }, [chrome, paused]);

  const togglePlay = () => {
    setPaused((value) => !value);
    setChrome(true);
  };

  const seekTo = (locationX: number) => {
    if (!duration || !trackWidth) {
      return;
    }
    const ratio = Math.min(1, Math.max(0, locationX / trackWidth));
    const next = ratio * duration;
    videoRef.current?.seek(next);
    setCurrent(next);
    setChrome(true);
  };

  const ratio = duration > 0 ? Math.min(1, current / duration) : 0;

  return (
    <View style={styles.stage}>
      <Video
        ignoreSilentSwitch="ignore"
        muted={muted}
        onEnd={() => {
          setPaused(true);
          setChrome(true);
          setCurrent(duration);
        }}
        onError={() => setFailed(true)}
        onLoad={(event: OnLoadData) => {
          setReady(true);
          setDuration(event.duration || 0);
        }}
        onProgress={(event: OnProgressData) => {
          if (!paused) {
            setCurrent(event.currentTime);
          }
        }}
        paused={paused}
        progressUpdateInterval={200}
        ref={videoRef}
        resizeMode="contain"
        source={{ uri }}
        style={StyleSheet.absoluteFill}
      />

      <Pressable accessibilityLabel={paused ? 'Play' : 'Pause'} onPress={togglePlay} style={styles.stageHit} />

      {!ready && !failed ? (
        <View pointerEvents="none" style={styles.centerBadge}>
          <ActivityIndicator color="#FFFFFF" />
        </View>
      ) : null}

      {failed ? (
        <View pointerEvents="none" style={styles.centerBadge}>
          <AppText style={styles.failText} variant="label" weight="semibold">
            Couldn't play this video
          </AppText>
        </View>
      ) : null}

      {paused && ready && !failed ? (
        <View pointerEvents="none" style={styles.centerBadge}>
          <View style={styles.playBadge}>
            <Play color="#FFFFFF" fill="#FFFFFF" size={ms(28)} />
          </View>
        </View>
      ) : null}

      {chrome && ready && !failed ? (
        <View style={[styles.dock, { bottom: vs(10) }]}>
          <View style={styles.dockRow}>
            <Pressable
              accessibilityLabel={paused ? 'Play' : 'Pause'}
              accessibilityRole="button"
              hitSlop={8}
              onPress={togglePlay}
              style={styles.dockPlay}>
              {paused ? (
                <Play color="#FFFFFF" fill="#FFFFFF" size={ms(16)} />
              ) : (
                <Pause color="#FFFFFF" fill="#FFFFFF" size={ms(16)} />
              )}
            </Pressable>
            <AppText style={styles.time} variant="caption" weight="semibold">
              {clock(current)}
            </AppText>
            <Pressable
              accessibilityLabel="Seek"
              onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)}
              onPress={(event) => seekTo(event.nativeEvent.locationX)}
              style={styles.trackHit}>
              <View style={styles.track}>
                <View style={[styles.trackFill, { width: `${ratio * 100}%` }]} />
              </View>
            </Pressable>
            <AppText style={styles.time} variant="caption" weight="semibold">
              {clock(duration)}
            </AppText>
            <Pressable
              accessibilityLabel={muted ? 'Unmute' : 'Mute'}
              accessibilityRole="button"
              hitSlop={8}
              onPress={() => {
                setMuted((value) => !value);
                setChrome(true);
              }}
              style={styles.dockPlay}>
              {muted ? (
                <VolumeX color="#FFFFFF" size={ms(18)} strokeWidth={2.2} />
              ) : (
                <Volume2 color="#FFFFFF" size={ms(18)} strokeWidth={2.2} />
              )}
            </Pressable>
          </View>
        </View>
      ) : null}
    </View>
  );
}

function PostDetails({ post }: { post: FeedMediaPost }) {
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const long = post.caption.length > 110;
  const text = open || !long ? post.caption : `${post.caption.slice(0, 100).trim()}…`;

  return (
    <View style={[styles.details, { paddingBottom: Math.max(insets.bottom, vs(12)) }]}>
      {post.caption ? (
        <AppText style={styles.caption}>
          <AppText style={styles.name} weight="bold">
            {post.name}{' '}
          </AppText>
          {text}
          {long ? (
            <AppText onPress={() => setOpen((value) => !value)} style={styles.more} weight="semibold">
              {open ? '  less' : ' more'}
            </AppText>
          ) : null}
        </AppText>
      ) : null}
      {post.tags.length > 0 ? (
        <ScrollView
          contentContainerStyle={styles.tagRow}
          horizontal
          showsHorizontalScrollIndicator={false}>
          {post.tags.map((tag) => (
            <View key={tag} style={styles.tag}>
              <AppText style={styles.tagText} variant="caption" weight="semibold">
                {tag}
              </AppText>
            </View>
          ))}
        </ScrollView>
      ) : null}
      <AppText style={styles.meta} variant="caption">
        {post.likesLabel} reactions · {post.commentsLabel} comments
      </AppText>
    </View>
  );
}

function ZoomPhoto({
  uri,
  width,
  height,
  active,
  chromeHidden,
  dismissY,
  onClose,
  onZoomChange,
}: {
  uri: string;
  width: number;
  height: number;
  active: boolean;
  chromeHidden: SharedValue<number>;
  dismissY: SharedValue<number>;
  onClose: () => void;
  onZoomChange: (zoomed: boolean) => void;
}) {
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedX = useSharedValue(0);
  const savedY = useSharedValue(0);
  const live = useSharedValue(active);
  const zoomed = useSharedValue(false);
  const canPan = useSharedValue(false);
  const canDismiss = useSharedValue(active);

  const resetPhoto = () => {
    scale.value = 1;
    savedScale.value = 1;
    translateX.value = 0;
    translateY.value = 0;
    savedX.value = 0;
    savedY.value = 0;
    dismissY.value = 0;
    chromeHidden.value = 0;
    zoomed.value = false;
    canPan.value = false;
    canDismiss.value = live.value;
    onZoomChange(false);
  };

  useEffect(() => {
    live.value = active;
    canPan.value = active && zoomed.value;
    canDismiss.value = active && !zoomed.value;
    if (!active) {
      resetPhoto();
    }
    // resetPhoto closes over shared values that stay stable for this slide.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  const pinch = usePinchGesture({
    enabled: live,
    onActivate: () => {
      'worklet';
      savedScale.value = scale.value;
      dismissY.value = 0;
    },
    onUpdate: (event) => {
      'worklet';
      scale.value = clamp(savedScale.value * event.scale, MIN_SCALE, MAX_SCALE);
    },
    onDeactivate: () => {
      'worklet';
      if (scale.value <= 1.04) {
        scale.value = withSpring(1);
        translateX.value = withSpring(0);
        translateY.value = withSpring(0);
        savedScale.value = 1;
        savedX.value = 0;
        savedY.value = 0;
        zoomed.value = false;
        canPan.value = false;
        canDismiss.value = live.value;
        runOnJS(onZoomChange)(false);
        return;
      }
      savedScale.value = scale.value;
      const maxX = ((scale.value - 1) * width) / 2;
      const maxY = ((scale.value - 1) * height) / 2;
      translateX.value = withSpring(clamp(translateX.value, -maxX, maxX));
      translateY.value = withSpring(clamp(translateY.value, -maxY, maxY));
      savedX.value = translateX.value;
      savedY.value = translateY.value;
      zoomed.value = true;
      canPan.value = live.value;
      canDismiss.value = false;
      runOnJS(onZoomChange)(true);
    },
  });

  const doubleTap = useTapGesture({
    enabled: live,
    numberOfTaps: 2,
    maxDelay: 260,
    maxDistance: 18,
    onActivate: () => {
      'worklet';
      dismissY.value = 0;
      if (scale.value > 1.05) {
        scale.value = withSpring(1);
        translateX.value = withSpring(0);
        translateY.value = withSpring(0);
        savedScale.value = 1;
        savedX.value = 0;
        savedY.value = 0;
        zoomed.value = false;
        canPan.value = false;
        canDismiss.value = live.value;
        runOnJS(onZoomChange)(false);
        return;
      }
      scale.value = withSpring(DOUBLE_TAP_SCALE);
      savedScale.value = DOUBLE_TAP_SCALE;
      zoomed.value = true;
      canPan.value = live.value;
      canDismiss.value = false;
      runOnJS(onZoomChange)(true);
    },
  });

  const movePan = usePanGesture({
    enabled: canPan,
    maxPointers: 1,
    minDistance: 4,
    onActivate: () => {
      'worklet';
      savedX.value = translateX.value;
      savedY.value = translateY.value;
    },
    onUpdate: (event) => {
      'worklet';
      const maxX = Math.max(0, ((scale.value - 1) * width) / 2);
      const maxY = Math.max(0, ((scale.value - 1) * height) / 2);
      translateX.value = clamp(savedX.value + event.translationX, -maxX, maxX);
      translateY.value = clamp(savedY.value + event.translationY, -maxY, maxY);
    },
    onDeactivate: () => {
      'worklet';
      savedX.value = translateX.value;
      savedY.value = translateY.value;
    },
  });

  const dismissPan = usePanGesture({
    enabled: canDismiss,
    maxPointers: 1,
    activeOffsetY: [-16, 16],
    failOffsetX: [-18, 18],
    onUpdate: (event) => {
      'worklet';
      dismissY.value = event.translationY;
    },
    onDeactivate: (event) => {
      'worklet';
      const shouldClose =
        Math.abs(dismissY.value) > DISMISS_DISTANCE || Math.abs(event.velocityY) > DISMISS_VELOCITY;
      if (!shouldClose) {
        chromeHidden.value = 0;
        dismissY.value = withSpring(0, { damping: 18, stiffness: 220 });
        return;
      }
      chromeHidden.value = 1;
      const direction = dismissY.value >= 0 ? 1 : -1;
      dismissY.value = withTiming(direction * height, { duration: 140 }, (finished) => {
        if (finished) {
          runOnJS(onClose)();
        }
      });
    },
  });

  const composed = useSimultaneousGestures(pinch, doubleTap, movePan, dismissPan);

  const photoStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  return (
    <GestureDetector gesture={composed}>
      <Animated.View
        accessibilityLabel="Photo"
        accessibilityRole="image"
        style={[styles.slide, { width, height }]}>
        <Animated.Image
          resizeMode="contain"
          source={{ uri }}
          style={[{ width, height }, photoStyle]}
        />
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#000000',
  },
  stage: {
    flex: 1,
    backgroundColor: '#000000',
  },
  stageHit: {
    ...StyleSheet.absoluteFill,
  },
  media: {
    flex: 1,
  },
  topBar: {
    position: 'absolute',
    left: s(10),
    right: s(10),
    zIndex: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(10),
  },
  authorHit: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(8),
    minWidth: 0,
  },
  avatar: {
    width: ms(34),
    height: ms(34),
    borderRadius: ms(17),
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  authorText: {
    flex: 1,
    minWidth: 0,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(4),
  },
  name: {
    color: '#FFFFFF',
    flexShrink: 1,
  },
  meta: {
    color: 'rgba(255,255,255,0.72)',
  },
  details: {
    paddingHorizontal: s(16),
    paddingTop: vs(12),
    gap: vs(8),
    backgroundColor: '#000000',
  },
  caption: {
    color: '#FFFFFF',
  },
  more: {
    color: 'rgba(255,255,255,0.65)',
  },
  tagRow: {
    flexDirection: 'row',
    gap: s(8),
    paddingRight: s(8),
  },
  tag: {
    borderRadius: ms(999),
    paddingHorizontal: s(10),
    paddingVertical: vs(4),
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  tagText: {
    color: '#FFFFFF',
  },
  iconBtn: {
    width: ms(44),
    height: ms(44),
    borderRadius: ms(22),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  counter: {
    borderRadius: ms(12),
    paddingHorizontal: s(10),
    paddingVertical: vs(4),
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  counterText: {
    color: '#FFFFFF',
  },
  slide: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  dots: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: vs(10),
    flexDirection: 'row',
    justifyContent: 'center',
    gap: s(6),
  },
  dot: {
    width: ms(6),
    height: ms(6),
    borderRadius: ms(3),
    backgroundColor: 'rgba(255,255,255,0.4)',
  },
  dotOn: {
    width: ms(16),
    backgroundColor: '#FFFFFF',
  },
  centerBadge: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  failText: {
    color: '#FFFFFF',
  },
  playBadge: {
    width: ms(68),
    height: ms(68),
    borderRadius: ms(34),
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: ms(4),
  },
  dock: {
    position: 'absolute',
    left: s(12),
    right: s(12),
    zIndex: 4,
  },
  dockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(8),
    paddingHorizontal: s(8),
    paddingVertical: vs(6),
    borderRadius: ms(16),
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  dockPlay: {
    width: ms(28),
    height: ms(28),
    alignItems: 'center',
    justifyContent: 'center',
  },
  time: {
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
    minWidth: ms(36),
  },
  trackHit: {
    flex: 1,
    height: ms(28),
    justifyContent: 'center',
  },
  track: {
    height: ms(3),
    borderRadius: ms(2),
    backgroundColor: 'rgba(255,255,255,0.28)',
    overflow: 'hidden',
  },
  trackFill: {
    height: '100%',
    backgroundColor: '#FFFFFF',
  },
});
