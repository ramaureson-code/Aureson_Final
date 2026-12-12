// "Coming soon" mode. One setting, stored in the database (site_settings, key 'launch') and changed from Admin → Settings:
//   { mode: 'coming_soon' | 'live', launch_at?: ISO date-time, headline?: string, message?: string }
// A missing or unreadable setting means LIVE, so nothing is ever hidden by accident.
// While it is coming_soon, visitors see only the Coming Soon page; a signed-in admin sees the whole site (to keep testing).

export interface LaunchSetting { mode?: string; launch_at?: string | null; headline?: string; message?: string }
export interface LaunchInfo { comingSoon: boolean; launchAt: number | null; headline: string; message: string }

export const DEFAULT_HEADLINE = 'Coming soon.';
export const DEFAULT_MESSAGE = 'Aureson Apparels is getting ready to open its doors. Premium sportswear and custom and bulk T-shirts, made in Tiruppur.';

const clip = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');

/** Reads the stored setting (any shape) into something safe to use. */
export function parseLaunch(raw: unknown): LaunchInfo {
  const v = (raw && typeof raw === 'object' ? raw : {}) as LaunchSetting;
  const at = typeof v.launch_at === 'string' ? Date.parse(v.launch_at) : NaN;
  return { comingSoon: v.mode === 'coming_soon', launchAt: Number.isFinite(at) ? at : null, headline: clip(v.headline, 60) || DEFAULT_HEADLINE, message: clip(v.message, 240) || DEFAULT_MESSAGE };
}

/** Pages that stay reachable while the site is hidden: staff sign-in and password reset (so the admin can get in), the legal pages
 *  (a business site must show them), and the newsletter confirmation link. The admin area is protected by its own sign-in check. */
const OPEN_EXACT = ['/staff-login', '/forgot-password', '/reset-password', '/newsletter', '/privacy-policy', '/terms', '/shipping-policy', '/returns-policy', '/cookies'];
export const isOpenPath = (path: string): boolean => OPEN_EXACT.includes(path.replace(/\/+$/, '') || '/') || path === '/admin' || path.startsWith('/admin/');

/** Whole days, hours, minutes and seconds left (never negative). */
export function countdown(ms: number): { days: number; hours: number; minutes: number; seconds: number } {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60 };
}
