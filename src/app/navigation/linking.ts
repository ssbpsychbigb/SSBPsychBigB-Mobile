/**
 * Deep links for Learn, assessments, posts, and profiles — same paths as the web app.
 */

import {
  getStateFromPath as defaultGetStateFromPath,
  type LinkingOptions,
} from '@react-navigation/native';

import type { RootStackParamList } from '@/app/navigation/types';

export const rootLinking: LinkingOptions<RootStackParamList> = {
  prefixes: [
    'bigb://',
    'https://app.bigb.in',
    'https://ssbpsychbigb.com',
    'https://www.ssbpsychbigb.com',
  ],
  getStateFromPath(path, options) {
    const [head = ''] = String(path || '').replace(/^\/+/, '').split('?');
    const clean = head.replace(/\/$/, '');
    if (clean === 'assessments') {
      return {
        routes: [{ name: 'Learn', params: { hub: 'tests' } }],
      };
    }
    if (clean === 'workspace' || clean === 'my-space') {
      return { routes: [{ name: 'Workspace' }] };
    }
    return defaultGetStateFromPath(path, options);
  },
  config: {
    screens: {
      App: {
        screens: {
          homepage: '',
          mentor: 'mentor',
          reels: 'clips',
        },
      },
      Learn: 'learn',
      News: 'news',
      NewsArticle: 'news/:slug',
      CourseDetail: 'learn/courses/:slug',
      LessonPlayer: 'learn/courses/:slug/lessons/:lessonId',
      CourseCheckout: 'learn/checkout/:slug',
      CourseWishlist: 'learn/wishlist',
      Bookmarks: 'saved',
      Search: 'search',
      LearningPathDetail: 'learn/paths/:pathSlug',
      MyCertificates: 'learn/certificates',
      CertificateVerify: 'certificates/verify/:code',
      AssessmentDetail: 'assessments/:slug',
      AssessmentAttempt: 'assessments/:slug/attempt/:attemptId',
      AssessmentResult: 'assessments/:slug/attempt/:attemptId/result',
      AssessmentLeaderboard: 'assessments/:slug/leaderboard',
      AssessmentCheckout: 'assessments/:slug/checkout',
      PostDetail: 'posts/:postId',
      HashtagFeed: 'hashtags/:tag',
      Trash: 'trash',
      Drafts: 'drafts',
      Workspace: 'my-space',
      MemberProfile: 'u/:username',
      ClubHome: 'c/:slug',
      VoiceRoom: 'communities/live/:roomId',
      StudioCourses: 'educator/courses',
      StudioCourseEdit: 'educator/courses/:courseId',
      EducatorCollaborations: 'educator/collaborations',
      InstituteCourses: 'institute/courses',
      Notifications: 'notifications',
      YourProfiles: 'user/profiles',
    },
  },
};
