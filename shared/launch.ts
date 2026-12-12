// "Coming soon" mode. One setting, stored in the database (site_settings, key 'launch') and changed from Admin → Settings:
//   { mode: 'coming_soon' | 'live', launch_at?: ISO date-time, headline?: string, message?: string }
// A missing or unreadable setting means LIVE, so nothing is ever hidden by accident.
// While it is coming_soon, visitors see only the Coming Soon page. Who can still see the site:
//   - no owner key set: any signed-in admin (to keep testing);
//   - owner key set (shared/ownerKey.ts): ONLY someone who types the key on the Coming Soon page, admin or not. An admin login alone is not enough.

import { parseKeyRecord, type KeyRecord } from './ownerKey.js';

export interface LaunchSetting { mode?: string; launch_at?: string | null; headline?: string; message?: string; preview?: KeyRecord | null }
export interface LaunchInfo { comingSoon: boolean; launchAt: number | null; headline: string; message: string; /** the owner key's hash record, or null when no key is set */ preview: KeyRecord | null }

export const DEFAULT_HEADLINE = 'Coming soon.';
export const DEFAULT_MESSAGE = 'Aureson Apparels is getting ready to open its doors. Premium sportswear and custom and bulk T-shirts, made in Tiruppur.';

const clip = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');

/** Reads the stored setting (any shape) into something safe to use. */
export function parseLaunch(raw: unknown): LaunchInfo {
  const v = (raw && typeof raw === 'object' ? raw : {}) as LaunchSetting;
  const at = typeof v.launch_at === 'string' ? Date.parse(v.launch_at) : NaN;
  return { comingSoon: v.mode === 'coming_soon', launchAt: Number.isFinite(at) ? at : null, headline: clip(v.headline, 60) || DEFAULT_HEADLINE, message: clip(v.message, 240) || DEFAULT_MESSAGE, preview: parseKeyRecord(v.preview) };
}

/** Pages that stay reachable while the site is hidden: the legal pages (a business site must show them) and the newsletter confirmation
 *  link. With NO owner key set, the staff sign-in and password reset stay open too, so an admin can get in. With an owner key set they
 *  are hidden as well: the owner types the key first, then signs in. */
const ALWAYS_OPEN = ['/newsletter', '/privacy-policy', '/terms', '/shipping-policy', '/returns-policy', '/cookies'];
const STAFF_OPEN = ['/staff-login', '/forgot-password', '/reset-password'];
export function isOpenPath(path: string, ownerKeySet = false): boolean {
  const p = path.replace(/\/+$/, '') || '/';
  if (ALWAYS_OPEN.includes(p)) return true;
  if (ownerKeySet) return false;
  return STAFF_OPEN.includes(p) || p === '/admin' || p.startsWith('/admin/');
}

/** Whole days, hours, minutes and seconds left (never negative). */
export function countdown(ms: number): { days: number; hours: number; minutes: number; seconds: number } {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60 };
}
