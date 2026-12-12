// The owner key: a secret only the site owner knows. While the site is hidden behind the Coming Soon page and a key is set, being an
// admin is NOT enough to see the site: someone who has your admin login (and even your Gmail) still sees only the Coming Soon page,
// until the key is typed on it. The key itself is never stored: only a salted, slow hash (PBKDF2), so the public setting cannot be
// turned back into the key without guessing it (use a long key: 3 random words is plenty).
export interface KeyRecord { salt: string; hash: string; iter: number }
export const MIN_KEY_LENGTH = 10;
const ITER = 150_000;
const enc = new TextEncoder();
const toHex = (b: ArrayBuffer | Uint8Array) => [...(b instanceof Uint8Array ? b : new Uint8Array(b))].map((x) => x.toString(16).padStart(2, '0')).join('');

async function derive(key: string, salt: string, iter: number): Promise<string> {
  const base = await crypto.subtle.importKey('raw', enc.encode(key), 'PBKDF2', false, ['deriveBits']);
  return toHex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: iter }, base, 256));
}
/** A new record for a key (fresh random salt). */
export async function makeKeyRecord(key: string, iter: number = ITER): Promise<KeyRecord> {
  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
  return { salt, iter, hash: await derive(key, salt, iter) };
}
/** Is this the key the record was made from? */
export async function checkKey(key: string, rec: KeyRecord | null): Promise<boolean> {
  if (!rec || !key) return false;
  const h = await derive(key, rec.salt, rec.iter); let diff = h.length ^ rec.hash.length;
  for (let i = 0; i < h.length; i++) diff |= h.charCodeAt(i) ^ (rec.hash.charCodeAt(i) || 0);
  return diff === 0;
}
/** Reads a stored record (any shape) or null. */
export function parseKeyRecord(v: unknown): KeyRecord | null {
  const r = (v && typeof v === 'object' ? v : null) as Partial<KeyRecord> | null;
  if (!r || typeof r.salt !== 'string' || typeof r.hash !== 'string' || typeof r.iter !== 'number') return null;
  if (!/^[0-9a-f]{16,64}$/.test(r.salt) || !/^[0-9a-f]{64}$/.test(r.hash) || !(r.iter >= 1000 && r.iter <= 1_000_000)) return null;
  return { salt: r.salt, hash: r.hash, iter: r.iter };
}
