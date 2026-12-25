/**
 * Course studio API — same `/courses/studio/*` contract as the web creator.
 */

import { apiRequest } from '@/shared/api';
import type { PickedAsset } from '@/features/auth/types/register-form';
import { toMultipartFilePart } from '@/features/auth/lib/upload-asset';

export type StudioPublishPolicy = {
  requireCoursePublishApproval: boolean;
  canEditPolicy: boolean;
  canModerate: boolean;
};

export type StudioQuizQuestion = {
  prompt: string;
  options: string[];
  correctIndex: number;
};

export type StudioLesson = {
  id: string;
  title: string;
  lessonType: string;
  durationSec: number;
  sequence: number;
  videoUrl?: string;
  videoPath?: string;
  bodyHtml?: string;
  resourcePaths?: string[];
  previewAvailable?: boolean;
  quiz?: {
    passPct: number;
    timeLimitSec: number;
    questions: StudioQuizQuestion[];
  };
  liveStartsAt?: string | null;
};

export type StudioSection = {
  id: string;
  title: string;
  sequence: number;
  lessons: StudioLesson[];
};

export type StudioCourseStats = {
  enrolled?: number;
  completed?: number;
  avgProgress?: number;
  freeEnrolled?: number;
  paidEnrolled?: number;
  revenueInr?: number;
};

export type StudioCourseRow = {
  id: string;
  title: string;
  slug: string;
  status: string;
  description?: string;
  price?: number;
  examGoals?: string[];
  coverPath?: string;
  instructorId?: string | null;
  instituteId?: string | null;
  instructorName?: string;
  instructor?: { id?: string; fullName?: string; name?: string } | null;
  institute?: { id?: string; fullName?: string; name?: string } | null;
  submittedAt?: string | null;
  reviewNote?: string;
  sections?: StudioSection[];
  lessonCount?: number;
  sectionCount?: number;
  stats?: StudioCourseStats;
};

export type StudioLearner = {
  id: string;
  studentId?: string;
  name: string;
  username?: string;
  courseTitle?: string;
  progressPct: number;
  source: string;
  status: string;
  enrolledAt: string | null;
  lastActivityAt?: string | null;
};

export type StudioEnrollmentsResponse = {
  summary: {
    courses: number;
    publishedCourses: number;
    enrollments: number;
    uniqueStudents: number;
    completed: number;
    paidEnrolled: number;
    freeEnrolled: number;
    revenueInr: number;
  };
  items: StudioLearner[];
  total: number;
};

export type StudioAnnouncement = {
  id: string;
  title: string;
  body: string;
  createdAt: string | null;
  scheduledAt?: string | null;
  publishedAt?: string | null;
  status?: 'published' | 'scheduled' | string;
};

export type StudioQuestion = {
  id: string;
  body: string;
  createdAt: string | null;
  author: { id: string; name: string; username: string } | null;
  course: { id: string; title: string; slug: string } | null;
};

export type InactiveLearner = {
  enrollmentId: string;
  progressPct: number;
  lastActiveAt: string | null;
  learner: { id: string; name: string } | null;
  course: { title: string; slug: string } | null;
};

export type StudioCreateInput = {
  title: string;
  description?: string;
  price?: number;
  pricing?: 'free' | 'paid';
  type?: string;
  examGoals?: string[];
  difficulty?: string;
  publishAs?: 'personal' | 'institute';
};

function formFile(asset: PickedAsset, field: string): FormData {
  const formData = new FormData();
  formData.append(
    field,
    toMultipartFilePart(asset, field) as unknown as Blob,
  );
  return formData;
}

