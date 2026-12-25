/**
 * Typed navigation param lists for the whole app.
 */

import type { NavigatorScreenParams } from '@react-navigation/native';

import type { OtpPurpose, RegisterJoinTypeForOtp } from '@/features/auth/types/otp';

export type AuthStackParamList = {
  Splash: undefined;
  Welcome: undefined;
  Login: undefined;
  Register: undefined;
  Otp: {
    mobileNumber: string;
    purpose: OtpPurpose;
    joinType?: RegisterJoinTypeForOtp;
    debugOtp?: string;
  };
};

/** Bottom tab keys — Mentor is the elevated center FAB. */
export type AppTabRouteKey =
  | 'homepage'
  | 'reels'
  | 'mentor'
  | 'communities'
  | 'profile';

export type AppTabRoute = {
  key: AppTabRouteKey;
  title: string;
};

/** @deprecated Prefer AppTabRouteKey — kept for call-site clarity. */
export type AppTabParamList = {
  homepage: undefined;
  reels: undefined;
  mentor:
    | {
        initialPrompt?: string;
        courseId?: string;
        courseTitle?: string;
        nonce?: number;
      }
    | undefined;
  communities: undefined;
  profile: undefined;
};

export type AppStackParamList = AppTabParamList;

export type RootStackParamList = {
  Splash: undefined;
  Auth: NavigatorScreenParams<AuthStackParamList> | undefined;
  UnderReview: undefined;
  ApplicationRejected: undefined;
  ApplicationResubmit: undefined;
  Restricted: undefined;
  Onboarding: undefined;
  App: NavigatorScreenParams<AppTabParamList> | undefined;
  Workspace: undefined;
  YourProfiles: undefined;
  /** Learn hub (moved off the center FAB so Mentor can own it). */
  Learn: { hub?: 'explore' | 'mine' | 'tests' } | undefined;
  News: undefined;
  NewsArticle: { slug: string };
  Bookmarks: { tab?: 'all' | 'posts' | 'clips' | 'news' | 'courses' } | undefined;
  Drafts: undefined;
  Trash: undefined;
  HashtagFeed: { tag: string };
  Network: undefined;
  Messages: undefined;
  ChatThread: {
    conversationId: string;
    name?: string;
    username?: string;
    /** Prefill composer (story reply / share). */
    initialDraft?: string;
    /** Attach this story id on the next send. */
    briefId?: string;
  };
  MemberProfile: { username: string; name?: string };
  EditProfile: undefined;
  MemberNetwork: {
    username: string;
    name?: string;
    kind: 'followers' | 'following' | 'mutual';
  };
  Notifications: undefined;
  PostDetail: { postId: string; openComments?: boolean };
  Search: undefined;
  ClubHome: { slug: string; invite?: string };
  CreateCommunity: undefined;
  CourseDetail: { slug: string };
  CourseCheckout: { slug: string };
  LessonPlayer: { slug: string; lessonId: string };
  AssessmentDetail: { slug: string };
  AssessmentAttempt: { slug: string; attemptId: string };
  AssessmentResult: { slug: string; attemptId: string };
  AssessmentHistory: { slug?: string } | undefined;
  AssessmentBookmarks: undefined;
  AssessmentWeakTopics: undefined;
  AssessmentLeaderboard: { slug: string };
  AssessmentCheckout: { slug: string };
  CourseWishlist: undefined;
  LearningPathDetail: { pathSlug: string };
  MyCertificates: undefined;
  CertificateVerify: { code: string };
  VoiceRoom: { roomId: string };
  InstituteTeam: undefined;
  InstituteCourses: undefined;
  InstituteStudents: undefined;
  InstituteRevenue: undefined;
  InstituteSettings: undefined;
  StudioCourses: undefined;
  StudioCourseCreate: undefined;
  StudioCourseEdit: { courseId: string };
  StudioCourseComms: { courseId: string };
  StudioCourseLearners: { courseId: string };
  EducatorCollaborations: undefined;
};
