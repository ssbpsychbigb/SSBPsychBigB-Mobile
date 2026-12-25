/**
 * Who the composer may publish as. Matches web FeedComposer and backend
 * resolveLinkedInstituteId: institute accounts always post as the institute;
 * a linked educator can stay personal or pick an enterable institute.
 */

import { listEnterableInstituteProfiles } from '@/features/auth/lib/auth-routing';
import type { AuthUser } from '@/features/auth/types/auth.types';

export type PostAsChoice = {
  key: string;
  kind: 'personal' | 'institute';
  instituteId?: string;
  name: string;
  logoPath?: string;
};

export function canChoosePostIdentity(user: AuthUser | null | undefined): boolean {
  if (!user || user.role === 'institute') {
    return false;
  }
  return postAsChoices(user).some((choice) => choice.kind === 'institute');
}

export function mustPostAsInstitute(user: AuthUser | null | undefined): boolean {
  return user?.role === 'institute';
}

export function postAsChoices(user: AuthUser | null | undefined): PostAsChoice[] {
  if (!user) {
    return [];
  }

  if (user.role === 'institute') {
    return [
      {
        key: `institute:${user.id}`,
        kind: 'institute',
        instituteId: user.id,
        name: user.instituteName?.trim() || user.fullName?.trim() || 'Institute',
        logoPath: user.instituteLogoPath || user.profilePhotoPath,
      },
    ];
  }

  const personal: PostAsChoice = {
    key: 'personal',
    kind: 'personal',
    name: user.fullName?.trim() || 'You',
    logoPath: user.profilePhotoPath || user.officerPhotoPath,
  };

  const institutes: PostAsChoice[] = [];
  const seen = new Set<string>();

  for (const row of listEnterableInstituteProfiles(user)) {
    const instituteId = row.instituteId?.trim();
    if (!instituteId || seen.has(instituteId)) {
      continue;
    }
    seen.add(instituteId);
    institutes.push({
      key: `institute:${instituteId}`,
      kind: 'institute',
      instituteId,
      name: row.instituteName?.trim() || 'Institute',
      logoPath: row.instituteLogoPath || row.profilePhotoPath,
    });
  }

  const legacyId = user.instituteId?.trim();
  if (legacyId && !seen.has(legacyId)) {
    institutes.push({
      key: `institute:${legacyId}`,
      kind: 'institute',
      instituteId: legacyId,
      name: user.instituteName?.trim() || 'Institute',
      logoPath: user.instituteLogoPath || user.profilePhotoPath,
    });
  }

  return institutes.length ? [personal, ...institutes] : [personal];
}

export function defaultPostAsKey(user: AuthUser | null | undefined): string {
  if (mustPostAsInstitute(user)) {
    return postAsChoices(user)[0]?.key || 'personal';
  }
  // Linked educators start as themselves. Institute posting stays an explicit pick.
  return 'personal';
}

export function choiceByKey(
  user: AuthUser | null | undefined,
  key: string,
): PostAsChoice {
  const choices = postAsChoices(user);
  return choices.find((choice) => choice.key === key) || choices[0] || {
    key: 'personal',
    kind: 'personal',
    name: user?.fullName?.trim() || 'You',
    logoPath: user?.profilePhotoPath || user?.officerPhotoPath,
  };
}

export function postedAsPayload(
  user: AuthUser | null | undefined,
  key: string,
): { postedAsInstitute?: boolean; postedAsInstituteId?: string } {
  const choice = choiceByKey(user, key);
  if (choice.kind !== 'institute') {
    return {};
  }
  return {
    postedAsInstitute: true,
    postedAsInstituteId: choice.instituteId,
  };
}
