/**
 * Text / photo / poll / question / achievement composer sheet.
 */

import { useCallback, useEffect, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { Camera, ChevronLeft, FileText, Images, Trash2 } from 'lucide-react-native';

import { useAuthStore } from '@/features/auth/store/auth.store';
import { ComposeIdentity } from '@/features/feed/components/ComposeIdentity';
import {
  ComposeHeader,
  ComposeTool,
  HideKeyboardButton,
  MediaStrip,
} from '@/features/feed/components/ComposeParts';
import {
  AchievementComposerFields,
  ComposeKindChips,
  PollComposerFields,
  QuestionComposerFields,
  type ComposePostKind,
} from '@/features/feed/components/FeedComposeExtras';
import { FeedMediaViewer } from '@/features/feed/components/FeedMediaViewer';
import { usePostDrafts } from '@/features/feed/hooks/usePostDrafts';
import {
  canChoosePostIdentity,
  choiceByKey,
  defaultPostAsKey,
  mustPostAsInstitute,
  postAsChoices,
  postedAsPayload,
} from '@/features/feed/lib/post-as-institute';
import {
  captureFeedPhoto,
  MAX_POST_IMAGES,
  MediaPickError,
  pickFeedImages,
} from '@/features/feed/lib/pick-feed-image';
import { formatPostTime } from '@/features/feed/lib/to-feed-card-post';
import { toIsoDate } from '@/shared/ui/AppDateField';
import type { ComposeMediaItem } from '@/features/feed/lib/upload-post-image';
import type {
  AchievementKind,
  FeedPost,
  PollDuration,
} from '@/features/feed/types/feed.types';
import { resolveFontFamily } from '@/shared/constants/fonts';
import { resolveUploadUrl } from '@/shared/lib/resolve-upload-url';
import { fontSize, lineHeight, ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import {
  AppText,
  ConfirmModal,
  KeyboardSheet,
  Spinner,
  useDiscardGuard,
} from '@/shared/ui';
import { showErrorToast, showToast } from '@/shared/ui/toast';

const MAX_LENGTH = 5000;
const COUNTER_FROM = 4500;

export type FeedComposeInput = {
  content: string;
  /** Photos in display order — new camera/gallery picks and resumed draft photos. */
  media?: ComposeMediaItem[];
  /** Set when publishing a resumed draft so the caller can remove it. */
  draftId?: string;
  type?: ComposePostKind;
  poll?: {
    options: string[];
    duration: PollDuration;
  };
  question?: {
    isAskMentor: boolean;
  };
  achievement?: {
    kind: AchievementKind;
    board: string;
    date: string;
    note?: string;
  };
  postedAsInstitute?: boolean;
  postedAsInstituteId?: string;
};

export type FeedComposeSheetProps = {
  visible: boolean;
  busy: boolean;
  onClose: () => void;
  onSubmit: (input: FeedComposeInput) => void;
  heading?: string;
  placeholder?: string;
  /** Adds "Save draft" on close and a Drafts list. */
  enableDrafts?: boolean;
  /** Opens this saved draft in the composer. */
  initialDraft?: FeedPost | null;
  initialType?: ComposePostKind;
  lockType?: boolean;
};

type Snapshot = { content: string; mediaKey: string; extraKey: string; identityKey: string };

function mediaKeyOf(list: ComposeMediaItem[]): string {
  return list.map((item) => item.uri).join('|');
}

function extraKeyOf(parts: {
  type: ComposePostKind;
  pollOptions: string[];
  pollDuration: PollDuration;
  askMentor: boolean;
  achievementKind: AchievementKind;
  achievementBoard: string;
  achievementDate: string;
}): string {
  return [
    parts.type,
    parts.pollOptions.join('|'),
    parts.pollDuration,
    parts.askMentor ? '1' : '0',
    parts.achievementKind,
    parts.achievementBoard,
    parts.achievementDate,
  ].join('::');
}

function kindFromPost(post: FeedPost): ComposePostKind {
  if (post.type === 'poll' || post.type === 'question' || post.type === 'achievement') {
    return post.type;
  }
  return 'text';
}

/**
 * Bottom sheet for a public post, optionally with photos or a richer post type.
 */
export function FeedComposeSheet({
  visible,
  busy,
  onClose,
  onSubmit,
  heading = 'Create post',
  placeholder = 'Write like an officer — clear, specific, useful.',
  enableDrafts = false,
  initialDraft = null,
  initialType = 'text',
  lockType = false,
}: FeedComposeSheetProps) {
  const theme = useTheme();
  const { height: windowHeight } = useWindowDimensions();
  const token = useAuthStore((state) => state.accessToken);
  const user = useAuthStore((state) => state.user);
  const [content, setContent] = useState('');
  const [identityKey, setIdentityKey] = useState(() => defaultPostAsKey(user));
  const [photos, setPhotos] = useState<ComposeMediaItem[]>([]);
  const [draftId, setDraftId] = useState<string | null>(null);
  const [loaded, setLoaded] = useState<Snapshot | null>(null);
  const [view, setView] = useState<'write' | 'drafts'>('write');
  const [postType, setPostType] = useState<ComposePostKind>(initialType);
  const [pollOptions, setPollOptions] = useState(['', '']);
  const [pollDuration, setPollDuration] = useState<PollDuration>('7d');
  const [askMentor, setAskMentor] = useState(false);
  const [achievementKind, setAchievementKind] = useState<AchievementKind>('recommended');
  const [achievementBoard, setAchievementBoard] = useState('');
  const [achievementDate, setAchievementDate] = useState(toIsoDate(new Date()));
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);

  const drafts = usePostDrafts(token, visible && enableDrafts);
  const draftItems = drafts.draftsQuery.data?.items ?? [];

  const extraKey = extraKeyOf({
    type: postType,
    pollOptions,
    pollDuration,
    askMentor,
    achievementKind,
    achievementBoard,
    achievementDate,
  });

  const reset = useCallback(() => {
    setContent('');
    setPhotos([]);
    setDraftId(null);
    setLoaded(null);
    setView('write');
    setPostType(initialType);
    setPollOptions(['', '']);
    setPollDuration('7d');
    setAskMentor(false);
    setAchievementKind('recommended');
    setAchievementBoard('');
    setAchievementDate(toIsoDate(new Date()));
    setIdentityKey(defaultPostAsKey(user));
    setPreviewIndex(null);
  }, [initialType, user]);

  useEffect(() => {
    if (!visible) {
      reset();
      return;
    }
    if (initialDraft) {
      openDraft(initialDraft);
      return;
    }
    setPostType(initialType);
    // openDraft reads the latest user and post fields when the sheet opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialDraft?.id, initialType, reset, visible]);

  const trimmed = content.trim();
  const filledPoll = pollOptions.map((item) => item.trim()).filter(Boolean);
  const hasWork =
    trimmed.length > 0 ||
    photos.length > 0 ||
    filledPoll.length > 0 ||
    achievementBoard.trim().length > 0 ||
    postType !== initialType;
  const changedSinceLoad =
    !loaded ||
    loaded.content !== content ||
    loaded.mediaKey !== mediaKeyOf(photos) ||
    loaded.extraKey !== extraKey ||
    loaded.identityKey !== identityKey;
  const dirty = hasWork && changedSinceLoad;
  const canPost =
    content.length <= MAX_LENGTH &&
    (postType === 'poll'
      ? filledPoll.length >= 2
      : postType === 'question'
        ? trimmed.length > 0
        : postType === 'achievement'
          ? achievementBoard.trim().length > 0 && trimmed.length > 0
          : trimmed.length > 0 || photos.length > 0);
  const saving = drafts.saveDraft.isPending;
  const extraOpen = postType !== 'text';
  const showPostAs = mustPostAsInstitute(user) || canChoosePostIdentity(user);

  const close = useCallback(() => {
    if (!busy && !saving) {
      onClose();
    }
  }, [busy, onClose, saving]);

  const guard = useDiscardGuard(dirty && !busy, close, visible);

  const roomLeft = MAX_POST_IMAGES - photos.length;

  const addPhotos = (next: ComposeMediaItem[]) => {
    if (!next.length) {
      return;
    }
    setPhotos((current) => [...current, ...next].slice(0, MAX_POST_IMAGES));
  };

  const pickPhotos = async () => {
    if (roomLeft <= 0) {
      showToast.info('Photo limit', `A post can have up to ${MAX_POST_IMAGES} photos.`);
      return;
    }
    try {
      const picked = await pickFeedImages(roomLeft);
      addPhotos(picked.map((asset) => ({ key: asset.uri, uri: asset.uri, asset })));
    } catch (error) {
      if (error instanceof MediaPickError) {
        showToast.info('Photos', error.message);
      }
    }
  };

  const takePhoto = async () => {
    if (roomLeft <= 0) {
      showToast.info('Photo limit', `A post can have up to ${MAX_POST_IMAGES} photos.`);
      return;
    }
    try {
      const photo = await captureFeedPhoto();
      if (photo) {
        addPhotos([{ key: photo.uri, uri: photo.uri, asset: photo }]);
      }
    } catch (error) {
      if (error instanceof MediaPickError) {
        showToast.info('Camera', error.message);
      }
    }
  };

  const removePhoto = (key: string) => {
    setPhotos((current) => current.filter((item) => item.key !== key));
  };

  const buildInput = (): FeedComposeInput => ({
    content: trimmed,
    media: photos,
    draftId: draftId ?? undefined,
    type: postType,
    poll:
      postType === 'poll'
        ? { options: filledPoll, duration: pollDuration }
        : undefined,
    question: postType === 'question' ? { isAskMentor: askMentor } : undefined,
    achievement:
      postType === 'achievement'
        ? {
            kind: achievementKind,
            board: achievementBoard.trim(),
            date: achievementDate,
          }
        : undefined,
    ...postedAsPayload(user, identityKey),
  });

  const submit = () => {
    if (busy) {
      return;
    }
    if (postType === 'poll' && filledPoll.length < 2) {
      showToast.info('Poll', 'Add at least two options.');
      return;
    }
    if (postType === 'achievement' && !achievementBoard.trim()) {
      showToast.info('Achievement', 'Add the board name.');
      return;
    }
    onSubmit(buildInput());
  };

  const saveDraft = () => {
    drafts.saveDraft.mutate(
      {
        ...buildInput(),
        media: photos,
        draftId: draftId ?? undefined,
      },
      {
        onSuccess: () => {
          guard.keepEditing();
          showToast.success('Draft saved', 'Open Drafts in the composer to finish it.');
          onClose();
        },
        onError: (error) => showErrorToast(error, 'Could not save this draft.', 'Drafts'),
      },
    );
  };

  const openDraft = (post: FeedPost) => {
    const media: ComposeMediaItem[] = (post.media || [])
      .filter((item) => item.mediaType === 'image')
      .map((item) => {
        const uri = resolveUploadUrl(item.thumbnail || item.url) || item.url;
        return {
          key: item.url,
          uri,
          remote: { url: item.url, thumbnail: item.thumbnail, mediaType: item.mediaType },
        };
      });
    const nextType = kindFromPost(post);
    const nextOptions = post.poll?.options.map((item) => item.text) ?? ['', ''];
    const nextDuration = post.poll?.duration ?? '7d';
    const nextAsk = Boolean(post.question?.isAskMentor);
    const nextKind = post.achievement?.kind ?? 'recommended';
    const nextBoard = post.achievement?.board ?? '';
    const nextDate = post.achievement?.date
      ? String(post.achievement.date).slice(0, 10)
      : toIsoDate(new Date());
    setContent(post.content);
    setPhotos(media);
    setDraftId(post.id);
    setPostType(nextType);
    setPollOptions(nextOptions.length >= 2 ? nextOptions : ['', '']);
    setPollDuration(nextDuration);
    setAskMentor(nextAsk);
    setAchievementKind(nextKind);
    setAchievementBoard(nextBoard);
    setAchievementDate(nextDate);
    const nextIdentity =
      post.author?.role === 'institute' && post.author.id
        ? `institute:${post.author.id}`
        : defaultPostAsKey(user);
    const allowedIdentity = postAsChoices(user).some((choice) => choice.key === nextIdentity)
      ? nextIdentity
      : defaultPostAsKey(user);
    setIdentityKey(allowedIdentity);
    setLoaded({
      content: post.content,
      mediaKey: mediaKeyOf(media),
      extraKey: extraKeyOf({
        type: nextType,
        pollOptions: nextOptions.length >= 2 ? nextOptions : ['', ''],
        pollDuration: nextDuration,
        askMentor: nextAsk,
        achievementKind: nextKind,
        achievementBoard: nextBoard,
        achievementDate: nextDate,
      }),
      identityKey: allowedIdentity,
    });
    setView('write');
  };

  const deleteDraft = (id: string) => {
    drafts.deleteDraft.mutate(id, {
      onSuccess: () => {
        if (id === draftId) {
          reset();
          setView('drafts');
        }
        showToast.success('Draft deleted');
      },
      onError: (error) => showErrorToast(error, 'Could not delete this draft.', 'Drafts'),
    });
  };

  const draftsPill = enableDrafts ? (
    <Pressable
      accessibilityRole="button"
      onPress={() => setView('drafts')}
      style={({ pressed }) => [
        styles.draftsPill,
        { borderColor: theme.colors.border, opacity: pressed ? 0.75 : 1 },
      ]}>
      <FileText color={theme.colors.textSecondary} size={ms(14)} strokeWidth={2} />
      <AppText color="secondary" variant="caption" weight="semibold">
        Drafts{draftItems.length ? ` · ${draftItems.length}` : ''}
      </AppText>
    </Pressable>
  ) : null;

  const typePlaceholder =
    postType === 'poll'
      ? 'Ask a clear question the community can vote on.'
      : postType === 'question'
        ? 'Ask one specific question. Mentors and members can answer.'
        : postType === 'achievement'
          ? 'Share a short story about this result.'
          : placeholder;

  return (
    <>
      <KeyboardSheet
        height={extraOpen ? 0.92 : 'auto'}
        onRequestClose={view === 'drafts' ? () => setView('write') : guard.requestClose}
        visible={visible}>
        {view === 'drafts' ? (
          <>
            <ComposeHeader
              leading={
                <Pressable
                  accessibilityLabel="Back to composer"
                  accessibilityRole="button"
                  hitSlop={10}
                  onPress={() => setView('write')}
                  style={({ pressed }) => [
                    styles.backBtn,
                    { backgroundColor: theme.colors.surface, opacity: pressed ? 0.7 : 1 },
                  ]}>
                  <ChevronLeft color={theme.colors.text} size={ms(20)} strokeWidth={2.2} />
                </Pressable>
              }
              onClose={() => setView('write')}
              title={draftItems.length ? `Drafts · ${draftItems.length}` : 'Drafts'}
            />
            {drafts.draftsQuery.isPending ? (
              <Spinner label="Loading drafts" size="small" style={styles.draftsState} />
            ) : draftItems.length === 0 ? (
              <View style={styles.draftsState}>
                <View style={[styles.emptyIcon, { backgroundColor: theme.colors.surface }]}>
                  <FileText color={theme.colors.textMuted} size={ms(22)} strokeWidth={1.8} />
                </View>
                <AppText variant="label" weight="semibold">
                  No drafts yet
                </AppText>
                <AppText color="muted" style={styles.centerText} variant="caption">
                  Close the composer with unsent text and pick “Save draft”.
                </AppText>
              </View>
            ) : (
              <ScrollView
                keyboardShouldPersistTaps="handled"
                style={{ maxHeight: windowHeight * 0.55 }}>
                {draftItems.map((post) => (
                  <DraftRow
                    active={post.id === draftId}
                    key={post.id}
                    onDelete={() => deleteDraft(post.id)}
                    onOpen={() => openDraft(post)}
                    post={post}
                  />
                ))}
              </ScrollView>
            )}
          </>
        ) : (
          <View style={extraOpen ? styles.writeFill : undefined}>
            <ComposeHeader
              actionDisabled={!canPost || saving}
              actionLabel="Post"
              busy={busy}
              onAction={submit}
              onClose={guard.requestClose}
              title={draftId ? 'Finish draft' : heading}
            />
            {extraOpen ? null : (
              <ComposeIdentity
                key={identityKey}
                caption={draftId ? 'Editing a saved draft' : 'Sharing with the community'}
                choice={choiceByKey(user, identityKey)}
                choices={postAsChoices(user)}
                locked={mustPostAsInstitute(user)}
                onChange={setIdentityKey}
                trailing={draftsPill}
              />
            )}
            {extraOpen ? null : (
              <ComposeKindChips locked={lockType} onChange={setPostType} value={postType} />
            )}
            <ScrollView
              keyboardShouldPersistTaps="handled"
              nestedScrollEnabled
              contentContainerStyle={extraOpen ? styles.writeScrollContent : undefined}
              style={extraOpen ? styles.writeScroll : { maxHeight: windowHeight * 0.5 }}>
              {extraOpen ? (
                <>
                  {showPostAs ? (
                    <ComposeIdentity
                      key={identityKey}
                      caption="Sharing with the community"
                      choice={choiceByKey(user, identityKey)}
                      choices={postAsChoices(user)}
                      locked={mustPostAsInstitute(user)}
                      onChange={setIdentityKey}
                    />
                  ) : null}
                  <ComposeKindChips locked={lockType} onChange={setPostType} value={postType} />
                </>
              ) : null}
              <TextInput
                autoFocus={!extraOpen}
                editable={!busy}
                maxLength={MAX_LENGTH + 200}
                multiline
                onChangeText={setContent}
                placeholder={typePlaceholder}
                placeholderTextColor={theme.colors.textMuted}
                scrollEnabled
                style={[
                  styles.input,
                  {
                    color: theme.colors.text,
                    fontFamily: resolveFontFamily('regular'),
                    maxHeight: windowHeight * (photos.length ? 0.22 : extraOpen ? 0.14 : 0.34),
                    minHeight: extraOpen ? vs(72) : vs(110),
                  },
                ]}
                value={content}
              />
              {postType === 'poll' ? (
                <PollComposerFields
                  disabled={busy}
                  duration={pollDuration}
                  onAdd={() => setPollOptions((current) => [...current, ''].slice(0, 6))}
                  onChangeOption={(index, value) =>
                    setPollOptions((current) =>
                      current.map((item, itemIndex) => (itemIndex === index ? value : item)),
                    )
                  }
                  onDuration={setPollDuration}
                  onRemove={(index) =>
                    setPollOptions((current) => current.filter((_, itemIndex) => itemIndex !== index))
                  }
                  options={pollOptions}
                />
              ) : null}
              {postType === 'question' ? (
                <QuestionComposerFields
                  askMentor={askMentor}
                  disabled={busy}
                  onToggle={() => setAskMentor((value) => !value)}
                />
              ) : null}
              {postType === 'achievement' ? (
                <AchievementComposerFields
                  board={achievementBoard}
                  date={achievementDate}
                  disabled={busy}
                  kind={achievementKind}
                  onBoard={setAchievementBoard}
                  onDate={setAchievementDate}
                  onKind={setAchievementKind}
                />
              ) : null}
              {photos.length ? (
                <MediaStrip
                  items={photos.map((item) => ({ key: item.key, uri: item.uri }))}
                  onAdd={roomLeft > 0 && !busy ? () => void pickPhotos() : undefined}
                  onPressItem={(index) => setPreviewIndex(index)}
                  onRemove={busy ? undefined : removePhoto}
                  singleHeight={vs(170)}
                />
              ) : null}
              {photos.length ? (
                <AppText color="muted" variant="caption">
                  Tap a photo to inspect it full size before posting.
                </AppText>
              ) : null}
            </ScrollView>
            <View style={[styles.toolbar, { borderTopColor: theme.colors.border }]}>
              <View style={styles.tools}>
                <ComposeTool
                  Icon={Camera}
                  disabled={busy || roomLeft <= 0}
                  label="Camera"
                  onPress={() => void takePhoto()}
                  tone="accent"
                />
                <ComposeTool
                  Icon={Images}
                  disabled={busy || roomLeft <= 0}
                  label={photos.length ? 'Add photos' : 'Gallery'}
                  onPress={() => void pickPhotos()}
                />
              </View>
              <HideKeyboardButton />
              {content.length >= COUNTER_FROM ? (
                <AppText
                  color={content.length > MAX_LENGTH ? 'danger' : 'muted'}
                  variant="caption"
                  weight="semibold">
                  {content.length}/{MAX_LENGTH}
                </AppText>
              ) : null}
            </View>
          </View>
        )}
      </KeyboardSheet>

      {previewIndex !== null && photos[previewIndex] ? (
        <FeedMediaViewer
          initialIndex={previewIndex}
          onClose={() => setPreviewIndex(null)}
          uris={photos.map((item) => item.uri)}
          visible
        />
      ) : null}

      <ConfirmModal
        Icon={FileText}
        cancelLabel="Keep editing"
        confirmLabel="Discard"
        message={
          enableDrafts
            ? 'Save it as a draft to finish later, or discard it.'
            : 'Your text and photo will be lost if you leave now.'
        }
        onCancel={guard.keepEditing}
        onConfirm={guard.discard}
        onSecondary={enableDrafts ? saveDraft : undefined}
        secondaryLabel={enableDrafts ? (draftId ? 'Update draft' : 'Save draft') : undefined}
        secondaryLoading={saving}
        title={enableDrafts ? 'Keep this post?' : 'Discard this post?'}
        tone="danger"
        visible={guard.asking}
      />
    </>
  );
}

type DraftRowProps = {
  post: FeedPost;
  active: boolean;
  onOpen: () => void;
  onDelete: () => void;
};

function DraftRow({ post, active, onOpen, onDelete }: DraftRowProps) {
  const theme = useTheme();
  const image = post.media.find((item) => item.mediaType === 'image');
  const thumb = resolveUploadUrl(image?.thumbnail || image?.url);
  const kind =
    post.type === 'poll'
      ? 'Poll'
      : post.type === 'question'
        ? 'Question'
        : post.type === 'achievement'
          ? 'Achievement'
          : null;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onOpen}
      style={({ pressed }) => [
        styles.draftRow,
        {
          borderColor: active ? theme.colors.primary : theme.colors.border,
          backgroundColor: pressed ? theme.colors.surface : theme.colors.background,
        },
      ]}>
      {thumb ? <Image source={{ uri: thumb }} style={styles.draftThumb} /> : null}
      <View style={styles.draftBody}>
        <AppText numberOfLines={2} variant="body">
          {post.content || kind || 'Photo draft'}
        </AppText>
        <AppText color="muted" variant="caption">
          {kind ? `${kind} · ` : ''}Saved {formatPostTime(post.createdAt)}
        </AppText>
      </View>
      <Pressable
        accessibilityLabel="Delete draft"
        accessibilityRole="button"
        hitSlop={10}
        onPress={onDelete}
        style={({ pressed }) => [styles.draftDelete, { opacity: pressed ? 0.6 : 1 }]}>
        <Trash2 color={theme.colors.danger} size={ms(17)} strokeWidth={2} />
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  writeFill: {
    flex: 1,
    minHeight: 0,
  },
  writeScroll: {
    flex: 1,
    minHeight: 0,
  },
  writeScrollContent: {
    paddingBottom: vs(16),
  },
  input: {
    minHeight: vs(110),
    marginTop: vs(12),
    marginBottom: vs(10),
    paddingHorizontal: 0,
    paddingVertical: 0,
    textAlignVertical: 'top',
    fontSize: fontSize(17),
    lineHeight: lineHeight(17, 1.45),
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: s(10),
    marginTop: vs(12),
    paddingTop: vs(12),
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  tools: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: s(8),
  },
  draftsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(5),
    height: ms(30),
    paddingHorizontal: s(10),
    borderRadius: ms(15),
    borderWidth: 1,
  },
  backBtn: {
    width: ms(34),
    height: ms(34),
    borderRadius: ms(17),
    alignItems: 'center',
    justifyContent: 'center',
  },
  draftsState: {
    alignItems: 'center',
    gap: vs(6),
    paddingVertical: vs(36),
  },
  emptyIcon: {
    width: ms(52),
    height: ms(52),
    borderRadius: ms(26),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: vs(4),
  },
  centerText: {
    textAlign: 'center',
    maxWidth: s(260),
  },
  draftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(12),
    borderWidth: 1,
    borderRadius: ms(16),
    padding: ms(12),
    marginTop: vs(10),
  },
  draftThumb: {
    width: ms(48),
    height: ms(48),
    borderRadius: ms(10),
  },
  draftBody: {
    flex: 1,
    minWidth: 0,
    gap: vs(3),
  },
  draftDelete: {
    padding: ms(6),
  },
});