export const courseStudioApi = {
  listMine(token: string) {
    return apiRequest<{
      items: StudioCourseRow[];
      publishPolicy?: StudioPublishPolicy;
    }>('/courses/studio/mine', { token });
  },

  getPublishPolicy(token: string) {
    return apiRequest<StudioPublishPolicy>('/courses/studio/publish-policy', {
      token,
    });
  },

  setPublishPolicy(requireCoursePublishApproval: boolean, token: string) {
    return apiRequest<StudioPublishPolicy>('/courses/studio/publish-policy', {
      method: 'PATCH',
      token,
      body: { requireCoursePublishApproval },
    });
  },

  enrollments(token: string, courseId?: string) {
    const qs = courseId
      ? `?limit=40&courseId=${encodeURIComponent(courseId)}`
      : '?limit=40';
    return apiRequest<StudioEnrollmentsResponse>(
      `/courses/studio/enrollments${qs}`,
      { token },
    );
  },

  create(input: StudioCreateInput, token: string) {
    return apiRequest<StudioCourseRow>('/courses/studio', {
      method: 'POST',
      token,
      body: input,
    });
  },

  get(courseId: string, token: string) {
    return apiRequest<StudioCourseRow>(
      `/courses/studio/${encodeURIComponent(courseId)}`,
      { token },
    );
  },

  update(courseId: string, body: Record<string, unknown>, token: string) {
    return apiRequest<StudioCourseRow>(
      `/courses/studio/${encodeURIComponent(courseId)}`,
      { method: 'PATCH', token, body },
    );
  },

  addSection(courseId: string, title: string, token: string) {
    return apiRequest<StudioSection>(
      `/courses/studio/${encodeURIComponent(courseId)}/sections`,
      { method: 'POST', token, body: { title } },
    );
  },

  deleteSection(courseId: string, sectionId: string, token: string) {
    return apiRequest<{ deleted: boolean }>(
      `/courses/studio/${encodeURIComponent(courseId)}/sections/${encodeURIComponent(sectionId)}`,
      { method: 'DELETE', token },
    );
  },

  addLesson(
    courseId: string,
    sectionId: string,
    body: {
      title: string;
      lessonType?: string;
      bodyHtml?: string;
      videoUrl?: string;
      liveStartsAt?: string;
    },
    token: string,
  ) {
    return apiRequest<StudioLesson>(
      `/courses/studio/${encodeURIComponent(courseId)}/sections/${encodeURIComponent(sectionId)}/lessons`,
      { method: 'POST', token, body },
    );
  },

  updateLesson(
    courseId: string,
    lessonId: string,
    body: Record<string, unknown>,
    token: string,
  ) {
    return apiRequest<StudioLesson>(
      `/courses/studio/${encodeURIComponent(courseId)}/lessons/${encodeURIComponent(lessonId)}`,
      { method: 'PATCH', token, body },
    );
  },

  deleteLesson(courseId: string, lessonId: string, token: string) {
    return apiRequest<{ deleted: boolean }>(
      `/courses/studio/${encodeURIComponent(courseId)}/lessons/${encodeURIComponent(lessonId)}`,
      { method: 'DELETE', token },
    );
  },

  uploadCover(courseId: string, asset: PickedAsset, token: string) {
    return apiRequest<StudioCourseRow>(
      `/courses/studio/${encodeURIComponent(courseId)}/cover`,
      { method: 'POST', token, formData: formFile(asset, 'file') },
    );
  },

  uploadLessonVideo(
    courseId: string,
    lessonId: string,
    asset: PickedAsset,
    token: string,
  ) {
    return apiRequest<StudioLesson>(
      `/courses/studio/${encodeURIComponent(courseId)}/lessons/${encodeURIComponent(lessonId)}/video`,
      { method: 'POST', token, formData: formFile(asset, 'file') },
    );
  },

  submit(courseId: string, token: string) {
    return apiRequest<StudioCourseRow>(
      `/courses/studio/${encodeURIComponent(courseId)}/submit`,
      { method: 'POST', token, body: {} },
    );
  },

  unpublish(courseId: string, token: string) {
    return apiRequest<StudioCourseRow>(
      `/courses/studio/${encodeURIComponent(courseId)}/unpublish`,
      { method: 'POST', token, body: {} },
    );
  },

  approve(courseId: string, token: string) {
    return apiRequest<StudioCourseRow>(
      `/courses/studio/${encodeURIComponent(courseId)}/approve`,
      { method: 'POST', token, body: {} },
    );
  },

  reject(courseId: string, token: string) {
    return apiRequest<StudioCourseRow>(
      `/courses/studio/${encodeURIComponent(courseId)}/reject`,
      { method: 'POST', token, body: {} },
    );
  },

  assignInstructor(courseId: string, instructorUserId: string, token: string) {
    return apiRequest<StudioCourseRow>(
      `/courses/studio/${encodeURIComponent(courseId)}/instructor`,
      { method: 'POST', token, body: { instructorUserId } },
    );
  },

  listLearners(courseId: string, token: string) {
    return apiRequest<{ items: StudioLearner[]; total?: number }>(
      `/courses/studio/${encodeURIComponent(courseId)}/learners`,
      { token },
    );
  },

  listAnnouncements(courseId: string, token: string) {
    return apiRequest<{ items: StudioAnnouncement[] }>(
      `/courses/studio/${encodeURIComponent(courseId)}/announcements`,
      { token },
    );
  },

  createAnnouncement(
    courseId: string,
    input: { title: string; body: string; scheduledAt?: string },
    token: string,
  ) {
    return apiRequest<StudioAnnouncement>(
      `/courses/studio/${encodeURIComponent(courseId)}/announcements`,
      { method: 'POST', token, body: input },
    );
  },

  unansweredQuestions(token: string) {
    return apiRequest<{ items: StudioQuestion[] }>(
      '/courses/studio/alerts/questions',
      { token },
    );
  },

  inactiveLearners(token: string, days = 7) {
    return apiRequest<{ days: number; items: InactiveLearner[] }>(
      `/courses/studio/alerts/inactive?days=${days}`,
      { token },
    );
  },
};
