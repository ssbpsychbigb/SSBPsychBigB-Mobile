/**
 * Edit signed-in profile — photo, banner, basics, defence fields, privacy.
 */

import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, TextInput, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQueryClient } from '@tanstack/react-query';
import { Camera, ImagePlus, Trash2 } from 'lucide-react-native';

import type { RootStackParamList } from '@/app/navigation/types';
import { SubjectPicker } from '@/features/auth/components/SubjectPicker';
import {
  isExamGoalValue,
  type ExamGoalValue,
} from '@/features/auth/constants/exam-goals';
import { useAuthStore } from '@/features/auth/store/auth.store';
import type { PickedAsset } from '@/features/auth/types/register-form';
import { MediaPickError, captureFeedPhoto, pickFeedImage } from '@/features/feed/lib/pick-feed-image';
import {
  profileApi,
  profilePostKeys,
  type PrivacyLevel,
} from '@/features/profile/api/profile.api';
import { ChangeContactSheet } from '@/features/profile/components/ChangeContactSheet';
import {
  PREPARATION_STAGE_OPTIONS,
  PRIVACY_OPTIONS,
  SERVICE_OPTIONS,
} from '@/features/profile/lib/profile-edit-options';
import { getUserInitials } from '@/features/home/lib/user-initials';
import { resolveFontFamily } from '@/shared/constants/fonts';
import { fontSize, lineHeight, ms, s, vs } from '@/shared/lib/responsive';
import { resolveUploadUrl } from '@/shared/lib/resolve-upload-url';
import { useTheme } from '@/shared/theme';
import { AppText, AvatarFace, Button, SocialStackChrome } from '@/shared/ui';
import { showErrorToast, showToast } from '@/shared/ui/toast';

type Props = NativeStackScreenProps<RootStackParamList, 'EditProfile'>;

/**
 * You → Account. Mirrors web `/profile/edit` field set (mobile layout).
 */
