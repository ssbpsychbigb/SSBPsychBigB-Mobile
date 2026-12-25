/**
 * Phone course builder — details, cover, sections, lessons, publish.
 */

import { useEffect, useMemo, useState } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { launchImageLibrary } from 'react-native-image-picker';
import { ImagePlus, Plus, Trash2 } from 'lucide-react-native';

import type { RootStackParamList } from '@/app/navigation/types';
import { useRootNavigate } from '@/app/navigation/useRootNavigate';
import { useAuthStore } from '@/features/auth';
import type { PickedAsset } from '@/features/auth/types/register-form';
import {
  DEFENCE_CATEGORY_OPTIONS,
  GENERAL_CATEGORY_OPTIONS,
} from '@/features/auth/constants/exam-goals';
import {
  courseStudioApi,
  type StudioLesson,
} from '@/features/institute/api/course-studio.api';
import { instituteTeamApi } from '@/features/institute/api/institute-team.api';
import { canReviewStudioCourse } from '@/features/studio/lib/studio-access';
import {
  collectStudioPublishIssues,
  isStudioLive,
  isStudioReadOnly,
  studioInstituteId,
  studioNeedsInstituteReview,
  studioStatusLabel,
} from '@/features/studio/lib/studio-status';
import { resolveFontFamily } from '@/shared/constants/fonts';
import { ms, s, vs } from '@/shared/lib/responsive';
import { resolveUploadUrl } from '@/shared/lib/resolve-upload-url';
import { useTheme } from '@/shared/theme';
import {
  AppText,
  Button,
  ConfirmModal,
  SocialStackChrome,
  Spinner,
  usePullToRefresh,
} from '@/shared/ui';
import { showErrorToast, showToast } from '@/shared/ui/toast';

type Props = NativeStackScreenProps<RootStackParamList, 'StudioCourseEdit'>;

const LESSON_TYPES = [
  { id: 'video', label: 'Video' },
  { id: 'text', label: 'Reading' },
] as const;

/**
 * Pending review stays read-only until Accept or Reject.
 */
