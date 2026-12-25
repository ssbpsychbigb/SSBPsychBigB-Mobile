/**
 * Root navigator — public Feed shell, auth modal, status locks, onboarding.
 */

import { useEffect, useMemo, useState } from 'react';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { View, StyleSheet } from 'react-native';

import { AppLaunchSplash } from '@/app/navigation/AppLaunchSplash';
import { AppNavigator } from '@/app/navigation/AppNavigator';
import { AuthNavigator } from '@/app/navigation/AuthNavigator';
import { PermissionGate } from '@/app/providers/PermissionGate';
import type { RootStackParamList } from '@/app/navigation/types';
import {
  ApplicationRejectedScreen,
  ApplicationResubmitScreen,
  EmailVerificationHost,
  OnboardingScreen,
  RestrictedAccessScreen,
  UnderReviewScreen,
  useAuthSessionReady,
  useAuthStore,
} from '@/features/auth';
import { getPostAuthDestination } from '@/features/auth/lib/auth-routing';
import { shouldShowLaunchSplash } from '@/features/auth/lib/auth-entry';
import { HomeScreen, showsStudentMySpace } from '@/features/home';
import {
  InstituteCoursesScreen,
  InstituteRevenueScreen,
  InstituteSettingsScreen,
  InstituteStudentsScreen,
  InstituteTeamScreen,
} from '@/features/institute';
import { BookmarkScreen } from '@/features/bookmark';
import { PostDetailScreen } from '@/features/feed';
import { HashtagFeedScreen } from '@/features/feed/screens/HashtagFeedScreen';
import { SearchScreen } from '@/features/feed/screens/SearchScreen';
import { DraftsScreen } from '@/features/feed/screens/DraftsScreen';
import { TrashScreen } from '@/features/feed/screens/TrashScreen';
import { MessageScreen, ChatThreadScreen } from '@/features/message';
import { NetworkScreen } from '@/features/network';
import { NotificationsScreen } from '@/features/notifications';
import { MemberProfileScreen, MemberNetworkScreen } from '@/features/profile';
import { EditProfileScreen } from '@/features/profile/screens/EditProfileScreen';
import { YourProfilesScreen } from '@/features/profile/screens/YourProfilesScreen';
import { ClubHomeScreen, CreateCommunityScreen } from '@/features/community';
import {
  AssessmentAttemptScreen,
  AssessmentBookmarksScreen,
  AssessmentCheckoutScreen,
  AssessmentDetailScreen,
  AssessmentHistoryScreen,
  AssessmentLeaderboardScreen,
  AssessmentResultScreen,
  AssessmentWeakTopicsScreen,
} from '@/features/assessments';
import {
  CertificateVerifyScreen,
  CourseCheckoutScreen,
  CourseDetailScreen,
  CourseWishlistScreen,
  LearnScreen,
  LearningPathDetailScreen,
  LessonPlayerScreen,
  MyCertificatesScreen,
} from '@/features/learn';
import { NewsArticleScreen, NewsHubScreen } from '@/features/news';
import { VoiceRoomScreen } from '@/features/voice';
import {
  StudioCourseCommsScreen,
  StudioCourseCreateScreen,
  StudioCourseEditScreen,
  StudioCourseLearnersScreen,
  StudioCourseListScreen,
} from '@/features/studio';
import { EducatorCollaborationsScreen } from '@/features/educator';
import { rootLinking } from '@/app/navigation/linking';
import { rootNavigationRef } from '@/app/navigation/root-navigation';
import { resolveFontFamily } from '@/shared/constants/fonts';
import { useTheme } from '@/shared/theme';
import { Spinner } from '@/shared/ui';

const Stack = createNativeStackNavigator<RootStackParamList>();

type RejectedProps = NativeStackScreenProps<
  RootStackParamList,
  'ApplicationRejected'
>;

type ResubmitProps = NativeStackScreenProps<
  RootStackParamList,
  'ApplicationResubmit'
>;

function ApplicationRejectedRoute({ navigation }: RejectedProps) {
  return (
    <ApplicationRejectedScreen
      onResubmit={() => navigation.navigate('ApplicationResubmit')}
    />
  );
}

function ApplicationResubmitRoute({ navigation }: ResubmitProps) {
  return (
    <ApplicationResubmitScreen
      onBack={() => navigation.goBack()}
      onResubmitted={() => {
        // * accountStatus → pending_verification remounts UnderReview via destination.
      }}
    />
  );
}

function ModalAuthNavigator() {
  return <AuthNavigator mode="modal" />;
}

function GateAuthNavigator() {
  return <AuthNavigator mode="full" />;
}

/**
 * Top-level navigation gate with /auth/me refresh and status routing.
 */
