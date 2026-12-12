import { useCallback, useEffect, useState } from 'react';
import { checkKey, type KeyRecord } from '../../shared/ownerKey';

const STORE = 'aur.owner';
const HOURS = 24;

/** The key this browser was unlocked with (kept 24 hours on this device only; it is checked against the current setting every time). */
export function rememberOwnerKey(key: string): void { try { localStorage.setItem(STORE, JSON.stringify({ k: key, t: Date.now() })); } catch { /* storage blocked */ } }
export function forgetOwnerKey(): void { try { localStorage.removeItem(STORE); } catch { /* storage blocked */ } }
function remembered(): string | null {
  try { const v = JSON.parse(localStorage.getItem(STORE) || 'null') as { k?: string; t?: number } | null; return v?.k && v.t && Date.now() - v.t < HOURS * 3600_000 ? v.k : null; } catch { return null; }
}

/**
 * Is this browser unlocked with the owner key? `record` is the key's hash from the launch setting (null = no key is set, then there is
 * nothing to check). 'checking' lasts a fraction of a second while the remembered key is verified. If the key is changed in the admin,
 * every browser is locked again, because the remembered key no longer matches.
 */
export function useOwnerUnlock(record: KeyRecord | null) {
  const [state, setState] = useState<'checking' | 'yes' | 'no'>(record ? 'checking' : 'no');
  const hash = record?.hash ?? '';
  useEffect(() => {
    let stop = false;
    if (!record) { setState('no'); return; }
    const k = remembered();
    if (!k) { setState('no'); return; }
    setState((s) => (s === 'yes' ? s : 'checking'));
    checkKey(k, record).then((ok) => { if (!stop) { setState(ok ? 'yes' : 'no'); if (!ok) forgetOwnerKey(); } }).catch(() => { if (!stop) setState('no'); });
    return () => { stop = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hash]);
  const unlock = useCallback(async (key: string): Promise<boolean> => {
    if (!record) return false;
    const ok = await checkKey(key.trim(), record).catch(() => false);
    if (ok) { rememberOwnerKey(key.trim()); setState('yes'); }
    return ok;
  }, [record]);
  const lock = useCallback(() => { forgetOwnerKey(); setState('no'); }, []);
  return { state, unlock, lock };
}