export function StudioCourseEditScreen({ route }: Props) {
  const theme = useTheme();
  const goRoot = useRootNavigate();
  const { courseId } = route.params;
  const token = useAuthStore((state) => state.accessToken);
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['studio', 'course', courseId, token],
    enabled: Boolean(token && courseId),
    queryFn: () => courseStudioApi.get(courseId, token as string),
  });
  const policy = useQuery({
    queryKey: ['studio', 'policy', token],
    enabled: Boolean(token),
    queryFn: () => courseStudioApi.getPublishPolicy(token as string),
  });
  const course = query.data;
  const locked = isStudioReadOnly(course?.status || '');
  const refreshControl = usePullToRefresh(() => query.refetch());

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [goals, setGoals] = useState<string[]>([]);
  const [paid, setPaid] = useState(false);
  const [price, setPrice] = useState('0');
  const [sectionTitle, setSectionTitle] = useState('');
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonBody, setLessonBody] = useState('');
  const [lessonType, setLessonType] = useState<'video' | 'text'>('video');
  const [openSection, setOpenSection] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<
    null | 'publish' | 'unpublish' | 'reject'
  >(null);

  useEffect(() => {
    if (!course) {
      return;
    }
    setTitle(course.title || '');
    setDescription(course.description || '');
    setGoals(course.examGoals || []);
    const amount = Number(course.price || 0);
    setPaid(amount > 0);
    setPrice(amount > 0 ? String(amount) : '499');
  }, [course]);

  const issues = useMemo(
    () => (course ? collectStudioPublishIssues({ ...course, title, description, examGoals: goals, price: paid ? Number(price) || 0 : 0 }) : []),
    [course, description, goals, paid, price, title],
  );

  const reload = async () => {
    await queryClient.invalidateQueries({ queryKey: ['studio', 'course', courseId] });
    await queryClient.invalidateQueries({ queryKey: ['studio', 'mine'] });
  };

  const run = async (work: () => Promise<unknown>, ok: string) => {
    try {
      await work();
      await reload();
      showToast.success(ok);
    } catch (error) {
      showErrorToast(error, 'Could not update the course.', 'Studio');
    }
  };

  const saveDetails = useMutation({
    mutationFn: () => {
      if (!token) throw new Error('Sign in first.');
      return courseStudioApi.update(
        courseId,
        {
          title: title.trim(),
          description: description.trim(),
          examGoals: goals,
          price: paid ? Number(price) || 0 : 0,
          pricing: paid ? 'paid' : 'free',
        },
        token,
      );
    },
    onSuccess: async () => {
      await reload();
      showToast.success('Saved');
    },
    onError: (error) => showErrorToast(error, 'Could not save.', 'Studio'),
  });

  const pickCover = async () => {
    if (!token || locked) return;
    const result = await launchImageLibrary({
      mediaType: 'photo',
      selectionLimit: 1,
    });
    const asset = result.assets?.[0];
    if (!asset?.uri) return;
    const picked: PickedAsset = {
      uri: asset.uri,
      type: asset.type,
      name: asset.fileName,
    };
    await run(
      () => courseStudioApi.uploadCover(courseId, picked, token),
      'Cover updated',
    );
  };

  const pickVideo = async (lesson: StudioLesson) => {
    if (!token || locked) return;
    const result = await launchImageLibrary({
      mediaType: 'video',
      selectionLimit: 1,
    });
    const asset = result.assets?.[0];
    if (!asset?.uri) return;
    const picked: PickedAsset = {
      uri: asset.uri,
      type: asset.type || 'video/mp4',
      name: asset.fileName || 'lesson.mp4',
    };
    await run(
      () => courseStudioApi.uploadLessonVideo(courseId, lesson.id, picked, token),
      'Video uploaded',
    );
  };

  const team = useQuery({
    queryKey: ['institute', 'team', token],
    enabled: Boolean(
      token && course && studioInstituteId(course) && canReviewStudioCourse(user),
    ),
    queryFn: () => instituteTeamApi.list(token as string),
  });

  if (query.isLoading && !course) {
    return (
      <SocialStackChrome title="Course">
        <Spinner label="Loading course" />
      </SocialStackChrome>
    );
  }

  if (!course) {
    return (
      <SocialStackChrome title="Course">
        <AppText color="danger" variant="caption">
          {(query.error as Error)?.message || 'Could not open this course.'}
        </AppText>
      </SocialStackChrome>
    );
  }

  const cover = resolveUploadUrl(course.coverPath);
  const canReview =
    course.status === 'pending_review' && Boolean(policy.data?.canModerate);
  const needsReview = studioNeedsInstituteReview(course, policy.data);
  const live = isStudioLive(course.status);

  return (
    <SocialStackChrome
      refreshControl={refreshControl}
      subtitle={studioStatusLabel(course.status)}
      title={course.title || 'Course'}>
      {locked ? (
        <Banner
          text={
            course.reviewNote ||
            'This course is in review. Editing stays closed until the institute accepts or rejects it.'
          }
        />
      ) : null}
      {course.status === 'unpublished' ? (
        <Banner text="Hidden from Learn. Enrolled students can still open it." />
      ) : null}

      <Pressable
        disabled={locked}
        onPress={() => void pickCover()}
        style={[
          styles.cover,
          {
            backgroundColor: theme.colors.primaryMuted,
            borderColor: theme.colors.border,
          },
        ]}>
        {cover ? (
          <Image source={{ uri: cover }} style={styles.coverImage} />
        ) : (
          <View style={styles.coverEmpty}>
            <ImagePlus color={theme.colors.primary} size={ms(22)} />
            <AppText color="brand" variant="caption" weight="semibold">
              Upload cover
            </AppText>
          </View>
        )}
      </Pressable>

      <Field
        editable={!locked}
        label="Title"
        onChangeText={setTitle}
        value={title}
      />
      <Field
        editable={!locked}
        label="Description"
        multiline
        onChangeText={setDescription}
        value={description}
      />
      <AppText variant="caption" weight="semibold">
        Category
      </AppText>
      <View style={styles.wrap}>
        {[...GENERAL_CATEGORY_OPTIONS, ...DEFENCE_CATEGORY_OPTIONS].map(
          (item) => {
            const on = goals.includes(item.value);
            return (
              <Pressable
                disabled={locked}
                key={item.value}
                onPress={() =>
                  setGoals((current) =>
                    current.includes(item.value)
                      ? current.filter((goal) => goal !== item.value)
                      : [...current, item.value],
                  )
                }
                style={[
                  styles.chip,
                  {
                    backgroundColor: on
                      ? theme.colors.primary
                      : theme.colors.surface,
                    borderColor: on
                      ? theme.colors.primary
                      : theme.colors.border,
                  },
                ]}>
                <AppText
                  color={on ? 'inverse' : 'secondary'}
                  variant="caption"
                  weight="semibold">
                  {item.label}
                </AppText>
              </Pressable>
            );
          },
        )}
      </View>
      <View style={styles.wrap}>
        <Pressable
          disabled={locked}
          onPress={() => setPaid(false)}
          style={[
            styles.chip,
            {
              backgroundColor: !paid ? theme.colors.primary : theme.colors.surface,
              borderColor: !paid ? theme.colors.primary : theme.colors.border,
            },
          ]}>
          <AppText
            color={!paid ? 'inverse' : 'secondary'}
            variant="caption"
            weight="semibold">
            Free
          </AppText>
        </Pressable>
        <Pressable
          disabled={locked}
          onPress={() => setPaid(true)}
          style={[
            styles.chip,
            {
              backgroundColor: paid ? theme.colors.primary : theme.colors.surface,
              borderColor: paid ? theme.colors.primary : theme.colors.border,
            },
          ]}>
          <AppText
            color={paid ? 'inverse' : 'secondary'}
            variant="caption"
            weight="semibold">
            Paid
          </AppText>
        </Pressable>
      </View>
      {paid ? (
        <Field
          editable={!locked}
          keyboardType="number-pad"
          label="Price in rupees"
          onChangeText={setPrice}
          value={price}
        />
      ) : null}
      {!locked ? (
        <Button
          loading={saveDetails.isPending}
          onPress={() => saveDetails.mutate()}
          variant="secondary">
          Save details
        </Button>
      ) : null}

      <AppText style={styles.heading} variant="label" weight="bold">
        Lessons
      </AppText>
      {(course.sections || []).map((section) => (
        <View
          key={section.id}
          style={[
            styles.section,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}>
          <View style={styles.sectionHead}>
            <AppText style={styles.flex} variant="label" weight="semibold">
              {section.title}
            </AppText>
            {!locked ? (
              <Pressable
                accessibilityLabel="Delete section"
                onPress={() =>
                  token
                    ? void run(
                        () =>
                          courseStudioApi.deleteSection(
                            courseId,
                            section.id,
                            token,
                          ),
                        'Section removed',
                      )
                    : undefined
                }>
                <Trash2 color={theme.colors.danger} size={ms(16)} />
              </Pressable>
            ) : null}
          </View>
          {(section.lessons || []).map((lesson) => (
            <View key={lesson.id} style={styles.lesson}>
              <View style={styles.flex}>
                <AppText numberOfLines={2} variant="caption" weight="semibold">
                  {lesson.title}
                </AppText>
                <AppText color="muted" variant="caption">
                  {lesson.lessonType === 'video'
                    ? lesson.videoPath
                      ? 'Video ready'
                      : 'Video missing'
                    : lesson.lessonType}
                </AppText>
              </View>
              {!locked && lesson.lessonType === 'video' ? (
                <Pressable onPress={() => void pickVideo(lesson)}>
                  <AppText color="brand" variant="caption" weight="semibold">
                    {lesson.videoPath ? 'Replace' : 'Upload'}
                  </AppText>
                </Pressable>
              ) : null}
              {!locked ? (
                <Pressable
                  onPress={() =>
                    token
                      ? void run(
                          () =>
                            courseStudioApi.deleteLesson(
                              courseId,
                              lesson.id,
                              token,
                            ),
                          'Lesson removed',
                        )
                      : undefined
                  }>
                  <Trash2 color={theme.colors.textMuted} size={ms(15)} />
                </Pressable>
              ) : null}
            </View>
          ))}
          {!locked ? (
            <Pressable
              onPress={() =>
                setOpenSection((current) =>
                  current === section.id ? null : section.id,
                )
              }
              style={styles.addRow}>
              <Plus color={theme.colors.primary} size={ms(14)} />
              <AppText color="brand" variant="caption" weight="semibold">
                Add lesson
              </AppText>
            </Pressable>
          ) : null}
          {openSection === section.id && !locked ? (
            <View style={styles.lessonForm}>
              <Field
                label="Lesson title"
                onChangeText={setLessonTitle}
                value={lessonTitle}
              />
              <View style={styles.wrap}>
                {LESSON_TYPES.map((item) => (
                  <Pressable
                    key={item.id}
                    onPress={() => setLessonType(item.id)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor:
                          lessonType === item.id
                            ? theme.colors.primary
                            : theme.colors.background,
                        borderColor:
                          lessonType === item.id
                            ? theme.colors.primary
                            : theme.colors.border,
                      },
                    ]}>
                    <AppText
                      color={lessonType === item.id ? 'inverse' : 'secondary'}
                      variant="caption"
                      weight="semibold">
                      {item.label}
                    </AppText>
                  </Pressable>
                ))}
              </View>
              {lessonType === 'text' ? (
                <Field
                  label="Reading"
                  multiline
                  onChangeText={setLessonBody}
                  value={lessonBody}
                />
              ) : (
                <AppText color="muted" variant="caption">
                  Save the lesson, then upload the MP4 from the lesson row.
                </AppText>
              )}
              <Button
                onPress={() => {
                  if (!token || lessonTitle.trim().length < 2) {
                    showToast.error('Lesson title', 'Give the lesson a name.');
                    return;
                  }
                  void run(async () => {
                    await courseStudioApi.addLesson(
                      courseId,
                      section.id,
                      {
                        title: lessonTitle.trim(),
                        lessonType,
                        bodyHtml:
                          lessonType === 'text' ? lessonBody.trim() : undefined,
                      },
                      token,
                    );
                    setLessonTitle('');
                    setLessonBody('');
                    setOpenSection(null);
                  }, 'Lesson added');
                }}
                size="sm">
                Save lesson
              </Button>
            </View>
          ) : null}
        </View>
      ))}

      {!locked ? (
        <View style={styles.lessonForm}>
          <Field
            label="New section"
            onChangeText={setSectionTitle}
            value={sectionTitle}
          />
          <Button
            onPress={() => {
              if (!token || sectionTitle.trim().length < 2) {
                showToast.error('Section title', 'Give the section a name.');
                return;
              }
              void run(async () => {
                await courseStudioApi.addSection(
                  courseId,
                  sectionTitle.trim(),
                  token,
                );
                setSectionTitle('');
              }, 'Section added');
            }}
            size="sm"
            variant="secondary">
            Add section
          </Button>
        </View>
      ) : null}

      {issues.length && !live ? (
        <View style={styles.issues}>
          <AppText variant="caption" weight="semibold">
            Before publish
          </AppText>
          {issues.map((issue) => (
            <AppText key={issue} color="secondary" variant="caption">
              {issue}
            </AppText>
          ))}
        </View>
      ) : null}

      {canReview ? (
        <View style={styles.actions}>
          <Button
            onPress={() =>
              token
                ? void run(
                    () => courseStudioApi.approve(courseId, token),
                    'Course published',
                  )
                : undefined
            }>
            Accept and publish
          </Button>
          <Button onPress={() => setConfirm('reject')} variant="danger">
            Reject to draft
          </Button>
        </View>
      ) : null}

      {!locked && course.status !== 'published' ? (
        <Button onPress={() => setConfirm('publish')}>
          {needsReview ? 'Submit for review' : 'Publish'}
        </Button>
      ) : null}
      {course.status === 'published' && !locked ? (
        <Button onPress={() => setConfirm('unpublish')} variant="secondary">
          Unpublish
        </Button>
      ) : null}

      {live ? (
        <View style={styles.actions}>
          <Button
            onPress={() => goRoot('StudioCourseComms', { courseId })}
            variant="secondary">
            Communication
          </Button>
          <Button
            onPress={() => goRoot('StudioCourseLearners', { courseId })}
            variant="secondary">
            Students
          </Button>
        </View>
      ) : null}

      {course.instituteId && canReviewStudioCourse(user) && !locked ? (
        <View style={styles.issues}>
          <AppText variant="label" weight="bold">
            Instructor
          </AppText>
          <AppText color="secondary" variant="caption">
            {course.instructor?.fullName ||
              course.instructorName ||
              'Not assigned'}
          </AppText>
          {(team.data || [])
            .filter((member) => member.accountStatus === 'active')
            .slice(0, 8)
            .map((member) => {
              const id = String(member.userId || member.id || '');
              if (!id) return null;
              return (
                <Pressable
                  key={id}
                  onPress={() =>
                    token
                      ? void run(
                          () =>
                            courseStudioApi.assignInstructor(
                              courseId,
                              id,
                              token,
                            ),
                          'Instructor assigned',
                        )
                      : undefined
                  }
                  style={styles.assign}>
                  <AppText numberOfLines={1} variant="caption" weight="semibold">
                    {member.fullName}
                  </AppText>
                  <AppText color="brand" variant="caption" weight="semibold">
                    Assign
                  </AppText>
                </Pressable>
              );
            })}
        </View>
      ) : null}

      <ConfirmModal
        confirmLabel={
          confirm === 'unpublish'
            ? 'Unpublish'
            : confirm === 'reject'
              ? 'Reject'
              : 'Continue'
        }
        message={
          confirm === 'unpublish'
            ? 'The course leaves Learn. Enrolled students keep access.'
            : confirm === 'reject'
              ? 'The course returns to draft and the instructor is notified.'
              : needsReview
                ? 'The institute reviews this course before it appears on Learn.'
                : 'Learners can find this course on Learn after it publishes.'
        }
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          const next = confirm;
          setConfirm(null);
          if (!token || !next) return;
          if (next === 'unpublish') {
            void run(
              () => courseStudioApi.unpublish(courseId, token),
              'Course unpublished',
            );
            return;
          }
          if (next === 'reject') {
            void run(
              () => courseStudioApi.reject(courseId, token),
              'Course returned to draft',
            );
            return;
          }
          if (issues.length) {
            showToast.error('Not ready', issues[0]);
            return;
          }
          void run(async () => {
            await courseStudioApi.update(
              courseId,
              {
                title: title.trim(),
                description: description.trim(),
                examGoals: goals,
                price: paid ? Number(price) || 0 : 0,
              },
              token,
            );
            const submitted = await courseStudioApi.submit(courseId, token);
            showToast.success(
              submitted.status === 'pending_review'
                ? 'Sent for review'
                : 'Course published',
            );
          }, 'Updated');
        }}
        title={
          confirm === 'unpublish'
            ? 'Unpublish this course?'
            : confirm === 'reject'
              ? 'Reject this course?'
              : 'Publish this course?'
        }
        visible={Boolean(confirm)}
      />
    </SocialStackChrome>
  );
}