export function EditProfileScreen({ navigation }: Props) {
  const theme = useTheme();
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const token = useAuthStore((state) => state.accessToken);
  const setUser = useAuthStore((state) => state.setUser);
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [username, setUsername] = useState(user?.username || '');
  const [bio, setBio] = useState('');
  const [city, setCity] = useState('');
  const [education, setEducation] = useState('');
  const [languages, setLanguages] = useState('');
  const [hobbies, setHobbies] = useState('');
  const [examGoal, setExamGoal] = useState(user?.examGoal || '');
  const [examGoals, setExamGoals] = useState<ExamGoalValue[]>(
    (user?.examGoals || []).filter(isExamGoalValue),
  );
  const isEducator = user?.role === 'educator';
  const hideDefencePrep =
    isEducator ||
    user?.role === 'institute' ||
    user?.role === 'institute_admin';
  const [preferredService, setPreferredService] = useState(
    user?.preferredService || '',
  );
  const [preparationStage, setPreparationStage] = useState(
    user?.preparationStage || '',
  );
  const [targetEntry, setTargetEntry] = useState('');
  const [ssbBoard, setSsbBoard] = useState('');
  const [preferredBranch, setPreferredBranch] = useState('');
  const [medicalStatus, setMedicalStatus] = useState('');
  const [expectedJoining, setExpectedJoining] = useState('');
  const [attemptDate, setAttemptDate] = useState('');
  const [attempts, setAttempts] = useState('0');
  const [recommendations, setRecommendations] = useState('0');
  const [conferenceOuts, setConferenceOuts] = useState('0');
  const [privacyBio, setPrivacyBio] = useState<PrivacyLevel>('public');
  const [privacyAbout, setPrivacyAbout] = useState<PrivacyLevel>('public');
  const [privacyDefence, setPrivacyDefence] = useState<PrivacyLevel>('public');
  const [privacyJourney, setPrivacyJourney] = useState<PrivacyLevel>('public');
  const [privacyAchievements, setPrivacyAchievements] =
    useState<PrivacyLevel>('public');
  const [photo, setPhoto] = useState<PickedAsset | null>(null);
  const [banner, setBanner] = useState<PickedAsset | null>(null);
  const [coverPath, setCoverPath] = useState('');
  const [removePhoto, setRemovePhoto] = useState(false);
  const [busy, setBusy] = useState(false);
  const [contact, setContact] = useState<null | 'email' | 'mobile'>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!user?.username || !token || loaded) {
      return;
    }
    let alive = true;
    void profileApi
      .getByUsername(user.username, token)
      .then((profile) => {
        if (!alive) {
          return;
        }
        setBio(profile.bio || '');
        setCity(profile.city || '');
        setEducation(profile.education || '');
        setLanguages((profile.languages || []).join(', '));
        setHobbies(profile.hobbies || '');
        setFullName(profile.fullName || user.fullName || '');
        setUsername(profile.username || user.username || '');
        setExamGoal(profile.examGoal || user.examGoal || '');
        setExamGoals(
          (profile.examGoals || user.examGoals || []).filter(isExamGoalValue),
        );
        setPreferredService(profile.preferredService || user.preferredService || '');
        setPreparationStage(
          profile.preparationStage || user.preparationStage || '',
        );
        setTargetEntry(profile.targetEntry || '');
        setSsbBoard(profile.ssbBoard || '');
        setPreferredBranch(profile.preferredBranch || '');
        setMedicalStatus(profile.medicalStatus || '');
        setExpectedJoining(profile.expectedJoining || '');
        setAttemptDate(
          profile.attemptDate
            ? String(profile.attemptDate).slice(0, 10)
            : user.attemptDate
              ? String(user.attemptDate).slice(0, 10)
              : '',
        );
        setAttempts(String(profile.attempts ?? 0));
        setRecommendations(String(profile.recommendations ?? 0));
        setConferenceOuts(String(profile.conferenceOuts ?? 0));
        setCoverPath(profile.coverPhotoPath || '');
        if (profile.privacy) {
          setPrivacyBio(profile.privacy.bio || 'public');
          setPrivacyAbout(profile.privacy.about || 'public');
          setPrivacyDefence(profile.privacy.defence || 'public');
          setPrivacyJourney(profile.privacy.journey || 'public');
          setPrivacyAchievements(profile.privacy.achievements || 'public');
        }
        setLoaded(true);
      })
      .catch(() => {
        if (alive) {
          setLoaded(true);
        }
      });
    return () => {
      alive = false;
    };
  }, [loaded, token, user]);

  const currentPhoto =
    photo?.uri ||
    (!removePhoto
      ? resolveUploadUrl(user?.profilePhotoPath || user?.officerPhotoPath)
      : undefined);
  const currentBanner = banner?.uri || resolveUploadUrl(coverPath);

  const choosePhoto = async (camera: boolean) => {
    try {
      const asset = camera ? await captureFeedPhoto() : await pickFeedImage();
      if (!asset) {
        return;
      }
      setPhoto(asset);
      setRemovePhoto(false);
    } catch (error) {
      if (error instanceof MediaPickError) {
        showErrorToast(error, error.message, 'Photo');
      }
    }
  };

  const chooseBanner = async () => {
    try {
      const asset = await pickFeedImage();
      if (!asset) {
        return;
      }
      setBanner(asset);
    } catch (error) {
      if (error instanceof MediaPickError) {
        showErrorToast(error, error.message, 'Cover');
      }
    }
  };

  const save = async () => {
    if (!token || !user || busy) {
      return;
    }
    const nextName = fullName.trim();
    const nextUsername = username.trim().toLowerCase();
    if (nextName.length < 2) {
      showToast.error('Name needed', 'Enter the name people should see.');
      return;
    }
    if (!/^[a-z0-9_]{3,30}$/.test(nextUsername)) {
      showToast.error(
        'Username',
        'Use 3–30 letters, numbers, or underscores.',
      );
      return;
    }
    if (isEducator && examGoals.length === 0) {
      showToast.error('Subjects', 'Select at least one subject you teach.');
      return;
    }
    setBusy(true);
    try {
      const languageList = languages
        .split(',')
        .map((part) => part.trim())
        .filter(Boolean);
      let profile = await profileApi.updateMe(
        {
          fullName: nextName,
          username: nextUsername,
          bio: bio.trim(),
          city: city.trim(),
          education: education.trim(),
          languages: languageList,
          hobbies: hobbies.trim(),
          examGoal: isEducator
            ? examGoals[0]
            : hideDefencePrep
              ? undefined
              : examGoal || undefined,
          examGoals: isEducator ? examGoals : undefined,
          preferredService: hideDefencePrep
            ? undefined
            : preferredService || undefined,
          preparationStage: hideDefencePrep
            ? undefined
            : preparationStage || undefined,
          targetEntry: hideDefencePrep ? undefined : targetEntry.trim(),
          ssbBoard: hideDefencePrep ? undefined : ssbBoard.trim(),
          preferredBranch: hideDefencePrep ? undefined : preferredBranch.trim(),
          medicalStatus: hideDefencePrep ? undefined : medicalStatus.trim(),
          expectedJoining: hideDefencePrep ? undefined : expectedJoining.trim(),
          attemptDate: hideDefencePrep ? undefined : attemptDate.trim() || null,
          attempts: hideDefencePrep ? undefined : Number(attempts) || 0,
          recommendations: hideDefencePrep
            ? undefined
            : Number(recommendations) || 0,
          conferenceOuts: hideDefencePrep
            ? undefined
            : Number(conferenceOuts) || 0,
          privacy: {
            bio: privacyBio,
            about: privacyAbout,
            defence: privacyDefence,
            journey: privacyJourney,
            achievements: privacyAchievements,
          },
          removePhoto: removePhoto && !photo,
        },
        token,
      );
      if (photo) {
        profile = await profileApi.uploadPhoto(photo, token);
      }
      if (banner) {
        profile = await profileApi.uploadBanner(banner, token);
        setCoverPath(profile.coverPhotoPath || '');
      }
      setUser({
        ...user,
        fullName: profile.fullName || nextName,
        username: profile.username || nextUsername,
        examGoal: profile.examGoal || examGoal || user.examGoal,
        examGoals: profile.examGoals || (isEducator ? examGoals : user.examGoals),
        preferredService:
          profile.preferredService || preferredService || user.preferredService,
        preparationStage:
          profile.preparationStage ||
          preparationStage ||
          user.preparationStage,
        attemptDate: profile.attemptDate ?? user.attemptDate,
        profilePhotoPath:
          profile.profilePhotoPath ||
          (removePhoto ? '' : user.profilePhotoPath),
      });
      void queryClient.invalidateQueries({ queryKey: profilePostKeys.all });
      void queryClient.invalidateQueries({ queryKey: ['member-profile'] });
      showToast.success('Profile saved', 'Your profile is updated.');
      navigation.goBack();
    } catch (error) {
      showErrorToast(error, 'Could not save your profile.', 'Profile');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SocialStackChrome
      subtitle="This is what people see on your profile"
      title="Edit profile">
      <Pressable onPress={() => void chooseBanner()} style={styles.coverHit}>
        {currentBanner ? (
          <Image source={{ uri: currentBanner }} style={styles.cover} />
        ) : (
          <View style={[styles.cover, { backgroundColor: theme.colors.primaryMuted }]}>
            <AppText color="brand" variant="caption" weight="semibold">
              Add cover photo
            </AppText>
          </View>
        )}
      </Pressable>

      <View style={styles.hero}>
        <View style={[styles.avatar, { backgroundColor: theme.colors.primary }]}>
          <AvatarFace
            label={getUserInitials(fullName || user?.fullName)}
            size={ms(96)}
            uri={currentPhoto}
          />
        </View>
        <View style={styles.photoActions}>
          <Pressable onPress={() => void choosePhoto(true)} style={styles.photoBtn}>
            <Camera color={theme.colors.primary} size={ms(16)} strokeWidth={2} />
            <AppText color="brand" variant="caption" weight="semibold">
              Camera
            </AppText>
          </Pressable>
          <Pressable onPress={() => void choosePhoto(false)} style={styles.photoBtn}>
            <ImagePlus color={theme.colors.primary} size={ms(16)} strokeWidth={2} />
            <AppText color="brand" variant="caption" weight="semibold">
              Gallery
            </AppText>
          </Pressable>
          {currentPhoto ? (
            <Pressable
              onPress={() => {
                setPhoto(null);
                setRemovePhoto(true);
              }}
              style={styles.photoBtn}>
              <Trash2 color={theme.colors.danger} size={ms(16)} strokeWidth={2} />
              <AppText
                style={{ color: theme.colors.danger }}
                variant="caption"
                weight="semibold">
                Remove
              </AppText>
            </Pressable>
          ) : null}
        </View>
      </View>

      <Section title="Basics">
        <Field label="Name" onChangeText={setFullName} value={fullName} />
        <Field
          autoCapitalize="none"
          label="Username"
          onChangeText={setUsername}
          prefix="@"
          value={username}
        />
        <Field label="City" onChangeText={setCity} placeholder="Delhi" value={city} />
        <Field
          label="Bio"
          multiline
          onChangeText={setBio}
          placeholder="What you are preparing for"
          value={bio}
        />
        <Field
          label={isEducator ? 'Qualifications' : 'Education'}
          onChangeText={setEducation}
          placeholder={isEducator ? 'Degrees, certificates' : 'Graduation / stream'}
          value={education}
        />
        <Field
          label="Languages"
          onChangeText={setLanguages}
          placeholder="Hindi, English"
          value={languages}
        />
        <Field
          label="Hobbies"
          onChangeText={setHobbies}
          placeholder="Running, reading"
          value={hobbies}
        />
      </Section>

      {isEducator ? (
        <Section title="Teaching">
          <AppText color="muted" variant="caption">
            Subjects you teach
          </AppText>
          <SubjectPicker
            multi
            onToggle={(value) =>
              setExamGoals((prev) =>
                prev.includes(value)
                  ? prev.filter((item) => item !== value)
                  : [...prev, value],
              )
            }
            selected={examGoals}
          />
        </Section>
      ) : null}

      {!hideDefencePrep ? (
      <Section title="Defence prep">
        <AppText color="muted" variant="caption">
          What you want to learn
        </AppText>
        <SubjectPicker
          onToggle={(value) => setExamGoal(value)}
          selected={examGoal ? [examGoal] : []}
        />
        <ChipSelect
          label="Preferred service"
          onChange={setPreferredService}
          options={SERVICE_OPTIONS.filter((opt) => opt.value).map((opt) => ({
            value: opt.value,
            label: opt.label,
          }))}
          value={preferredService}
        />
        <ChipSelect
          label="Preparation stage"
          onChange={setPreparationStage}
          options={PREPARATION_STAGE_OPTIONS.filter((opt) => opt.value).map(
            (opt) => ({ value: opt.value, label: opt.label }),
          )}
          value={preparationStage}
        />
        <Field
          label="Target entry"
          onChangeText={setTargetEntry}
          placeholder="NDA / CDS / Direct"
          value={targetEntry}
        />
        <Field
          label="SSB board"
          onChangeText={setSsbBoard}
          placeholder="Allahabad / Bhopal…"
          value={ssbBoard}
        />
        <Field
          label="Preferred branch"
          onChangeText={setPreferredBranch}
          value={preferredBranch}
        />
        <Field
          label="Medical status"
          onChangeText={setMedicalStatus}
          value={medicalStatus}
        />
        <Field
          label="Expected joining"
          onChangeText={setExpectedJoining}
          placeholder="YYYY-MM"
          value={expectedJoining}
        />
        <Field
          label="Attempt date"
          onChangeText={setAttemptDate}
          placeholder="YYYY-MM-DD"
          value={attemptDate}
        />
        <Field label="Attempts" onChangeText={setAttempts} value={attempts} />
        <Field
          label="Recommendations"
          onChangeText={setRecommendations}
          value={recommendations}
        />
        <Field
          label="Conference outs"
          onChangeText={setConferenceOuts}
          value={conferenceOuts}
        />
      </Section>
      ) : null}

      <Section title="Privacy">
        <ChipSelect
          label="Bio"
          onChange={(value) => setPrivacyBio(value as PrivacyLevel)}
          options={PRIVACY_OPTIONS}
          value={privacyBio}
        />
        <ChipSelect
          label="About"
          onChange={(value) => setPrivacyAbout(value as PrivacyLevel)}
          options={PRIVACY_OPTIONS}
          value={privacyAbout}
        />
        <ChipSelect
          label="Defence"
          onChange={(value) => setPrivacyDefence(value as PrivacyLevel)}
          options={PRIVACY_OPTIONS}
          value={privacyDefence}
        />
        <ChipSelect
          label="Journey"
          onChange={(value) => setPrivacyJourney(value as PrivacyLevel)}
          options={PRIVACY_OPTIONS}
          value={privacyJourney}
        />
        <ChipSelect
          label="Achievements"
          onChange={(value) => setPrivacyAchievements(value as PrivacyLevel)}
          options={PRIVACY_OPTIONS}
          value={privacyAchievements}
        />
      </Section>

      <Button fullWidth loading={busy} onPress={() => void save()}>
        Save profile
      </Button>

      <View style={[styles.contact, { borderColor: theme.colors.border }]}>
        <AppText variant="label" weight="bold">
          Login details
        </AppText>
        <ContactRow
          label="Email"
          onPress={() => setContact('email')}
          value={user?.email || '—'}
        />
        <ContactRow
          label="Mobile"
          onPress={() => setContact('mobile')}
          value={user?.mobileNumber || '—'}
        />
      </View>
      <ChangeContactSheet
        kind={contact || 'email'}
        onClose={() => setContact(null)}
        visible={contact != null}
      />
    </SocialStackChrome>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.section, { borderColor: theme.colors.border }]}>
      <AppText variant="label" weight="bold">
        {title}
      </AppText>
      {children}
    </View>
  );
}

function ChipSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
}) {
  const theme = useTheme();
  return (
    <View style={styles.field}>
      <AppText color="muted" variant="caption" weight="semibold">
        {label}
      </AppText>
      <View style={styles.chips}>
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <Pressable
              key={opt.value}
              onPress={() => onChange(opt.value)}
              style={[
                styles.chip,
                {
                  backgroundColor: active
                    ? theme.colors.primary
                    : theme.colors.surface,
                  borderColor: active
                    ? theme.colors.primary
                    : theme.colors.border,
                },
              ]}>
              <AppText
                color={active ? 'inverse' : 'secondary'}
                variant="caption"
                weight="semibold">
                {opt.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function ContactRow({
  label,
  value,
  onPress,
}: {
  label: string;
  value: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={styles.contactRow}>
      <View style={styles.contactCopy}>
        <AppText color="muted" variant="caption">
          {label}
        </AppText>
        <AppText numberOfLines={1} variant="body">
          {value}
        </AppText>
      </View>
      <AppText color="brand" variant="caption" weight="semibold">
        Change
      </AppText>
    </Pressable>
  );
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  multiline,
  prefix,
  autoCapitalize,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  multiline?: boolean;
  prefix?: string;
  autoCapitalize?: 'none' | 'sentences';
}) {
  const theme = useTheme();
  return (
    <View style={styles.field}>
      <AppText color="muted" variant="caption" weight="semibold">
        {label}
      </AppText>
      <View
        style={[
          styles.inputRow,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
          },
        ]}>
        {prefix ? (
          <AppText color="muted" variant="body">
            {prefix}
          </AppText>
        ) : null}
        <TextInput
          autoCapitalize={autoCapitalize}
          multiline={multiline}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={theme.colors.textMuted}
          style={[
            styles.input,
            multiline ? styles.bio : null,
            {
              color: theme.colors.text,
              fontFamily: resolveFontFamily('regular'),
            },
          ]}
          value={value}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  coverHit: {
    marginBottom: vs(8),
  },
  cover: {
    width: '100%',
    height: vs(120),
    borderRadius: ms(16),
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  hero: {
    alignItems: 'center',
    gap: vs(12),
    marginBottom: vs(8),
  },
  avatar: {
    width: ms(96),
    height: ms(96),
    borderRadius: ms(48),
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  photoActions: {
    flexDirection: 'row',
    gap: s(16),
  },
  photoBtn: {
    alignItems: 'center',
    gap: vs(4),
  },
  section: {
    gap: vs(12),
    marginTop: vs(10),
    marginBottom: vs(6),
    paddingTop: vs(12),
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: s(8),
  },
  chip: {
    borderWidth: 1,
    borderRadius: ms(22),
    minHeight: ms(44),
    paddingHorizontal: s(12),
    paddingVertical: vs(10),
    justifyContent: 'center',
  },
  contact: {
    marginTop: vs(18),
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: vs(14),
    gap: vs(4),
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(12),
    paddingVertical: vs(8),
  },
  contactCopy: {
    flex: 1,
    gap: vs(2),
  },
  field: {
    gap: vs(6),
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(6),
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(14),
    paddingHorizontal: s(14),
  },
  input: {
    flex: 1,
    minHeight: vs(48),
    fontSize: fontSize(16),
    lineHeight: lineHeight(22),
  },
  bio: {
    minHeight: vs(96),
    textAlignVertical: 'top',
    paddingVertical: vs(12),
  },
});
