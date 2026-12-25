/**
 * Auth domain types for the mobile app portal.
 */

export type AuthRole =
  | 'user'
  | 'aspirant'
  | 'institute'
  | 'institute_admin'
  | 'educator'
  | 'defence_officer';

export type AccountStatus =
  | 'active'
  | 'pending_verification'
  | 'rejected'
  | 'invited'
  | 'restricted'
  | 'suspended'
  | 'banned'
  | 'deleted';

export type LeaveRequestSummary = {
  id: string;
  reason?: string;
  startsAt?: string;
  endsAt?: string;
  requestedAt?: string;
  decidedAt?: string;
  decisionNote?: string;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled' | 'completed' | string;
};

export type EducatorProfileSummary = {
  id: string;
  type: 'freelancer' | 'personal' | 'institute';
  status: string;
  instituteId?: string;
  instituteName?: string;
  instituteLogoPath?: string;
  instituteCode?: string;
  permissions?: string[];
  staffRole?: 'educator' | 'institute_admin';
  customRoleId?: string;
  customRoleName?: string;
  displayName?: string;
  examGoals?: string[];
  profilePhotoPath?: string;
  joinSource?: 'institute_hire' | 'educator_request' | 'legacy_invite' | '';
  invitedByUserId?: string;
  createdAt?: string;
  activatedAt?: string;
  leaveReason?: string;
  leaveStartsAt?: string;
  leaveEndsAt?: string;
  leaveRequestedAt?: string;
  leaveRequests?: LeaveRequestSummary[];
  resignReason?: string;
  resignRequestedAt?: string;
  noticeStartedAt?: string;
  noticeEndsAt?: string;
  noticeDays?: number;
  exitReason?: string;
  endedAt?: string;
  endedBy?: string;
  rejectionReason?: string;
  reviewedAt?: string;
};

export type OnboardingStatus =
  | 'pending'
  | 'in_progress'
  | 'completed'
  | 'skipped';

export type AuthUser = {
  id: string;
  mobileNumber: string;
  email: string;
  fullName: string;
  username?: string;
  role: AuthRole;
  accountStatus: AccountStatus;
  isMobileVerified: boolean;
  isEmailVerified?: boolean;
  emailVerifiedAt?: string;
  portal: 'app' | 'admin';
  verificationLevel: number;
  examGoal?: string;
  examGoals?: string[];
  defenceGoals?: string[];
  preparationStage?: string;
  preferredService?: string;
  attemptDate?: string | null;
  onboarding?: {
    status: OnboardingStatus;
    step?: string;
    completedAt?: string | null;
    skippedAt?: string | null;
  };
  profilePhotoPath?: string;
  instituteName?: string;
  instituteLogoPath?: string;
  officerPhotoPath?: string;
  officerIdDocumentPath?: string;
  idDocumentPath?: string;
  rejectionReason?: string;
  rejectedFields?: string[];
  previousRejectionReason?: string;
  previousRejectedFields?: string[];
  resubmittedAt?: string;
  resubmissionCount?: number;
  instituteId?: string;
  invitedByUserId?: string;
  instituteCode?: string;
  referredInstituteId?: string;
  referredInstituteCode?: string;
  activeProfileId?: string;
  activeProfile?: EducatorProfileSummary | null;
  profiles?: EducatorProfileSummary[];
  permissions: string[];
  createdAt?: string;
  lastLoginAt?: string;
};

export type AuthSession = {
  accessToken: string;
  user: AuthUser;
};