export function RootNavigator() {
  const theme = useTheme();
  const sessionReady = useAuthSessionReady();
  const accessToken = useAuthStore((state) => state.accessToken);
  const user = useAuthStore((state) => state.user);
  const [onboardingTick, setOnboardingTick] = useState(0);
  const navigationRef = rootNavigationRef;

  const destination = useMemo(() => {
    void onboardingTick;
    if (!accessToken) {
      return 'app' as const;
    }

    return getPostAuthDestination(user);
  }, [accessToken, user, onboardingTick]);

  const appInitialRoute =
    !accessToken && shouldShowLaunchSplash() ? 'Splash' : 'App';

  useEffect(() => {
    if (!sessionReady || !navigationRef.isReady()) {
      return;
    }
    if (destination !== 'app' || !accessToken) {
      return;
    }
    const rootState = navigationRef.getRootState();
    const focusedRoot = rootState?.routes[rootState.index]?.name;
    if (focusedRoot === 'Auth') {
      navigationRef.reset({
        index: 0,
        routes: [{ name: 'App' }],
      });
    }
  }, [accessToken, destination, navigationRef, sessionReady]);

  const resolvedNavTheme = {
    ...(theme.mode === 'dark' ? DarkTheme : DefaultTheme),
    colors: {
      ...(theme.mode === 'dark' ? DarkTheme.colors : DefaultTheme.colors),
      primary: theme.colors.primary,
      background: theme.colors.background,
      card: theme.colors.surface,
      text: theme.colors.text,
      border: theme.colors.border,
    },
  };

  if (!sessionReady) {
    return <Spinner fullScreen />;
  }

  return (
    <View style={styles.root}>
      <EmailVerificationHost />
      <View style={styles.navigator}>
        <NavigationContainer
          linking={rootLinking}
          ref={navigationRef}
          theme={resolvedNavTheme}>
        <Stack.Navigator
          initialRouteName={
            destination === 'app' ? appInitialRoute : undefined
          }
          screenOptions={{
            headerShown: false,
            statusBarTranslucent: true,
            statusBarBackgroundColor: 'transparent',
            statusBarStyle: theme.mode === 'dark' ? 'light' : 'dark',
          }}>
          {destination === 'underReview' ? (
            <Stack.Screen component={UnderReviewScreen} name="UnderReview" />
          ) : null}

          {destination === 'applicationRejected' ? (
            <>
              <Stack.Screen
                component={ApplicationRejectedRoute}
                name="ApplicationRejected"
              />
              <Stack.Screen
                component={ApplicationResubmitRoute}
                name="ApplicationResubmit"
              />
            </>
          ) : null}

          {destination === 'restricted' ? (
            <Stack.Screen
              component={RestrictedAccessScreen}
              name="Restricted"
            />
          ) : null}

          {destination === 'onboarding' ? (
            <Stack.Screen name="Onboarding">
              {() => (
                <OnboardingScreen
                  onComplete={() => setOnboardingTick((value) => value + 1)}
                />
              )}
            </Stack.Screen>
          ) : null}

          {destination === 'auth' ? (
            <Stack.Screen component={GateAuthNavigator} name="Auth" />
          ) : null}

          {destination === 'app' ? (
            <>
              <Stack.Screen component={AppLaunchSplash} name="Splash" />
              <Stack.Screen component={AppNavigator} name="App" />
              <Stack.Screen component={BookmarkScreen} name="Bookmarks" />
              <Stack.Screen component={DraftsScreen} name="Drafts" />
              <Stack.Screen component={TrashScreen} name="Trash" />
              <Stack.Screen name="Onboarding">
                {({ navigation }) => (
                  <OnboardingScreen
                    onComplete={() => {
                      setOnboardingTick((value) => value + 1);
                      if (navigation.canGoBack()) {
                        navigation.goBack();
                      }
                    }}
                  />
                )}
              </Stack.Screen>
              <Stack.Screen component={HashtagFeedScreen} name="HashtagFeed" />
              <Stack.Screen component={NetworkScreen} name="Network" />
              <Stack.Screen component={MessageScreen} name="Messages" />
              <Stack.Screen component={ChatThreadScreen} name="ChatThread" />
              <Stack.Screen component={MemberProfileScreen} name="MemberProfile" />
              <Stack.Screen component={EditProfileScreen} name="EditProfile" />
              <Stack.Screen component={MemberNetworkScreen} name="MemberNetwork" />
              <Stack.Screen
                component={NotificationsScreen}
                name="Notifications"
              />
              <Stack.Screen component={PostDetailScreen} name="PostDetail" />
              <Stack.Screen component={SearchScreen} name="Search" />
              <Stack.Screen component={ClubHomeScreen} name="ClubHome" />
              <Stack.Screen component={CreateCommunityScreen} name="CreateCommunity" />
              <Stack.Screen
                component={VoiceRoomScreen}
                name="VoiceRoom"
                options={{ headerShown: false }}
              />
              <Stack.Screen component={CourseDetailScreen} name="CourseDetail" />
              <Stack.Screen component={CourseCheckoutScreen} name="CourseCheckout" />
              <Stack.Screen component={LessonPlayerScreen} name="LessonPlayer" />
              <Stack.Screen
                component={AssessmentDetailScreen}
                name="AssessmentDetail"
              />
              <Stack.Screen
                component={AssessmentAttemptScreen}
                name="AssessmentAttempt"
              />
              <Stack.Screen
                component={AssessmentResultScreen}
                name="AssessmentResult"
              />
              <Stack.Screen
                component={AssessmentHistoryScreen}
                name="AssessmentHistory"
              />
              <Stack.Screen
                component={AssessmentBookmarksScreen}
                name="AssessmentBookmarks"
              />
              <Stack.Screen
                component={AssessmentWeakTopicsScreen}
                name="AssessmentWeakTopics"
              />
              <Stack.Screen
                component={AssessmentLeaderboardScreen}
                name="AssessmentLeaderboard"
              />
              <Stack.Screen
                component={AssessmentCheckoutScreen}
                name="AssessmentCheckout"
              />
              <Stack.Screen component={CourseWishlistScreen} name="CourseWishlist" />
              <Stack.Screen
                component={LearningPathDetailScreen}
                name="LearningPathDetail"
              />
              <Stack.Screen component={MyCertificatesScreen} name="MyCertificates" />
              <Stack.Screen
                component={CertificateVerifyScreen}
                name="CertificateVerify"
              />
              <Stack.Screen
                component={InstituteTeamScreen}
                name="InstituteTeam"
              />
              <Stack.Screen
                component={InstituteCoursesScreen}
                name="InstituteCourses"
              />
              <Stack.Screen
                component={InstituteStudentsScreen}
                name="InstituteStudents"
              />
              <Stack.Screen
                component={InstituteRevenueScreen}
                name="InstituteRevenue"
              />
              <Stack.Screen
                component={InstituteSettingsScreen}
                name="InstituteSettings"
              />
              <Stack.Screen
                component={StudioCourseListScreen}
                name="StudioCourses"
                options={{ headerShown: false }}
              />
              <Stack.Screen
                component={StudioCourseCreateScreen}
                name="StudioCourseCreate"
                options={{ headerShown: false }}
              />
              <Stack.Screen
                component={StudioCourseEditScreen}
                name="StudioCourseEdit"
                options={{ headerShown: false }}
              />
              <Stack.Screen
                component={StudioCourseCommsScreen}
                name="StudioCourseComms"
                options={{ headerShown: false }}
              />
              <Stack.Screen
                component={StudioCourseLearnersScreen}
                name="StudioCourseLearners"
                options={{ headerShown: false }}
              />
              <Stack.Screen
                component={EducatorCollaborationsScreen}
                name="EducatorCollaborations"
                options={{
                  headerShown: true,
                  title: 'Collaborations',
                  headerBackTitle: 'Workspace',
                  headerShadowVisible: false,
                  headerTintColor: theme.colors.text,
                  headerStyle: { backgroundColor: theme.colors.background },
                  headerTitleStyle: {
                    fontFamily: resolveFontFamily('semibold'),
                    color: theme.colors.text,
                  },
                }}
              />
              <Stack.Screen
                component={YourProfilesScreen}
                name="YourProfiles"
                options={{ headerShown: false }}
              />
              <Stack.Screen
                component={HomeScreen}
                name="Workspace"
                options={
                  showsStudentMySpace(user)
                    ? { headerShown: false }
                    : {
                        headerShown: true,
                        title: 'Workspace',
                        headerBackTitle: 'Feed',
                        headerShadowVisible: false,
                        headerTintColor: theme.colors.text,
                        headerStyle: { backgroundColor: theme.colors.background },
                        headerTitleStyle: {
                          fontFamily: resolveFontFamily('semibold'),
                          color: theme.colors.text,
                        },
                      }
                }
              />
              <Stack.Screen
                component={LearnScreen}
                name="Learn"
                options={{ headerShown: false }}
              />
              <Stack.Screen
                component={NewsHubScreen}
                name="News"
                options={{ headerShown: false }}
              />
              <Stack.Screen
                component={NewsArticleScreen}
                name="NewsArticle"
                options={{ headerShown: false }}
              />
              <Stack.Screen
                component={ModalAuthNavigator}
                name="Auth"
                options={{
                  animation: 'slide_from_bottom',
                  presentation: 'modal',
                }}
              />
            </>
          ) : null}
        </Stack.Navigator>
      </NavigationContainer>
      </View>
      <PermissionGate />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  navigator: {
    flex: 1,
  },
});
