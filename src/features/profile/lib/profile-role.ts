/**
 * Public profile role helpers. Institute admins share the institute storefront.
 */

export function isInstituteProfile(role?: string | null): boolean {
  return role === 'institute' || role === 'institute_admin';
}

export function isEducatorProfile(role?: string | null): boolean {
  return role === 'educator';
}

export function hidesDefencePortfolio(role?: string | null): boolean {
  return isInstituteProfile(role) || isEducatorProfile(role);
}