function Banner({ text }: { text: string }) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.banner,
        {
          backgroundColor: theme.colors.primaryMuted,
          borderColor: theme.colors.border,
        },
      ]}>
      <AppText variant="caption">{text}</AppText>
    </View>
  );
}

function Field({
  label,
  value,
  onChangeText,
  editable = true,
  multiline,
  keyboardType,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  editable?: boolean;
  multiline?: boolean;
  keyboardType?: 'number-pad';
}) {
  const theme = useTheme();
  return (
    <View style={styles.field}>
      <AppText variant="caption" weight="semibold">
        {label}
      </AppText>
      <TextInput
        editable={editable}
        keyboardType={keyboardType}
        multiline={multiline}
        onChangeText={onChangeText}
        placeholderTextColor={theme.colors.textMuted}
        style={[
          styles.input,
          multiline ? styles.area : null,
          {
            color: theme.colors.text,
            borderColor: theme.colors.border,
            backgroundColor: theme.colors.surface,
            fontFamily: resolveFontFamily('regular'),
            opacity: editable ? 1 : 0.7,
          },
        ]}
        value={value}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(14),
    padding: s(12),
    marginBottom: vs(12),
  },
  cover: {
    height: vs(148),
    borderRadius: ms(18),
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    marginBottom: vs(14),
  },
  coverImage: {
    width: '100%',
    height: '100%',
  },
  coverEmpty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: vs(6),
  },
  field: {
    gap: vs(6),
    marginBottom: vs(12),
  },
  input: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(14),
    minHeight: ms(46),
    paddingHorizontal: s(12),
    paddingVertical: vs(10),
    fontSize: ms(15),
  },
  area: {
    minHeight: ms(96),
    textAlignVertical: 'top',
  },
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: s(8),
    marginTop: vs(8),
    marginBottom: vs(12),
  },
  chip: {
    minHeight: ms(36),
    paddingHorizontal: s(12),
    borderRadius: ms(999),
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heading: {
    marginTop: vs(8),
    marginBottom: vs(8),
  },
  section: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(16),
    padding: s(12),
    gap: vs(8),
    marginBottom: vs(10),
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(8),
  },
  flex: {
    flex: 1,
    minWidth: 0,
  },
  lesson: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(10),
    paddingVertical: vs(6),
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(6),
    minHeight: ms(36),
  },
  lessonForm: {
    gap: vs(8),
    marginBottom: vs(12),
  },
  issues: {
    gap: vs(4),
    marginVertical: vs(12),
  },
  actions: {
    gap: vs(8),
    marginTop: vs(8),
    marginBottom: vs(8),
  },
  assign: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: s(8),
    minHeight: ms(40),
  },
});
